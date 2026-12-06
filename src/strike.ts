/**
 * The final strike: the reveal at the end of a timed test. During the test nothing says right or
 * wrong (like paper). Here every answer is let go at once: each right one is a hit on the boss,
 * each wrong one fizzles. The boss falls when she has enough hits to pass. Tap to skip.
 */
import { setPose } from './art';
import { creature, type Species } from './creatures';
import { h, pulse } from './dom';
import type { TestOutcome } from './engine';
import { calm, sparks } from './fx';
import { sfx } from './sound';
import { heroFig, theme, words } from './theme';

const START_MS = 900;
const END_MS = 1500;

export function finalStrike(
  root: HTMLElement,
  o: { answers: boolean[]; outcome: TestOutcome; boss: Species; onDone(): void },
): () => void {
  const w = words();
  const need = o.outcome.needed;
  const timers: number[] = [];
  let over = false;

  const hero = heroFig('cool', { side: true });
  const foe = creature(o.boss);
  const hpFill = h('div', { class: 'hp-fill' });
  const hpText = h('span', { class: 'hp-text' }, String(need));
  const title = h('h1', { class: 'strike-title' }, w.strikeTitle);
  const arena = h(
    'div',
    { class: 'arena' },
    h('div', { class: 'arena-hero' }, hero),
    h(
      'div',
      { class: 'arena-boss' },
      h('p', { class: 'boss-name' }, o.boss.name),
      h('div', { class: 'hp', role: 'img', 'aria-label': `${need} to go` }, hpFill, hpText),
      h('div', { class: 'arena-foe' }, foe),
    ),
  );
  const fx = h('div', { class: 'arena-fx' });
  arena.append(fx);
  const verdict = h('p', { class: 'strike-verdict', 'aria-live': 'polite' });
  const scene = h(
    'div',
    { class: 'strike-scene', role: 'button', tabindex: '0', 'aria-label': 'Skip' },
    title,
    arena,
    verdict,
    h('p', { class: 'strike-skip' }, 'Tap to skip'),
  );

  const finish = () => {
    if (over) return;
    over = true;
    timers.forEach((t) => window.clearTimeout(t));
    window.removeEventListener('keydown', onKey);
    scene.remove();
    o.onDone();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
      e.preventDefault();
      finish();
    }
  };
  scene.addEventListener('click', finish);
  window.addEventListener('keydown', onKey);
  root.append(scene);
  pulse(foe, 'spawn');

  const center = (node: Element) => {
    const a = arena.getBoundingClientRect();
    const r = node.getBoundingClientRect();
    return { x: r.left + r.width / 2 - a.left, y: r.top + r.height / 2 - a.top, size: r.width };
  };

  let hits = 0;
  const setHp = () => {
    const left = Math.max(0, need - hits);
    hpFill.style.width = `${need ? (left / need) * 100 : 0}%`;
    hpText.textContent = String(left);
    foe.classList.toggle('dizzy', left === 0);
  };
  setHp();

  // All the strikes fit in about three seconds, however many problems the test has.
  const stepMs = Math.max(70, Math.min(170, 2800 / Math.max(1, o.answers.length)));
  o.answers.forEach((right, i) => {
    timers.push(
      window.setTimeout(() => {
        const from = center(hero);
        const to = center(foe);
        const bolt = h('span', { class: `bolt ${right ? 'hit' : 'miss'} ${theme()}` });
        bolt.style.left = `${from.x + from.size * 0.3}px`;
        bolt.style.top = `${from.y - from.size * 0.1}px`;
        bolt.style.setProperty('--dx', `${Math.round(to.x - from.x - from.size * 0.3)}px`);
        bolt.style.setProperty('--dy', `${Math.round(to.y - from.y + from.size * 0.1 + (Math.random() - 0.5) * to.size * 0.4)}px`);
        fx.append(bolt);
        window.setTimeout(() => bolt.remove(), 400);
        pulse(hero, 'attack', 300);
        if (right) {
          hits++;
          sfx.strike(hits);
          setHp();
          pulse(foe, 'struck');
          sparks(fx, to.x + (Math.random() - 0.5) * to.size * 0.5, to.y + (Math.random() - 0.5) * to.size * 0.5, { n: 5, reach: to.size * 0.35 });
        } else sfx.fizzle();
      }, START_MS + i * stepMs),
    );
  });

  const endAt = START_MS + o.answers.length * stepMs + 450;
  timers.push(
    window.setTimeout(() => {
      // The title keeps its place (only fades), so nothing jumps when the verdict comes.
      title.classList.add('gone');
      if (o.outcome.passed) {
        sfx.boom();
        setPose(hero, 'cheer');
        const at = center(foe);
        foe.classList.remove('spawn', 'struck');
        foe.classList.add('zapped');
        sparks(fx, at.x, at.y, { n: 18, reach: at.size });
        pulse(arena, 'quake', 500);
        verdict.textContent = w.won(o.boss.name);
        verdict.className = 'strike-verdict won';
      } else {
        sfx.oops();
        pulse(foe, 'taunt');
        verdict.textContent = w.lost(o.boss.name, Math.max(1, need - hits));
        verdict.className = 'strike-verdict';
      }
    }, endAt),
  );
  timers.push(window.setTimeout(finish, endAt + END_MS));

  return () => {
    over = true;
    timers.forEach((t) => window.clearTimeout(t));
    window.removeEventListener('keydown', onKey);
  };
}

/** The reveal is skipped where motion is turned down, and when she answered nothing at all. */
export const wantsStrike = (answers: number): boolean => answers > 0 && !calm();
