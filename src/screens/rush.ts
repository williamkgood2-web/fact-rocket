import type { ScreenFn } from '../app';
import { confetti, confirmBox, h, pulse } from '../dom';
import { buildTest, dayKey, STORY_TIME, type AnswerResult } from '../engine';
import { activity, comboTracker } from '../rewards';
import { factSolved, type Fact } from '../skills';
import { sfx } from '../sound';
import { battleStage } from '../stage';
import { awardStickers } from '../stickers';
import { applyRush, grant, levelById } from '../store';
import { answerEntry, countdown, newStickersView, numPad, problemView, rewardsView } from '../widgets';
import { artFor, foesFor, words } from '../theme';

const HEARTS = 3;
/** Every this many zaps is a wave, and the last foe of a wave is the boss. */
const WAVE = 10;
/** Each zap makes the next foe this much quicker. */
const SPEED_UP = 0.96;
/** The first wave is a warm-up: its first foe takes this many times longer, easing to the usual pace by wave two. */
const WARM_UP = 1.6;
/** A wrong answer lets the foe jump this much closer. */
const LUNGE = 0.25;

/**
 * Rush: foes come at her one at a time, and each right answer zaps one before it reaches her.
 * They start slow (plenty of time to think) and get quicker with every zap. A wrong answer lets
 * the foe jump closer, but she can try again. Three foes reaching her ends the rush.
 */
