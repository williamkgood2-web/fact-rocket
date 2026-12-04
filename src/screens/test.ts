import type { ScreenFn } from '../app';
import { confirmBox, fmtTime, h } from '../dom';
import { buildTest, dayKey, scoreTest, type AnswerResult } from '../engine';
import { sfx } from '../sound';
import { awardStickers } from '../stickers';
import { applyTestResult, levelById } from '../store';
import { countdownArt, words } from '../theme';
import { answerEntry, numPad, problemView } from '../widgets';

/** The worksheet-style timed test. No right/wrong feedback until the end, like paper. */
export const testScreen: ScreenFn<{ levelId: string }> = (root, app, s) => {
  const p = app.profile;
  const { level, index } = levelById(p, s.levelId);
  const rules = { ...p.settings };
  const facts = buildTest(level.facts, rules.questionCount);
  const results: AnswerResult[] = [];
  let i = 0;
  let shownAt = 0;
  let startedAt = 0;
  let running = false;
  let done = false;
  let clockTimer: number | undefined;
  const timeouts: number[] = [];

  const counter = h('span', { class: 'pill' }, `1 of ${facts.length}`);
  const clock = h('span', { class: 'pill clock', role: 'timer' }, fmtTime(rules.timeSeconds));
  const bar = h('div', { class: 'bar-fill' });
  const prob = problemView();
  const entry = answerEntry(3, (v) => prob.setAnswer(v));
  const pad = numPad({
    onDigit: (d) => running && entry.digit(d),
    onBack: () => running && entry.back(),
    onGo: submit,
  });
  const countNum = h('div', { class: 'countdown-num' }, '3');
  const countdown = h('div', { class: 'countdown', 'aria-live': 'assertive' }, countdownArt(), h('p', null, words().ready), countNum);

  root.append(
    h(
      'div',
      { class: 'screen play' },
      h(
        'header',
        { class: 'play-top' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Stop test', onclick: askQuit }, '✕'),
        h('div', { class: 'play-title' }, `Level ${index + 1} · ${level.name}`),
        counter,
        clock,
      ),
      h('div', { class: 'bar' }, bar),
      h('main', { class: 'play-body' }, h('div', { class: 'problem-wrap' }, prob.el), pad.el),
      countdown,
    ),
  );

  // 3, 2, 1, Go!
  const steps = ['3', '2', '1', words().go];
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
      start();
    }, steps.length * 800),
  );

  function start() {
    running = true;
    startedAt = performance.now();
    show();
    clockTimer = window.setInterval(tick, 200);
  }

  function show() {
    prob.setFact(facts[i]);
    entry.clear();
    counter.textContent = `${i + 1} of ${facts.length}`;
    bar.style.width = `${(i / facts.length) * 100}%`;
    shownAt = performance.now();
  }

  function tick() {
    const left = rules.timeSeconds - (performance.now() - startedAt) / 1000;
    clock.textContent = fmtTime(left);
    clock.classList.toggle('low', left <= 10);
    if (left <= 0) finish();
  }

  function submit() {
    if (!running) return;
    if (entry.value === '') {
      prob.flash('shake');
      return;
    }
    const f = facts[i];
    const given = Number(entry.value);
    results.push({ fact: f, given, correct: given === f.answer, ms: performance.now() - shownAt });
    i++;
    if (i >= facts.length) finish();
    else show();
  }

  function finish() {
    if (done) return;
    done = true;
    running = false;
    window.clearInterval(clockTimer);
    const seconds = Math.min(rules.timeSeconds, Math.round((performance.now() - startedAt) / 1000));
    const outcome = scoreTest(results, rules);
    const r = applyTestResult(p, level, index, results, outcome, seconds, dayKey());
    const stickers = awardStickers(p).map((x) => x.id);
    app.save();
    if (outcome.passed) sfx.fanfare();
    app.go({
      name: 'results',
      levelId: level.id,
      results,
      outcome,
      seconds,
      unlockedNext: r.unlockedNext?.id ?? null,
      newBest: r.newBest,
      stickers,
    });
  }

  function askQuit() {
    confirmBox(root, 'Stop this test? It won’t be scored.', 'Stop', 'Keep going', () => {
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
