import type { ScreenFn } from '../app';
import { confetti, confirmBox, fmtTime, h } from '../dom';
import { buildTest, dayKey, type AnswerResult } from '../engine';
import { factText, type Fact } from '../skills';
import { sfx } from '../sound';
import { awardStickers } from '../stickers';
import { applySprint, levelById, SPRINT_SECONDS } from '../store';
import { answerEntry, newStickersView, numPad, problemView } from '../widgets';

/**
 * Beat my score: as many right as she can in 60 seconds, against her own best for the level.
 * Right answers move on at once; a wrong one calmly shows the answer, then moves on.
 */
export const sprintScreen: ScreenFn<{ levelId: string }> = (root, app, s) => {
  const p = app.profile;
  const { level, index } = levelById(p, s.levelId);
  const best = p.sprintBest[level.id] ?? null;
  const facts = buildTest(level.facts, 300);
  const results: AnswerResult[] = [];
  let i = 0;
  let shownAt = 0;
  let startedAt = 0;
  let running = false;
  let locked = false;
  let done = false;
  let clockTimer: number | undefined;
  const timeouts: number[] = [];

  const score = h('span', { class: 'pill score' }, '✓ 0');
  const clock = h('span', { class: 'pill clock', role: 'timer' }, fmtTime(SPRINT_SECONDS));
  const bar = h('div', { class: 'bar-fill' });
  const prob = problemView();
  const entry = answerEntry(2, (v) => prob.setAnswer(v));
  const msg = h('p', { class: 'msg', 'aria-live': 'polite' }, best != null ? `Score to beat: ${best}` : 'Get as many as you can!');
  const pad = numPad({
    onDigit: (d) => running && !locked && entry.digit(d),
    onBack: () => running && !locked && entry.back(),
    onGo: submit,
  });
  const countNum = h('div', { class: 'countdown-num' }, '3');
  const countdown = h(
    'div',
    { class: 'countdown', 'aria-live': 'assertive' },
    h('p', null, best != null ? `Beat ${best}!` : 'Get ready!'),
    countNum,
  );
  const body = h('main', { class: 'play-body' }, h('div', { class: 'problem-wrap' }, prob.el, msg), pad.el);

  root.append(
    h(
      'div',
      { class: 'screen play' },
      h(
        'header',
        { class: 'play-top' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Stop', onclick: askQuit }, '✕'),
        h('div', { class: 'play-title' }, `⚡ Beat my score · Level ${index + 1}`),
        score,
        clock,
      ),
      h('div', { class: 'bar' }, bar),
      body,
      countdown,
    ),
  );

  const steps = ['3', '2', '1', 'Go!'];
  steps.forEach((label, n) =>
    timeouts.push(
      window.setTimeout(() => {
        countNum.textContent = label;
        countNum.classList.remove('pop');
        void countNum.offsetWidth;
        countNum.classList.add('pop');
        if (n < 3) sfx.tick();
        else sfx.go();
      }, n * 800),
    ),
  );
  timeouts.push(
    window.setTimeout(() => {
      countdown.remove();
      running = true;
      startedAt = performance.now();
      show();
      clockTimer = window.setInterval(tick, 200);
    }, steps.length * 800),
  );

  function show() {
    prob.setFact(facts[i % facts.length]);
    entry.clear();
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
    results.push({ fact: f, given, correct, ms: performance.now() - shownAt });
    i++;
    const right = results.filter((r) => r.correct).length;
    score.textContent = `✓ ${right}`;
    if (correct) {
      sfx.good();
      msg.className = 'msg';
      msg.textContent = best != null && right === best + 1 ? '🎉 New record! Keep going!' : '';
      show();
    } else {
      // Calm: show the right answer for a moment, then the next one.
      locked = true;
      msg.className = 'msg';
      msg.textContent = `${factText(f)} = ${f.answer}`;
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
    const r = applySprint(p, level, results, dayKey());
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
        h('div', { class: 'results-icon', 'aria-hidden': 'true' }, r.newBest ? '🏆' : '⚡'),
        h('h1', null, title),
        r.newBest && r.prevBest != null ? h('p', { class: 'sprint-score' }, String(r.score)) : null,
        h('p', { class: 'results-line' }, line),
        newStickersView(stickers),
        h(
          'div',
          { class: 'stack' },
          h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: () => app.go({ name: 'sprint', levelId: level.id }) }, '⚡ Go again'),
          wrong.length
            ? h('button', { class: 'btn', type: 'button', onclick: () => app.go({ name: 'fix', facts: wrong, then: { name: 'home' } }) }, '🛠️ Fix my mistakes')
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
