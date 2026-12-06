import type { Screen, ScreenFn } from '../app';
import { confetti, h } from '../dom';
import { dayKey } from '../engine';
import { activity, comboTracker } from '../rewards';
import { factSolved, type Fact } from '../skills';
import { battleStage } from '../stage';
import { activeLevel, grant } from '../store';
import { answerEntry, autoSpeak, hintVisual, numPad, problemView, rewardsView, speakButton } from '../widgets';
import { artFor, foesFor, words } from '../theme';

/** Walk back through missed facts with a ten-frame picture until each one is right. */
export const fixScreen: ScreenFn<{ facts: Fact[]; then: Screen }> = (root, app, s) => {
  const p = app.profile;
  const combo = comboTracker();
  let i = 0;
  let tries = 0;
  let firstTryRight = 0;
  let locked = false;
  const timeouts: number[] = [];

  const counter = h('span', { class: 'pill' });
  const prob = problemView();
  const entry = answerEntry(3, (v) => prob.setAnswer(v));
  const msg = h('p', { class: 'msg', 'aria-live': 'polite' });
  const hint = h('div', { class: 'hint' });
  const pad = numPad({
    onDigit: (d) => !locked && entry.digit(d),
    onBack: () => !locked && entry.back(),
    onGo: check,
  });
  const speakBtn = speakButton(() => s.facts[i] ?? null);
  const { level, index } = activeLevel(p);
  const stage = battleStage({ cast: foesFor(level, index) });
  const body = h(
    'main',
    { class: 'play-body' },
    h('div', { class: 'problem-wrap battle' }, stage.el, h('div', { class: 'problem-main' }, h('div', { class: 'problem-row' }, prob.el, speakBtn), msg, hint)),
    pad.el,
  );

  root.append(
    h(
      'div',
      { class: 'screen play' },
      h(
        'header',
        { class: 'play-top' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Done', onclick: () => app.go(s.then) }, '✕'),
        h('div', { class: 'play-title' }, words().fixMistakes),
        counter,
      ),
      body,
    ),
  );

  function show() {
    const f = s.facts[i];
    tries = 0;
    prob.setFact(f);
    entry.clear();
    counter.textContent = `${i + 1} of ${s.facts.length}`;
    msg.textContent = 'Use the picture to help.';
    msg.className = 'msg';
    hint.replaceChildren(hintVisual(f));
    stage.spawn();
    autoSpeak(p.settings.readAloud, f);
  }

  function check() {
    if (locked) return;
    if (entry.value === '') return prob.flash('shake');
    const f = s.facts[i];
    if (Number(entry.value) === f.answer) {
      if (tries === 0) {
        firstTryRight++;
        stage.strike({ run: combo.hit() });
      } else stage.strike();
      prob.flash('good');
      msg.textContent = `Yes! ${factSolved(f)}`;
      msg.className = 'msg good-text';
      locked = true;
      timeouts.push(
        window.setTimeout(() => {
          locked = false;
          i++;
          if (i < s.facts.length) show();
          else finish();
        }, 1100),
      );
    } else {
      combo.miss();
      stage.taunt();
      prob.flash('bad');
      tries++;
      entry.clear();
      msg.textContent = tries >= 2 ? `It’s ${f.answer}. Type ${f.answer}.` : 'Not quite. Use the picture and try again.';
      msg.className = 'msg bad-text';
    }
  }

  function finish() {
    pad.destroy();
    const reward = grant(
      p,
      activity('fix', { right: firstTryRight, total: s.facts.length, bestCombo: combo.best, comboHits: combo.hits, foes: stage.zapped }),
      dayKey(),
    );
    app.save();
    body.replaceChildren(
      h(
        'div',
        { class: 'card results' },
        h('div', { class: 'results-icon', 'aria-hidden': 'true' }, artFor('fixed')),
        h('h1', null, 'All fixed!'),
        h('p', { class: 'results-line' }, 'Those facts will come back in practice so they stick.'),
        rewardsView(reward),
        h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: () => app.go(s.then) }, 'Done'),
      ),
    );
    confetti(root);
  }

  show();
  return () => {
    timeouts.forEach((t) => window.clearTimeout(t));
    pad.destroy();
  };
};
