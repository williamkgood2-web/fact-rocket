import type { ScreenFn } from '../app';
import { confetti, h, starsView } from '../dom';
import { dayKey, pickPractice, type AnswerResult } from '../engine';
import { factText } from '../skills';
import { sfx } from '../sound';
import { applyPractice, levelById } from '../store';
import { answerEntry, hintVisual, numPad, problemView } from '../widgets';

const ROUND = 10;

/** Untimed practice with instant feedback and ten-frame hints. Leans toward weak facts. */
export const practiceScreen: ScreenFn<{ levelId: string }> = (root, app, s) => {
  const p = app.profile;
  const { level, index } = levelById(p, s.levelId);
  const qs = pickPractice(level.facts, p.facts, ROUND, p.settings.slowSeconds * 1000);
  const firstTries: AnswerResult[] = [];
  let i = 0;
  let tries = 0;
  let hinted = false;
  let shownAt = 0;
  let locked = false;
  let firstTryRight = 0;
  const timeouts: number[] = [];

  const counter = h('span', { class: 'pill' });
  const prob = problemView();
  const entry = answerEntry(2, (v) => prob.setAnswer(v));
  const msg = h('p', { class: 'msg', 'aria-live': 'polite' });
  const hint = h('div', { class: 'hint' });
  const hintBtn = h('button', { class: 'btn btn-small', type: 'button', onclick: showHint }, '💡 Show me');
  const pad = numPad({
    onDigit: (d) => !locked && entry.digit(d),
    onBack: () => !locked && entry.back(),
    onGo: check,
  });
  const body = h(
    'main',
    { class: 'play-body' },
    h('div', { class: 'problem-wrap' }, prob.el, msg, hint, hintBtn),
    pad.el,
  );

  root.append(
    h(
      'div',
      { class: 'screen play' },
      h(
        'header',
        { class: 'play-top' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Stop practice', onclick: () => app.go({ name: 'home' }) }, '✕'),
        h('div', { class: 'play-title' }, `Practice · Level ${index + 1} · ${level.name}`),
        counter,
      ),
      body,
    ),
  );

  function show() {
    tries = 0;
    hinted = false;
    prob.setFact(qs[i]);
    entry.clear();
    counter.textContent = `${i + 1} of ${qs.length}`;
    msg.textContent = '';
    msg.className = 'msg';
    hint.replaceChildren();
    hintBtn.hidden = false;
    shownAt = performance.now();
  }

  function showHint() {
    hinted = true;
    hint.replaceChildren(hintVisual(qs[i]));
    hintBtn.hidden = true;
  }

  function check() {
    if (locked) return;
    if (entry.value === '') return prob.flash('shake');
    const f = qs[i];
    const given = Number(entry.value);
    const correct = given === f.answer;
    if (tries === 0) {
      // Only the first answer counts toward her stats. Using a hint counts as "still learning".
      firstTries.push({ fact: f, given, correct: correct && !hinted, ms: performance.now() - shownAt });
    }
    if (correct) {
      if (tries === 0 && !hinted) firstTryRight++;
      sfx.good();
      prob.flash('good');
      msg.textContent = ['Yes!', 'Great job!', 'You got it!', 'Super!'][i % 4];
      msg.className = 'msg good-text';
      locked = true;
      timeouts.push(
        window.setTimeout(() => {
          locked = false;
          i++;
          if (i < qs.length) show();
          else finish();
        }, 800),
      );
    } else {
      sfx.oops();
      prob.flash('bad');
      tries++;
      entry.clear();
      showHint();
      msg.textContent = tries >= 2 ? `${factText(f)} = ${f.answer}. Type ${f.answer}.` : 'Not quite. Try again!';
      msg.className = 'msg bad-text';
    }
  }

  function finish() {
    applyPractice(p, level, firstTries, dayKey());
    app.save();
    pad.destroy();
    const stars = firstTryRight >= 9 ? 3 : firstTryRight >= 7 ? 2 : 1;
    body.replaceChildren(
      h(
        'div',
        { class: 'card results' },
        h('div', { class: 'results-icon', 'aria-hidden': 'true' }, '⭐'),
        h('h1', null, 'Nice practice!'),
        h('p', { class: 'results-line' }, `${firstTryRight} of ${qs.length} right on the first try`),
        starsView(stars, 3, 'huge'),
        h(
          'div',
          { class: 'stack' },
          h('button', { class: 'btn btn-accent btn-big', type: 'button', onclick: () => app.go({ name: 'practice', levelId: level.id }) }, 'Practice again'),
          h('button', { class: 'btn btn-primary', type: 'button', onclick: () => app.go({ name: 'test', levelId: level.id }) }, '⏱️ Take the timed test'),
          h('button', { class: 'btn', type: 'button', onclick: () => app.go({ name: 'home' }) }, '🏠 Home'),
        ),
      ),
    );
    sfx.fanfare();
    confetti(root);
  }

  show();
  return () => {
    timeouts.forEach((t) => window.clearTimeout(t));
    pad.destroy();
  };
};
