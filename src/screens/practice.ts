import type { ScreenFn } from '../app';
import { confetti, h, starsView } from '../dom';
import { buildTest, dayKey, pickPractice, shuffle, weakFacts, type AnswerResult } from '../engine';
import { factSolved } from '../skills';
import { sfx } from '../sound';
import { awardStickers } from '../stickers';
import { applyPractice, levelById, openFacts } from '../store';
import { answerEntry, autoSpeak, foeView, hintVisual, newStickersView, numPad, problemView, speakButton } from '../widgets';
import { artFor, words } from '../theme';

const ROUND = 10;

/** Untimed practice with instant feedback and ten-frame hints. Leans toward weak facts. */
export const practiceScreen: ScreenFn<{ levelId: string; review?: boolean }> = (root, app, s) => {
  const p = app.profile;
  const { level, index } = levelById(p, s.levelId);
  const slowMs = p.settings.slowSeconds * 1000;
  // Fix-it review: only her missed and slow facts from every open level, each at least once.
  const weak = s.review ? weakFacts(openFacts(p), p.facts, slowMs) : [];
  const qs = s.review
    ? buildTest(shuffle(weak), Math.min(ROUND, weak.length >= 5 ? weak.length : weak.length * 2))
    : pickPractice(level.facts, p.facts, ROUND, slowMs);
  if (!qs.length) {
    app.go({ name: 'home' });
    return;
  }
  const w = words();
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
  const entry = answerEntry(3, (v) => prob.setAnswer(v));
  const msg = h('p', { class: 'msg', 'aria-live': 'polite' });
  const hint = h('div', { class: 'hint' });
  const speakBtn = speakButton(() => qs[i] ?? null);
  const foe = foeView({ ally: true });
  const hintBtn = h('button', { class: 'btn btn-small', type: 'button', onclick: showHint }, '💡 Show me');
  const pad = numPad({
    onDigit: (d) => !locked && entry.digit(d),
    onBack: () => !locked && entry.back(),
    onGo: check,
  });
  const body = h(
    'main',
    { class: 'play-body' },
    h('div', { class: 'problem-wrap' }, foe.el, h('div', { class: 'problem-row' }, prob.el, speakBtn), msg, hint, hintBtn),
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
        h('div', { class: 'play-title' }, s.review ? `${w.fixIcon} ${w.fixLabel}` : `Practice · Level ${index + 1} · ${level.name}`),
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
    foe.spawn();
    shownAt = performance.now();
    autoSpeak(p.settings.readAloud, qs[i]);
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
      foe.defeat();
      msg.textContent = w.praise[i % w.praise.length];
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
      foe.taunt();
      tries++;
      entry.clear();
      showHint();
      msg.textContent = tries >= 2 ? `${factSolved(f)}. Type ${f.answer}.` : 'Not quite. Try again!';
      msg.className = 'msg bad-text';
    }
  }

  function finish() {
    applyPractice(p, level, firstTries, dayKey(), s.review ? 'review' : 'practice');
    const stickers = awardStickers(p);
    const moreToFix = s.review && weakFacts(openFacts(p), p.facts, slowMs).length > 0;
    app.save();
    pad.destroy();
    const ratio = firstTryRight / qs.length;
    const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : 1;
    body.replaceChildren(
      h(
        'div',
        { class: 'card results' },
        h('div', { class: 'results-icon', 'aria-hidden': 'true' }, artFor('practice')),
        h('h1', null, s.review ? 'Review done!' : 'Nice practice!'),
        h('p', { class: 'results-line' }, `${firstTryRight} of ${qs.length} right on the first try`),
        starsView(stars, 3, 'huge'),
        newStickersView(stickers),
        h(
          'div',
          { class: 'stack' },
          !s.review || moreToFix
            ? h('button', { class: 'btn btn-accent btn-big', type: 'button', onclick: () => app.go({ name: 'practice', levelId: level.id, review: s.review }) }, s.review ? 'Review again' : 'Practice again')
            : h('p', { class: 'badge good' }, '✨ Nothing left to fix right now!'),
          h('button', { class: 'btn btn-primary', type: 'button', onclick: () => app.go({ name: 'test', levelId: level.id }) }, w.takeTest),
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
