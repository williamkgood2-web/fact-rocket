/** Reusable kid-facing pieces: number pad, answer entry, problem display, ten-frame hints. */
import { demon, DEMON_VARIANTS, heroGirl } from './art';
import { h, pulse } from './dom';
import { blocksPlan, takeAwayDots } from './engine';
import { canSpeak, speak } from './speech';
import { stickerLook, type Sticker } from './stickers';
import { factSpeech, factText, type Fact } from './skills';
import { theme, words } from './theme';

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
  const eq = h('span', { class: 'eq' }, '=');
  const ans = h('span', { class: 'ans empty' });
  const after = h('span', { class: 'q after', hidden: true });
  const el = h('div', { class: 'problem' }, q, eq, ans, after);
  const size = (chars: number) => {
    el.classList.toggle('long', chars >= 6);
    el.classList.toggle('xlong', chars >= 9);
  };
  return {
    el,
    setFact(f: Fact) {
      el.classList.toggle('story', !!f.story);
      if (f.story) {
        // Word problem: the story, then the answer box on its own line.
        q.textContent = f.story;
        eq.hidden = true;
        after.hidden = true;
        size(0);
      } else if (f.form) {
        // Missing number: "47 = 40 + [ ]" or "47 = [ ] + 7".
        q.textContent = f.form.before;
        eq.hidden = true;
        after.textContent = f.form.after;
        after.hidden = !f.form.after;
        size(f.form.before.length + f.form.after.length + 2);
      } else {
        this.setText(factText(f));
      }
      el.setAttribute('aria-label', factSpeech(f));
    },
    setText(text: string) {
      el.classList.remove('story');
      q.textContent = text;
      eq.hidden = false;
      after.hidden = true;
      size(text.length + 2);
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
 * A picture that shows how to work the problem out:
 * - small adding and taking away: ten frames
 * - bigger numbers: base-ten blocks (tens rods and ones cubes)
 * - times: an array, a rows of b
 */
export function hintVisual(f: Fact): HTMLElement {
  if (f.op === '×') return arrayVisual(f);
  if (f.op === '÷') return divisionVisual(f);
  if (Math.max(f.a, f.op === '+' ? f.a + f.b : 0) > 20) return blocksVisual(f);
  return tenFrameVisual(f);
}

function tenFrameVisual(f: Fact): HTMLElement {
  const total = f.op === '+' ? f.a + f.b : f.a;
  const frames = Math.max(1, Math.ceil(total / 10));
  const gone = f.op === '-' ? takeAwayDots(f.a, f.b) : [];
  const kindAt = (i: number): string => {
    if (i >= total) return 'dot';
    if (f.op === '+') return i < f.a ? 'dot a' : 'dot b';
    return gone[i] ? 'dot gone' : 'dot a';
  };
  const caption = f.op === '+' ? `${f.a} and ${f.b} more` : `${f.a} take away ${f.b}`;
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

function blocksVisual(f: Fact): HTMLElement {
  // Missing tens or ones ("47 = 40 + _"): show the number split into tens (purple) and ones (orange).
  const plan = f.form ? blocksPlan(f.a - (f.a % 10), '+', f.a % 10) : blocksPlan(f.a, f.op === '-' ? '-' : '+', f.b);
  const rod = (cls: string) => h('span', { class: `rod ${cls}` }, Array.from({ length: 10 }, () => h('span')));
  const cube = (cls: string) => h('span', { class: `cube ${cls}` });
  // Crossed-out blocks are the last ones in each group, so what is left stays together.
  const rods = [
    ...Array.from({ length: plan.tens }, (_, i) => rod(i >= plan.tens - plan.goneTens ? 'a gone' : 'a')),
    ...Array.from({ length: plan.addTens }, () => rod('b')),
  ];
  const cubes = [
    ...Array.from({ length: plan.ones }, (_, i) => cube(i >= plan.ones - plan.goneOnes ? 'a gone' : 'a')),
    ...Array.from({ length: plan.addOnes }, () => cube('b')),
  ];
  const caption = f.form
    ? `${f.a} is ${Math.floor(f.a / 10)} tens and ${f.a % 10} ones.`
    : f.op === '+' && f.b < 10 && f.a % 10 === 0
      ? `${f.a / 10} tens and ${f.b} ones.`
      : f.op === '+'
        ? `${f.a} and ${f.b} more. Put the ones together: 10 ones make a new ten.`
      : plan.broke
        ? `${f.a} take away ${f.b}. Not enough ones, so one ten became 10 ones.`
        : `${f.a} take away ${f.b}. Take away tens, then ones.`;
  return h(
    'div',
    { class: 'hint-visual blocks', role: 'img', 'aria-label': caption },
    h('div', { class: 'blocks-row' }, h('div', { class: 'rods' }, rods), h('div', { class: 'cubes' }, cubes)),
    h('p', { class: 'hint-caption' }, caption),
  );
}

function arrayVisual(f: Fact): HTMLElement {
  const caption = f.a === 0 || f.b === 0 ? `${f.a} rows of ${f.b} is nothing at all` : `${f.a} rows of ${f.b}`;
  return h(
    'div',
    { class: 'hint-visual', role: 'img', 'aria-label': caption },
    h(
      'div',
      { class: 'array', style: `grid-template-columns: repeat(${Math.max(1, f.b)}, auto)` },
      Array.from({ length: f.a * f.b }, (_, i) => h('span', { class: `dot ${Math.floor(i / f.b) % 2 ? 'b' : 'a'}` })),
    ),
    h('p', { class: 'hint-caption' }, caption),
  );
}

/** 24 ÷ 6: 24 dots in rows of 6. Count the rows. */
function divisionVisual(f: Fact): HTMLElement {
  const caption = `${f.a} in rows of ${f.b}. How many rows?`;
  return h(
    'div',
    { class: 'hint-visual', role: 'img', 'aria-label': caption },
    h(
      'div',
      { class: 'array', style: `grid-template-columns: repeat(${f.b}, auto)` },
      Array.from({ length: f.a }, (_, i) => h('span', { class: `dot ${Math.floor(i / f.b) % 2 ? 'b' : 'a'}` })),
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
  // Word problems are always read aloud in the untimed modes: first graders are still learning to read.
  if (on || f.story) speak(factSpeech(f));
}

/** "New sticker!" banner for finish screens. */
export function newStickersView(stickers: Sticker[]): HTMLElement | null {
  if (!stickers.length) return null;
  const w = words();
  return h(
    'div',
    { class: 'new-stickers' },
    h('p', { class: 'new-stickers-title' }, stickers.length === 1 ? `New ${w.sticker}!` : `${stickers.length} new ${w.stickers}!`),
    h(
      'div',
      { class: 'new-stickers-row' },
      stickers.map((s) => {
        const look = stickerLook(s);
        return h('div', { class: 'sticker earned pop-in' }, h('span', { class: 'sticker-emoji', 'aria-hidden': 'true' }, look.emoji), h('span', { class: 'sticker-name' }, look.name));
      }),
    ),
  );
}

export interface Foe {
  el: HTMLElement;
  /** A new demon pops in (call when a problem is shown). */
  spawn(): void;
  /** Right answer: the demon gets zapped and sparkles away. */
  defeat(): void;
  /** Wrong answer: the demon wiggles and giggles. */
  taunt(): void;
}

/**
 * A little demon in the corner of the problem card, in the Demon Hunter look only.
 * Each right answer zaps it; a new one (in a new color) appears with the next problem.
 * With ally, the hunter buddy also pops up in the bottom corner to cheer each zap.
 */
export function foeView(o: { ally?: boolean } = {}): Foe {
  const el = h('div', { class: 'foe-layer', 'aria-hidden': 'true' });
  if (theme() !== 'hunter') {
    el.hidden = true;
    return { el, spawn() {}, defeat() {}, taunt() {} };
  }
  const spot = h('div', { class: 'foe' });
  const ally = o.ally ? h('div', { class: 'ally' }, heroGirl('cheer')) : null;
  el.append(spot);
  if (ally) el.append(ally);
  let n = Math.floor(Math.random() * DEMON_VARIANTS);
  return {
    el,
    spawn() {
      n = (n + 1) % DEMON_VARIANTS;
      // A zapped demon finishes sparkling away on its own while the new one pops in.
      spot.querySelectorAll('.demon:not(.zapped)').forEach((x) => x.remove());
      const d = h('div', { class: `demon v${n}` });
      d.append(demon());
      spot.append(d);
      pulse(d, 'spawn');
    },
    defeat() {
      if (ally) pulse(ally, 'show');
      const d = spot.querySelector<HTMLElement>('.demon');
      if (!d || d.classList.contains('zapped')) return;
      d.classList.remove('spawn', 'taunt');
      d.classList.add('zapped');
      const burst = h(
        'div',
        { class: 'zap' },
        h('span', { class: 'slash' }),
        Array.from({ length: 8 }, (_, i) => {
          const spark = h('span', { class: 'spark' }, '✦');
          spark.style.setProperty('--a', `${i * 45 + 20}deg`);
          return spark;
        }),
      );
      spot.append(burst);
      window.setTimeout(() => {
        d.remove();
        burst.remove();
      }, 650);
    },
    taunt() {
      const d = spot.querySelector<HTMLElement>('.demon');
      if (d) pulse(d, 'taunt');
    },
  };
}
