/**
 * Small visual effects: words that float up, bursts of sparks, numbers that count up, gems that fly.
 * Motion is skipped when the device asks for less of it; the words and numbers still show.
 */
import { gem } from './art';
import { calm, h, type Child } from './dom';

export { calm };

/** Words that float up and fade: "Combo ×5!", "+5". x and y are CSS positions inside host. */
export function floatText(host: HTMLElement, content: Child, cls = '', x = '50%', y = '50%'): void {
  const el = h('span', { class: `float-text ${cls}` }, content);
  el.style.left = x;
  el.style.top = y;
  host.append(el);
  window.setTimeout(() => el.remove(), 1300);
}

/** A burst of little stars flying out from a point (px inside host). */
export function sparks(host: HTMLElement, x: number, y: number, o: { n?: number; colors?: string[]; glyph?: string; reach?: number } = {}): void {
  if (calm()) return;
  const n = o.n ?? 8;
  const colors = o.colors ?? ['#ffd23f', '#ff8fd8', '#8ff0ff'];
  const box = h('div', { class: 'sparks' });
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
  for (let i = 0; i < n; i++) {
    const s = h('span', { class: 'spark' }, o.glyph ?? '✦');
    s.style.setProperty('--a', `${(360 / n) * i + Math.random() * 24}deg`);
    s.style.setProperty('--r', `${Math.round((o.reach ?? 48) * (0.7 + Math.random() * 0.6))}px`);
    s.style.color = colors[i % colors.length];
    box.append(s);
  }
  host.append(box);
  window.setTimeout(() => box.remove(), 800);
}

/** Counts a number up on screen. Returns a function that jumps straight to the end. */
export function countUp(el: HTMLElement, to: number, o: { from?: number; ms?: number; prefix?: string; delay?: number } = {}): () => void {
  const from = o.from ?? 0;
  const set = (n: number) => (el.textContent = `${o.prefix ?? ''}${n}`);
  if (calm() || to === from) {
    set(to);
    return () => {};
  }
  set(from);
  const ms = o.ms ?? Math.min(1400, 400 + Math.abs(to - from) * 18);
  let raf = 0;
  let start = 0;
  let finished = false;
  const frame = (t: number) => {
    if (!start) start = t + (o.delay ?? 0);
    const k = Math.max(0, Math.min(1, (t - start) / ms));
    set(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
    if (k < 1) raf = requestAnimationFrame(frame);
    else finished = true;
  };
  raf = requestAnimationFrame(frame);
  return () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    set(to);
  };
}

/** Gems fly from one thing on the page to another (the gift to her gem count). */
export function flyGems(from: Element, to: Element, n = 8): void {
  if (calm()) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const ax = a.left + a.width / 2;
  const ay = a.top + a.height / 2;
  for (let i = 0; i < n; i++) {
    const g = h('span', { class: 'fly-gem', 'aria-hidden': 'true' }, gem());
    g.style.left = `${ax}px`;
    g.style.top = `${ay}px`;
    g.style.setProperty('--dx', `${Math.round(b.left + b.width / 2 - ax)}px`);
    g.style.setProperty('--dy', `${Math.round(b.top + b.height / 2 - ay)}px`);
    g.style.setProperty('--sx', `${Math.round((Math.random() - 0.5) * 140)}px`);
    g.style.setProperty('--sy', `${Math.round(-20 - Math.random() * 70)}px`);
    g.style.animationDelay = `${i * 55}ms`;
    document.body.append(g);
    window.setTimeout(() => g.remove(), 950 + i * 55);
  }
}
