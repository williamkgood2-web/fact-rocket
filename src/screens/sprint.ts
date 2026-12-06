import type { ScreenFn } from '../app';
import { confetti, confirmBox, fmtTime, h } from '../dom';
import { buildTest, dayKey, type AnswerResult } from '../engine';
import { activity, comboTracker } from '../rewards';
import { factSolved, type Fact } from '../skills';
import { sfx } from '../sound';
import { battleStage } from '../stage';
import { awardStickers } from '../stickers';
import { applySprint, grant, levelById, SPRINT_SECONDS } from '../store';
import { answerEntry, countdown, newStickersView, numPad, problemView, rewardsView } from '../widgets';
import { artFor, foesFor, words } from '../theme';

/**
 * Beat my score: as many right as she can in 60 seconds, against her own best for the level.
 * Right answers move on at once; a wrong one calmly shows the answer, then moves on.
 */
export const sprintScreen: ScreenFn<{ levelId: string }> = (root, app, s) => {
  const p = app.profile;
  const { level, index } = levelById(p, s.levelId);
  const best = p.sprintBest[level.id] ?? null;
  const facts = buildTest(level.facts, 300);
  const slowMs = p.settings.slowSeconds * 1000;
  const results: AnswerResult[] = [];
  const combo = comboTracker();
  let i = 0;
  let fast = 0;
  let golden = 0;
  let shownAt = 0;
  let startedAt = 0;
  let running = false;
  let locked = false;
  let done = false;
  let clockTimer: number | undefined;
  const timeouts: number[] = [];

  const w = words();
  const score = h('span', { class: 'pill score' }, `${w.scoreMark} 0`);
  const clock = h('span', { class: 'pill clock', role: 'timer' }, fmtTime(SPRINT_SECONDS));
  const bar = h('div', { class: 'bar-fill' });
  const prob = problemView();
  const entry = answerEntry(3, (v) => prob.setAnswer(v));
  const msg = h('p', { class: 'msg', 'aria-live': 'polite' }, best != null ? `Score to beat: ${best}` : 'Get as many as you can!');
  const pad = numPad({
    onDigit: (d) => running && !locked && entry.digit(d),
    onBack: () => running && !locked && entry.back(),
    onGo: submit,
  });
  const stage = battleStage({ cast: foesFor(level, index), goldenOdds: 12 });
  const body = h('main', { class: 'play-body' }, h('div', { class: 'problem-wrap battle' }, stage.el, h('div', { class: 'problem-main' }, prob.el, msg)), pad.el);

  const screen = h(
    'div',
    { class: 'screen play' },
    h(
      'header',
      { class: 'play-top' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Stop', onclick: askQuit }, '✕'),
      h('div', { class: 'play-title' }, `${w.sprintIcon} Beat my score · Level ${index + 1}`),
      score,
      clock,
    ),
    h('div', { class: 'bar' }, bar),
    body,
  );
  root.append(screen);

  timeouts.push(
    ...countdown(screen, best != null ? `Beat ${best}!` : w.ready, () => {
      running = true;
      startedAt = performance.now();
      show();
      clockTimer = window.setInterval(tick, 200);
    }),
  );

  function show() {
    prob.setFact(facts[i % facts.length]);
    entry.clear();
    stage.spawn();
    shownAt = performance.now();
  }

  function tick() {
    const elapsed = (performance.now() - startedAt) / 1000;
    const left = SPRINT_SECONDS - elapsed;
    clock.textContent = fmtTime(left);
    clock.classList.toggle('low', left <= 10);
    bar.style.width = `${Math.min(100, (elapsed / SPRINT_SECONDS) * 100)}%`;
    if (left <= 0) finish();
  }

  function submit() {
    if (!running || locked) return;
    if (entry.value === '') return prob.flash('shake');
    const f = facts[i % facts.length];
    const given = Number(entry.value);
    const correct = given === f.answer;
    const ms = performance.now() - shownAt;
    results.push({ fact: f, given, correct, ms });
    i++;
    const right = results.filter((r) => r.correct).length;
    score.textContent = `${w.scoreMark} ${right}`;
    if (correct) {
      const quick = ms < slowMs;
      if (quick) fast++;
      if (stage.golden) golden++;
      stage.strike({ fast: quick, run: combo.hit() });
      msg.className = 'msg';
      msg.textContent = best != null && right === best + 1 ? '🎉 New record! Keep going!' : '';
      show();
    } else {
      // Calm: show the right answer for a moment, then the next one.
      locked = true;
      combo.miss();
      stage.taunt();
      msg.className = 'msg';
      msg.textContent = factSolved(f);
      prob.setAnswer(String(f.answer));
      timeouts.push(
        window.setTimeout(() => {
          locked = false;
          if (running) show();
        }, 1000),
      );
    }
  }

  function finish() {
    if (done) return;
    done = true;
    running = false;
    window.clearInterval(clockTimer);
    pad.destroy();
    const today = dayKey();
    const r = applySprint(p, level, results, today);
    const reward = grant(
      p,
      activity('sprint', {
        right: r.score,
        total: results.length,
        bestCombo: combo.best,
        comboHits: combo.hits,
        fast,
        mastered: r.mastered,
        newBest: r.newBest,
        golden,
        foes: stage.zapped,
      }),
      today,
    );
    const stickers = awardStickers(p);
    app.save();
    const wrong: Fact[] = [];
    for (const x of results) if (!x.correct && !wrong.some((f) => f.key === x.fact.key)) wrong.push(x.fact);

    const title = r.newBest && r.prevBest != null ? 'New record!' : r.score > 0 ? `${r.score} right!` : 'Nice try!';
    const line =
      r.prevBest == null
        ? r.score > 0
          ? `That’s your score to beat next time.`
          : 'Try again and get as many as you can.'
        : r.newBest
          ? `${r.score} right. Your old best was ${r.prevBest}.`
          : `Your best is ${r.prevBest}. Try again to beat it!`;

    root.querySelector('.play-top')?.remove();
    root.querySelector('.bar')?.remove();
    body.replaceChildren(
      h(
        'div',
        { class: 'card results' },
        h('div', { class: 'results-icon', 'aria-hidden': 'true' }, artFor(r.newBest ? 'record' : 'sprint')),
        h('h1', null, title),
        r.newBest && r.prevBest != null ? h('p', { class: 'sprint-score' }, String(r.score)) : null,
        h('p', { class: 'results-line' }, line),
        rewardsView(reward),
        newStickersView(stickers),
        h(
          'div',
          { class: 'stack' },
          h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: () => app.go({ name: 'sprint', levelId: level.id }) }, `${w.sprintIcon} Go again`),
          wrong.length
            ? h('button', { class: 'btn', type: 'button', onclick: () => app.go({ name: 'fix', facts: wrong, then: { name: 'home' } }) }, w.fixMistakes)
            : null,
          h('button', { class: 'btn', type: 'button', onclick: () => app.go({ name: 'home' }) }, '🏠 Home'),
        ),
      ),
    );
    sfx.fanfare();
    if (r.newBest || stickers.length) confetti(root);
  }

  function askQuit() {
    confirmBox(root, 'Stop now? This round won’t count.', 'Stop', 'Keep going', () => {
      done = true;
      app.go({ name: 'home' });
    });
  }

  return () => {
    done = true;
    window.clearInterval(clockTimer);
    timeouts.forEach((t) => window.clearTimeout(t));
    pad.destroy();
  };
};
