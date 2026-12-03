/** Reusable kid-facing pieces: number pad, answer entry, problem display, ten-frame hints. */
import { h, pulse } from './dom';
import { factSpeech, takeAwayDots } from './engine';
import { canSpeak, speak } from './speech';
import type { Sticker } from './stickers';
import { factText, type Fact } from './skills';

export interface NumPad {
  el: HTMLElement;
  destroy(): void;
}

/** Phone-style 3×4 pad. Also listens to a real keyboard: digits, Backspace, Enter. */
export function numPad(o: { onDigit(d: number): void; onBack(): void; onGo(): void; goLabel?: string }): NumPad {
  const key = (label: string, cls: string, fn: () => void, aria?: string) =>
    h(
      'button',
      {
        class: `key ${cls}`,
        type: 'button',
        'aria-label': aria,
        onmousedown: (e: Event) => e.preventDefault(),
        onclick: fn,
      },
      label,
    );
  const el = h(
    'div',
    { class: 'numpad' },
    [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => key(String(d), '', () => o.onDigit(d))),
    key('⌫', 'key-back', o.onBack, 'Delete'),
    key('0', '', () => o.onDigit(0)),
    key(o.goLabel ?? 'Go', 'key-go', o.onGo),
  );
  const onKey = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (document.querySelector('.overlay')) return;
    if (/^[0-9]$/.test(e.key)) o.onDigit(Number(e.key));
    else if (e.key === 'Backspace') o.onBack();
    else if (e.key === 'Enter') o.onGo();
    else return;
    e.preventDefault();
  };
  window.addEventListener('keydown', onKey);
  return { el, destroy: () => window.removeEventListener('keydown', onKey) };
}

export function answerEntry(max: number, render: (v: string) => void) {
  let value = '';
  return {
    get value() {
      return value;
    },
    digit(d: number) {
      if (value.length >= max) return;
      value = value === '0' ? String(d) : value + d;
      render(value);
    },
    back() {
      value = value.slice(0, -1);
      render(value);
    },
    clear() {
      value = '';
      render(value);
    },
  };
}

export function problemView() {
  const q = h('span', { class: 'q' });
  const ans = h('span', { class: 'ans empty' });
  const el = h('div', { class: 'problem' }, q, h('span', { class: 'eq' }, '='), ans);
  return {
    el,
    setFact(f: Fact) {
      this.setText(factText(f));
      el.setAttribute('aria-label', `${factText(f)} equals`);
    },
    setText(text: string) {
      q.textContent = text;
      el.classList.toggle('long', text.length >= 6);
    },
    setAnswer(v: string) {
      ans.textContent = v;
      ans.classList.toggle('empty', v === '');
    },
    flash(kind: 'good' | 'bad' | 'shake') {
      pulse(el, kind);
    },
  };
}

/**
 * Ten-frame picture of a fact. Addition: first number in purple, second in orange.
 * Subtraction: the whole, with the part being taken away crossed out.
 */
export function hintVisual(f: Fact): HTMLElement {
  const total = f.op === '+' ? f.a + f.b : f.a;
  const frames = Math.max(1, Math.ceil(total / 10));
  const gone = f.op === '-' ? takeAwayDots(f.a, f.b) : [];
  const kindAt = (i: number): string => {
    if (i >= total) return 'dot';
    if (f.op === '+') return i < f.a ? 'dot a' : 'dot b';
    return gone[i] ? 'dot gone' : 'dot a';
  };
  const caption =
    f.op === '+' ? `${f.a} and ${f.b} more` : `${f.a} take away ${f.b}`;
  return h(
    'div',
    { class: 'hint-visual', role: 'img', 'aria-label': caption },
    h(
      'div',
      { class: 'frames' },
      Array.from({ length: frames }, (_, fi) =>
        h('div', { class: 'frame' }, Array.from({ length: 10 }, (_, ci) => h('span', { class: kindAt(fi * 10 + ci) }))),
      ),
    ),
    h('p', { class: 'hint-caption' }, caption),
  );
}

export { factText };

/** 🔊 button that reads the current problem aloud. Hidden where the browser has no voices. */
export function speakButton(current: () => Fact | null): HTMLElement {
  return h(
    'button',
    {
      class: 'icon-btn speak-btn',
      type: 'button',
      'aria-label': 'Read it to me',
      hidden: !canSpeak(),
      onmousedown: (e: Event) => e.preventDefault(),
      onclick: () => {
        const f = current();
        if (f) speak(factSpeech(f));
      },
    },
    '🔊',
  );
}

/** Reads the problem aloud if the grown-up turned read-aloud on. */
export function autoSpeak(on: boolean, f: Fact): void {
  if (on) speak(factSpeech(f));
}

/** "New sticker!" banner for finish screens. */
export function newStickersView(stickers: Sticker[]): HTMLElement | null {
  if (!stickers.length) return null;
  return h(
    'div',
    { class: 'new-stickers' },
    h('p', { class: 'new-stickers-title' }, stickers.length === 1 ? 'New sticker!' : `${stickers.length} new stickers!`),
    h(
      'div',
      { class: 'new-stickers-row' },
      stickers.map((s) =>
        h('div', { class: 'sticker earned pop-in' }, h('span', { class: 'sticker-emoji', 'aria-hidden': 'true' }, s.emoji), h('span', { class: 'sticker-name' }, s.name)),
      ),
    ),
  );
}
