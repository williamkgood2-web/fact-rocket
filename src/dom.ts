/** Tiny DOM helpers: h() builds elements, plus a few shared bits of UI. */
import { words } from './theme';

export type Child = Node | string | number | null | undefined | false | Child[];
type Props = Record<string, unknown>;

export function h(tag: string, props?: Props | null, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  if (props)
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
      else if (k === 'class') el.className = String(v);
      else if (k === 'value') (el as HTMLInputElement).value = String(v);
      else if (k === 'checked') (el as HTMLInputElement).checked = Boolean(v);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  addChildren(el, children);
  return el;
}

export function addChildren(el: ParentNode, children: Child[]): void {
  for (const c of children) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) addChildren(el, c);
    else el.append(c instanceof Node ? c : String(c));
  }
}

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function starsView(n: number, max = 3, cls = ''): HTMLElement {
  return h(
    'span',
    { class: `stars ${cls}`, role: 'img', 'aria-label': `${n} of ${max} stars` },
    Array.from({ length: max }, (_, i) => h('span', { class: i < n ? 'star on' : 'star' }, '★')),
  );
}

/** Restarts a CSS animation class on an element. With ms, the class comes off again after that long. */
export function pulse(el: HTMLElement, cls: string, ms?: number): void {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  if (ms) window.setTimeout(() => el.classList.remove(cls), ms);
}

export function confirmBox(
  root: HTMLElement,
  message: string,
  yesLabel: string,
  noLabel: string,
  onYes: () => void,
): void {
  const close = () => overlay.remove();
  const overlay = h(
    'div',
    { class: 'overlay', role: 'dialog', 'aria-modal': 'true' },
    h(
      'div',
      { class: 'dialog' },
      h('p', { class: 'dialog-text' }, message),
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: close }, noLabel),
        h('button', { class: 'btn btn-danger', type: 'button', onclick: () => (close(), onYes()) }, yesLabel),
      ),
    ),
  );
  root.append(overlay);
}

/** A friendly box over the page with one button: news, a prize, something to celebrate. */
export function popup(root: HTMLElement, content: Child[], buttonLabel: string, onClose?: () => void): void {
  const close = () => {
    overlay.remove();
    onClose?.();
  };
  const overlay = h(
    'div',
    { class: 'overlay', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'dialog popup' }, content, h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: close }, buttonLabel)),
  );
  root.append(overlay);
  overlay.querySelector<HTMLElement>('button')?.focus();
}

/** Asks before something she might not mean, in a friendly way (buying in the shop). */
export function askBox(root: HTMLElement, content: Child[], yesLabel: string, noLabel: string, onYes: () => void): void {
  const close = () => overlay.remove();
  const overlay = h(
    'div',
    { class: 'overlay', role: 'dialog', 'aria-modal': 'true' },
    h(
      'div',
      { class: 'dialog popup' },
      content,
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: close }, noLabel),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => (close(), onYes()) }, yesLabel),
      ),
    ),
  );
  root.append(overlay);
}

/** The device asks for less motion: effects show their result without the movement. */
export const calm = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function confetti(root: HTMLElement): void {
  if (calm()) return;
  const colors = words().confetti;
  const box = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < 60; i++) {
    const piece = h('span');
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.8}s`;
    piece.style.animationDuration = `${2 + Math.random() * 1.5}s`;
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    box.append(piece);
  }
  root.append(box);
  setTimeout(() => box.remove(), 4500);
}
