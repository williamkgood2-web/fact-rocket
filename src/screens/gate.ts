import type { Screen, ScreenFn } from '../app';
import { h } from '../dom';
import { answerEntry, numPad, problemView } from '../widgets';

/** Grown-ups only: a quick multiplication question keeps little fingers out of settings. */
export const gateScreen: ScreenFn<{ then: Screen }> = (root, app, s) => {
  let a = 0;
  let b = 0;
  const prob = problemView();
  const entry = answerEntry(3, (v) => prob.setAnswer(v));
  const msg = h('p', { class: 'msg', 'aria-live': 'polite' });
  const pad = numPad({ onDigit: (d) => entry.digit(d), onBack: () => entry.back(), onGo: check, goLabel: 'OK' });
  const back = () => app.go(app.data.profiles.length > 1 && !app.data.activeId ? { name: 'profiles' } : { name: 'home' });

  const ask = () => {
    a = 6 + Math.floor(Math.random() * 4);
    b = 4 + Math.floor(Math.random() * 6);
    prob.setText(`${a} × ${b}`);
    entry.clear();
  };

  function check() {
    if (entry.value === '') return prob.flash('shake');
    if (Number(entry.value) === a * b) app.go(s.then);
    else {
      prob.flash('bad');
      msg.textContent = 'Not quite. Here’s a new one.';
      ask();
    }
  }

  root.append(
    h(
      'div',
      { class: 'screen play' },
      h(
        'header',
        { class: 'play-top' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Back', onclick: back }, '✕'),
        h('div', { class: 'play-title' }, '🔒 Grown-ups only'),
      ),
      h(
        'main',
        { class: 'play-body' },
        h('div', { class: 'problem-wrap' }, h('p', { class: 'muted' }, 'Answer to open settings'), prob.el, msg),
        pad.el,
      ),
    ),
  );
  ask();
  return () => pad.destroy();
};
