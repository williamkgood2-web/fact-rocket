import type { ScreenFn } from '../app';
import { confirmBox, fmtTime, h } from '../dom';
import { buildTest, dayKey, scoreTest, type AnswerResult } from '../engine';
import { activity, comboTracker } from '../rewards';
import { battleStage } from '../stage';
import { awardStickers } from '../stickers';
import { applyTestResult, grant, levelById } from '../store';
import { foesFor, words } from '../theme';
import { answerEntry, countdown, numPad, problemView } from '../widgets';

/**
 * The worksheet-style timed test. No right/wrong feedback until the end, like paper:
 * every answer charges one strike, whatever it was, and the strikes are all let go at the end
 * (the final strike on the results screen), where each right answer is a hit on the boss.
 */
export const testScreen: ScreenFn<{ levelId: string }> = (root, app, s) => {
  const p = app.profile;
  const { level, index } = levelById(p, s.levelId);
  const rules = { ...p.settings };
  const facts = buildTest(level.facts, rules.questionCount);
  const cast = foesFor(level, index);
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
  const stage = battleStage({ cast });
  const screen = h(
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
    h('main', { class: 'play-body' }, h('div', { class: 'problem-wrap battle' }, stage.el, h('div', { class: 'problem-main' }, prob.el)), pad.el),
  );
  root.append(screen);
  stage.spawn({ boss: true });
  timeouts.push(...countdown(screen, words().ready, start));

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
    stage.charge(results.length);
    i++;
    if (i >= facts.length) finish();
    else show();
  }

  function finish() {
    if (done) return;
    done = true;
    running = false;
    window.clearInterval(clockTimer);
    const today = dayKey();
    const seconds = Math.min(rules.timeSeconds, Math.round((performance.now() - startedAt) / 1000));
    const outcome = scoreTest(results, rules);
    const r = applyTestResult(p, level, index, results, outcome, seconds, today);
    // Combos and lightning answers are worked out afterwards: nothing showed them during the test.
    const combo = comboTracker();
    let fast = 0;
    for (const x of results) {
      if (!x.correct) combo.miss();
      else {
        combo.hit();
        if (x.ms < rules.slowSeconds * 1000) fast++;
      }
    }
    const reward = grant(
      p,
      activity('test', {
        right: outcome.correct,
        total: outcome.total,
        bestCombo: combo.best,
        comboHits: combo.hits,
        fast,
        mastered: r.mastered,
        passed: outcome.passed,
        perfect: outcome.correct === outcome.total,
        firstPass: r.firstPass,
        newStars: r.newStars,
        newBest: r.newBest,
        foes: outcome.passed ? { [cast.boss.id]: 1 } : {},
      }),
      today,
    );
    const stickers = awardStickers(p).map((x) => x.id);
    app.save();
    app.go({
      name: 'results',
      levelId: level.id,
      results,
      outcome,
      seconds,
      unlockedNext: r.unlockedNext?.id ?? null,
      newBest: r.newBest,
      stickers,
      reward,
      reveal: true,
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
