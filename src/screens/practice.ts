import type { ScreenFn } from '../app';
import { confetti, h } from '../dom';
import { buildTest, dayKey, pickPractice, shuffle, weakFacts, type AnswerResult } from '../engine';
import { activity, comboTracker, levelPower } from '../rewards';
import { factSolved } from '../skills';
import { sfx } from '../sound';
import { battleStage } from '../stage';
import { awardStickers } from '../stickers';
import { applyPractice, battleOpen, grant, levelById, openFacts } from '../store';
import { answerEntry, autoSpeak, hintVisual, newStickersView, numPad, problemView, rewardsView, speakButton, starsReveal } from '../widgets';
import { artFor, foesFor, words } from '../theme';

const ROUND = 10;

/**
 * Untimed practice with instant feedback and ten-frame hints. Leans toward weak facts.
 * Each problem is a foe on the battle stage: right on the first try zaps it and builds a combo.
 */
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
  const combo = comboTracker();
  let i = 0;
  let tries = 0;
  let hinted = false;
  let shownAt = 0;
  let locked = false;
  let firstTryRight = 0;
  let fast = 0;
  let golden = 0;
  const timeouts: number[] = [];

  const counter = h('span', { class: 'pill' });
  const prob = problemView();
  const entry = answerEntry(3, (v) => prob.setAnswer(v));
  const msg = h('p', { class: 'msg', 'aria-live': 'polite' });
  const hint = h('div', { class: 'hint' });
  const speakBtn = speakButton(() => qs[i] ?? null);
  // A golden foe turns up now and then in practice (not in the fix-it review: that one stays calm).
  const stage = battleStage({ cast: foesFor(level, index), goldenOdds: s.review ? 0 : 12 });
  const hintBtn = h('button', { class: 'btn btn-small', type: 'button', onclick: askHint }, '💡 Show me');
  const pad = numPad({
    onDigit: (d) => !locked && entry.digit(d),
    onBack: () => !locked && entry.back(),
    onGo: check,
  });
  const body = h(
    'main',
    { class: 'play-body' },
    h('div', { class: 'problem-wrap battle' }, stage.el, h('div', { class: 'problem-main' }, h('div', { class: 'problem-row' }, prob.el, speakBtn), msg, hint, hintBtn)),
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
    // The last one of a full round is the level's boss.
    stage.spawn({ boss: !s.review && i === qs.length - 1 });
    shownAt = performance.now();
    autoSpeak(p.settings.readAloud, qs[i]);
  }

  function showHint() {
    hinted = true;
    hint.replaceChildren(hintVisual(qs[i]));
    hintBtn.hidden = true;
  }

  /** Asking for the picture is fine, but it ends a combo: a combo is for facts she knows by heart. */
  function askHint() {
    combo.miss();
    stage.setCombo(0);
    showHint();
  }

  function check() {
    if (locked) return;
    if (entry.value === '') return prob.flash('shake');
    const f = qs[i];
    const given = Number(entry.value);
    const correct = given === f.answer;
    const ms = performance.now() - shownAt;
    const clean = tries === 0 && !hinted;
    if (tries === 0) {
      // Only the first answer counts toward her stats. Using a hint counts as "still learning".
      firstTries.push({ fact: f, given, correct: correct && !hinted, ms });
    }
    if (correct) {
      if (clean) {
        firstTryRight++;
        const quick = ms < slowMs;
        if (quick) fast++;
        if (stage.golden) golden++;
        stage.strike({ fast: quick, run: combo.hit() });
      } else stage.strike();
      prob.flash('good');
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
      combo.miss();
      stage.taunt();
      prob.flash('bad');
      tries++;
      entry.clear();
      showHint();
      msg.textContent = tries >= 2 ? `${factSolved(f)}. Type ${f.answer}.` : 'Not quite. Try again!';
      msg.className = 'msg bad-text';
    }
  }

  function lockedNote(): HTMLElement {
    const power = levelPower(level.facts, p.facts, slowMs);
    return h(
      'div',
      { class: 'results-gate', role: 'note' },
      h('b', null, `🔒 ${w.testLabel} · ${w.powerLabel} ${power.have} / ${power.need}`),
      h(
        'div',
        { class: 'meter slim', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(power.need), 'aria-valuenow': String(power.have), 'aria-label': w.powerLabel },
        h('div', { class: 'meter-fill', style: `width: ${power.need ? (power.have / power.need) * 100 : 0}%` }),
      ),
      h('span', null, w.lockedLine(foesFor(level, index).boss.name)),
    );
  }

  function finish() {
    const today = dayKey();
    const mode = s.review ? 'review' : 'practice';
    const mastered = applyPractice(p, level, firstTries, today, mode);
    const reward = grant(
      p,
      activity(mode, { right: firstTryRight, total: qs.length, bestCombo: combo.best, comboHits: combo.hits, fast, mastered, golden, foes: stage.zapped }),
      today,
    );
    const stickers = awardStickers(p);
    const moreToFix = s.review && weakFacts(openFacts(p), p.facts, slowMs).length > 0;
    app.save();
    pad.destroy();
    const ratio = firstTryRight / qs.length;
    const stars = starsReveal(ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : 1);
    timeouts.push(...stars.timers);
    body.replaceChildren(
      h(
        'div',
        { class: 'card results' },
        h('div', { class: 'results-icon', 'aria-hidden': 'true' }, artFor('practice')),
        h('h1', null, s.review ? 'Review done!' : 'Nice practice!'),
        h('p', { class: 'results-line' }, `${firstTryRight} of ${qs.length} right on the first try`),
        stars.el,
        rewardsView(reward),
        newStickersView(stickers),
        h(
          'div',
          { class: 'stack' },
          !s.review || moreToFix
            ? h('button', { class: 'btn btn-accent btn-big', type: 'button', onclick: () => app.go({ name: 'practice', levelId: level.id, review: s.review }) }, s.review ? 'Review again' : 'Practice again')
            : h('p', { class: 'badge good' }, '✨ Nothing left to fix right now!'),
          // The battle is only offered once she has earned it; until then, how far the shield has got.
          battleOpen(p, level)
            ? h('button', { class: 'btn btn-primary', type: 'button', onclick: () => app.go({ name: 'test', levelId: level.id }) }, w.takeTest)
            : lockedNote(),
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