export const rushScreen: ScreenFn<{ levelId: string }> = (root, app, s) => {
  const p = app.profile;
  const { level, index } = levelById(p, s.levelId);
  const best = p.rushBest[level.id] ?? null;
  const facts = buildTest(level.facts, 400);
  const slowMs = p.settings.slowSeconds * 1000;
  // Plenty of time at first; never quicker than the speed a grown-up set as "fast".
  const startMs = Math.max(8000, slowMs + 6000);
  const floorMs = Math.max(3000, slowMs);
  const results: AnswerResult[] = [];
  const combo = comboTracker();
  const w = words();

  let i = -1;
  let zaps = 0;
  let waves = 0;
  let hearts = HEARTS;
  let fast = 0;
  let golden = 0;
  let tried = false;
  let limit = startMs;
  let foeStart = 0;
  let lunged = 0;
  let shownAt = 0;
  let startedAt = 0;
  let hiddenAt = 0;
  let running = false;
  let locked = false;
  let done = false;
  let raf = 0;
  const timeouts: number[] = [];

  const score = h('span', { class: 'pill score' }, `${w.scoreMark} 0`);
  const heartsView = h('span', { class: 'pill hearts', role: 'img' });
  const bar = h('div', { class: 'bar-fill' });
  const prob = problemView();
  const entry = answerEntry(3, (v) => prob.setAnswer(v));
  const msg = h('p', { class: 'msg', 'aria-live': 'polite' }, best != null ? `Score to beat: ${best}` : `Zap them before they reach you!`);
  const pad = numPad({
    onDigit: (d) => running && !locked && entry.digit(d),
    onBack: () => running && !locked && entry.back(),
    onGo: submit,
  });
  const stage = battleStage({ cast: foesFor(level, index), goldenOdds: 12 });
  const body = h('main', { class: 'play-body' }, h('div', { class: 'problem-wrap battle' }, stage.el, h('div', { class: 'problem-main' }, prob.el, msg)), pad.el);
  const screen = h(
    'div',
    { class: 'screen play rush' },
    h(
      'header',
      { class: 'play-top' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Stop', onclick: askQuit }, '✕'),
      h('div', { class: 'play-title' }, `${w.rushIcon} ${w.rushLabel} · Level ${index + 1}`),
      heartsView,
      score,
    ),
    h('div', { class: 'bar rush-bar' }, bar),
    body,
  );
  root.append(screen);
  drawHearts();

  timeouts.push(
    ...countdown(screen, best != null ? `Beat ${best}!` : w.ready, () => {
      running = true;
      startedAt = performance.now();
      next();
      raf = requestAnimationFrame(frame);
    }),
  );

  // If she switches away (a call, another app), the foes wait for her.
  const onHide = () => {
    if (document.hidden) hiddenAt = performance.now();
    else if (hiddenAt) {
      foeStart += performance.now() - hiddenAt;
      hiddenAt = 0;
    }
  };
  document.addEventListener('visibilitychange', onHide);

  function drawHearts() {
    heartsView.replaceChildren(...Array.from({ length: HEARTS }, (_, k) => h('span', { class: k < hearts ? 'heart' : 'heart lost' }, '❤️')));
    heartsView.setAttribute('aria-label', `${hearts} of ${HEARTS} hearts`);
  }

  const fact = (): Fact => facts[i % facts.length];

  function next() {
    i++;
    tried = false;
    lunged = 0;
    const boss = (zaps + 1) % WAVE === 0;
    const f = fact();
    // Word problems take reading; the boss gets a little longer too.
    const warm = zaps < WAVE ? WARM_UP - (WARM_UP - 1) * (zaps / WAVE) : 1;
    limit = Math.max(floorMs, startMs * SPEED_UP ** zaps) * warm * (f.story ? STORY_TIME : 1) * (boss ? 1.4 : 1);
    prob.setFact(f);
    entry.clear();
    stage.spawn({ boss, raid: waves });
    stage.approach(0);
    foeStart = shownAt = performance.now();
  }

  function frame(now: number) {
    if (done) return;
    if (running && !locked && !document.hidden) {
      const t = (now - foeStart) / limit + lunged;
      stage.approach(t);
      bar.style.width = `${Math.max(0, 1 - t) * 100}%`;
      bar.parentElement?.classList.toggle('low', t > 0.7);
      if (t >= 1) reached();
    }
    raf = requestAnimationFrame(frame);
  }

  /** The foe got to her: a heart is gone, and she sees the answer before the next one comes. */
  function reached() {
    const f = fact();
    if (!tried) results.push({ fact: f, given: null, correct: false, ms: performance.now() - shownAt });
    hearts--;
    drawHearts();
    pulse(heartsView, 'bump', 500);
    combo.miss();
    stage.bonk();
    locked = true;
    msg.className = 'msg';
    msg.textContent = factSolved(f);
    prob.setAnswer(String(f.answer));
    timeouts.push(
      window.setTimeout(() => {
        locked = false;
        if (hearts <= 0) return finish();
        msg.textContent = '';
        next();
      }, 1300),
    );
  }

  function submit() {
    if (!running || locked) return;
    if (entry.value === '') return prob.flash('shake');
    const f = fact();
    const given = Number(entry.value);
    const correct = given === f.answer;
    const ms = performance.now() - shownAt;
    // Only her first answer to each fact counts toward her stats.
    if (!tried) results.push({ fact: f, given, correct, ms });
    if (!correct) {
      tried = true;
      lunged += LUNGE;
      combo.miss();
      stage.taunt();
      prob.flash('bad');
      entry.clear();
      msg.className = 'msg bad-text';
      msg.textContent = 'Not quite. Try again!';
      return;
    }
    zaps++;
    score.textContent = `${w.scoreMark} ${zaps}`;
    if (tried) stage.strike();
    else {
      const quick = ms < slowMs;
      if (quick) fast++;
      if (stage.golden) golden++;
      stage.strike({ fast: quick, run: combo.hit() });
    }
    msg.className = 'msg';
    msg.textContent = best != null && zaps === best + 1 ? '🎉 New record! Keep going!' : '';
    if (zaps % WAVE === 0) {
      // A breather between waves.
      waves++;
      sfx.wave();
      locked = true;
      msg.className = 'msg good-text';
      msg.textContent = `Wave ${waves} cleared! Here they come again…`;
      bar.style.width = '100%';
      timeouts.push(
        window.setTimeout(() => {
          locked = false;
          msg.textContent = '';
          next();
        }, 1500),
      );
    } else next();
  }

  function finish() {
    if (done) return;
    done = true;
    running = false;
    cancelAnimationFrame(raf);
    pad.destroy();
    const today = dayKey();
    const seconds = Math.round((performance.now() - startedAt) / 1000);
    const r = applyRush(p, level, results, zaps, seconds, today);
    const reward = grant(
      p,
      activity('rush', {
        right: results.filter((x) => x.correct).length,
        total: results.length,
        bestCombo: combo.best,
        comboHits: combo.hits,
        fast,
        mastered: r.mastered,
        newBest: r.newBest,
        golden,
        waves,
        foes: stage.zapped,
      }),
      today,
    );
    const stickers = awardStickers(p);
    app.save();
    const wrong: Fact[] = [];
    for (const x of results) if (!x.correct && !wrong.some((f) => f.key === x.fact.key)) wrong.push(x.fact);

    const record = r.newBest && r.prevBest != null;
    const line =
      r.prevBest == null
        ? r.score > 0
          ? 'That’s your score to beat next time.'
          : 'They were quick! Try again.'
        : r.newBest
          ? `Your old best was ${r.prevBest}.`
          : `Your best is ${r.prevBest}. Try again to beat it!`;

    screen.querySelector('.play-top')?.remove();
    screen.querySelector('.bar')?.remove();
    body.replaceChildren(
      h(
        'div',
        { class: 'card results' },
        h('div', { class: 'results-icon', 'aria-hidden': 'true' }, artFor(record ? 'record' : 'sprint')),
        h('h1', null, record ? 'New record!' : r.score > 0 ? `${r.score} ${r.score === 1 ? w.foe : w.foes} zapped!` : 'Nice try!'),
        record ? h('p', { class: 'sprint-score' }, String(r.score)) : null,
        h('p', { class: 'results-line' }, line),
        rewardsView(reward),
        newStickersView(stickers),
        h(
          'div',
          { class: 'stack' },
          h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: () => app.go({ name: 'rush', levelId: level.id }) }, `${w.rushIcon} Go again`),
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
    // The foes wait while she decides.
    const pausedAt = performance.now();
    locked = true;
    confirmBox(root, 'Stop now? This rush won’t count.', 'Stop', 'Keep going', () => {
      done = true;
      app.go({ name: 'home' });
    });
    const overlay = root.querySelector('.overlay');
    const resume = window.setInterval(() => {
      if (overlay?.isConnected) return;
      window.clearInterval(resume);
      if (done) return;
      foeStart += performance.now() - pausedAt;
      locked = false;
    }, 100);
    timeouts.push(resume);
  }

  return () => {
    done = true;
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', onHide);
    timeouts.forEach((t) => {
      window.clearTimeout(t);
      window.clearInterval(t);
    });
    pad.destroy();
  };
};
