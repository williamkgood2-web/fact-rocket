import type { Screen, ScreenFn } from '../app';
import { confetti, h } from '../dom';
import { factSolved, type Fact } from '../skills';
import { sfx } from '../sound';
import { answerEntry, autoSpeak, foeView, hintVisual, numPad, problemView, speakButton } from '../widgets';
import { artFor, words } from '../theme';

/** Walk back through missed facts with a ten-frame picture until each one is right. */
export const fixScreen: ScreenFn<{ facts: Fact[]; then: Screen }> = (root, app, s) => {
  let i = 0;
  let tries = 0;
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
  const foe = foeView({ ally: true });
  const body = h(
    'main',
    { class: 'play-body' },
    h('div', { class: 'problem-wrap' }, foe.el, h('div', { class: 'problem-row' }, prob.el, speakBtn), msg, hint),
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
    foe.spawn();
    autoSpeak(app.profile.settings.readAloud, f);
  }

  function check() {
    if (locked) return;
    if (entry.value === '') return prob.flash('shake');
    const f = s.facts[i];
    if (Number(entry.value) === f.answer) {
      sfx.good();
      prob.flash('good');
      foe.defeat();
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
      sfx.oops();
      prob.flash('bad');
      foe.taunt();
      tries++;
      entry.clear();
      msg.textContent = tries >= 2 ? `It’s ${f.answer}. Type ${f.answer}.` : 'Not quite. Use the picture and try again.';
      msg.className = 'msg bad-text';
    }
  }

  function finish() {
    pad.destroy();
    body.replaceChildren(
      h(
        'div',
        { class: 'card results' },
        h('div', { class: 'results-icon', 'aria-hidden': 'true' }, artFor('fixed')),
        h('h1', null, 'All fixed!'),
        h('p', { class: 'results-line' }, 'Those facts will come back in practice so they stick.'),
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
