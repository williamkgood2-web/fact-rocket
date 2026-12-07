/**
 * The final strike: the reveal at the end of a timed test. During the test nothing says right or
 * wrong (like paper). Here the test is replayed as a fight: each right answer is a hit on the boss,
 * and for each wrong one the boss hits back. With enough hits to pass she ends it with a finishing
 * move, and if that opened a new level she walks on to it and meets its boss. Tap to skip.
 */
import { setPose } from './art';
import { creature, type Species } from './creatures';
import { h, pulse } from './dom';
import { WEAPON_GLOW } from './hero';
import type { TestOutcome } from './engine';
import { calm, sparks } from './fx';
import { sfx } from './sound';
import { heroFig, theme, words } from './theme';

const START_MS = 900;
/** The finishing move: wind-up, then the blow lands. */
const FINISH_MS = 950;
/** How long the verdict stays up. */
const END_MS = 1500;
/** The walk to the next level. */
const LEVEL_UP_MS = 3400;

/** Her finishing move is named for what she carries. */
const MOVES: Record<string, string> = {
  glaive: 'Moon sweep!',
  sword: 'Star slash!',
  wand: 'Sparkle burst!',
  stick: 'Light storm!',
  moon: 'Crescent strike!',
  mic: 'Power note!',
};

/** Draws the blow itself over the boss: a different one for each thing she can carry. */
function finishingBlow(fx: HTMLElement, c: { x: number; y: number; size: number }, weapon: string): void {
  const put = (kind: string, vars: Record<string, string> = {}, delay = 0) => {
    const el = h('span', { class: `fin ${kind}` });
    el.style.left = `${c.x}px`;
    el.style.top = `${c.y}px`;
    el.style.setProperty('--s', `${Math.round(c.size)}px`);
    el.style.setProperty('--glow', WEAPON_GLOW[weapon as keyof typeof WEAPON_GLOW] ?? '#ffe27a');
    for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
    if (delay) el.style.animationDelay = `${delay}ms`;
    fx.append(el);
  };
  switch (weapon) {
    case 'sword':
      put('fin-cut');
      put('fin-cut cross');
      break;
    case 'wand':
      for (let i = 0; i < 8; i++) put('fin-star', { '--a': `${i * 45}deg` });
      break;
    case 'stick':
      [-0.5, 0.5, 0].forEach((x, i) => put('fin-beam', { '--x': String(x) }, i * 90));
      break;
    case 'moon':
      put('fin-moon');
      break;
    case 'mic':
      for (let i = 0; i < 3; i++) put('fin-ring', {}, i * 110);
      break;
    case 'glaive':
      put('fin-arc');
      put('fin-cut');
      break;
    default:
      put('fin-cut');
  }
}

export interface NextLevel {
  /** Its number, counting from 1. */
  number: number;
  name: string;
  boss: Species;
}

export function finalStrike(
  root: HTMLElement,
  o: { answers: boolean[]; outcome: TestOutcome; boss: Species; weapon?: string; next?: NextLevel | null; onDone(): void },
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
    foe.classList.toggle('scared', left > 0 && left <= need * 0.3);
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
        } else {
          // A miss: her bolt fizzles and the boss hits back.
          sfx.fizzle();
          const back = h('span', { class: 'bolt back' });
          back.style.left = `${to.x - to.size * 0.3}px`;
          back.style.top = `${to.y}px`;
          back.style.setProperty('--dx', `${Math.round(from.x - to.x + to.size * 0.3)}px`);
          back.style.setProperty('--dy', `${Math.round(from.y - to.y)}px`);
          fx.append(back);
          window.setTimeout(() => back.remove(), 400);
          window.setTimeout(() => !over && pulse(hero, 'ouch', 320), 240);
        }
      }, START_MS + i * stepMs),
    );
  });

  const endAt = START_MS + o.answers.length * stepMs + 450;
  const won = o.outcome.passed;
  const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

  if (won) {
    // The finishing move: she dashes in, one big blow, and the boss is gone.
    at(endAt, () => {
      title.textContent = MOVES[o.weapon ?? ''] ?? 'Finishing move!';
      pulse(title, 'big');
      sfx.wave();
      scene.classList.add('finisher');
      pulse(arena.querySelector<HTMLElement>('.arena-hero')!, 'dash', FINISH_MS);
    });
    at(endAt + FINISH_MS * 0.55, () => {
      finishingBlow(fx, center(foe), o.weapon ?? '');
      pulse(scene, 'flash', 450);
    });
    at(endAt + FINISH_MS, () => {
      sfx.boom();
      setPose(hero, 'cheer');
      const c = center(foe);
      foe.classList.remove('spawn', 'struck');
      foe.classList.add('zapped');
      sparks(fx, c.x, c.y, { n: 26, reach: c.size * 1.3 });
      pulse(arena, 'quake', 500);
      title.classList.add('gone');
      verdict.textContent = w.won(o.boss.name);
      verdict.className = 'strike-verdict won';
    });
    const next = o.next;
    if (next) {
      // A new level: the path opens, she walks on, and its boss shows itself.
      at(endAt + FINISH_MS + END_MS, () => {
        sfx.fanfare();
        scene.classList.remove('finisher');
        scene.classList.add('leveled');
        title.textContent = 'Level up!';
        title.classList.remove('gone');
        pulse(title, 'big');
        verdict.textContent = `Level ${next.number}: ${next.name}`;
        verdict.className = 'strike-verdict won';
        const walker = heroFig('cheer', { side: true });
        const nextBoss = creature(next.boss);
        arena.replaceChildren(
          h(
            'div',
            { class: 'level-path' },
            h('span', { class: 'path-stop done' }, String(next.number - 1)),
            h('span', { class: 'path-line' }, h('i', null)),
            h('span', { class: 'path-stop new' }, String(next.number)),
            h('div', { class: 'path-walker' }, walker),
            h('div', { class: 'path-boss' }, nextBoss, h('small', null, `Next: ${next.boss.name}`)),
          ),
        );
      });
      at(endAt + FINISH_MS + END_MS + LEVEL_UP_MS, finish);
    } else at(endAt + FINISH_MS + END_MS, finish);
  } else {
    // Not enough hits: the boss gets away, and she sees how close it was.
    at(endAt, () => {
      title.classList.add('gone');
      sfx.oops();
      foe.classList.remove('spawn', 'struck');
      foe.classList.add('escape');
      const left = Math.max(1, need - hits);
      verdict.textContent = `${w.lost(o.boss.name, left)}`;
      verdict.className = 'strike-verdict';
      hpText.textContent = `${left} more ${left === 1 ? 'hit' : 'hits'}`;
    });
    at(endAt + END_MS + 300, finish);
  }

  return () => {
    over = true;
    timers.forEach((t) => window.clearTimeout(t));
    window.removeEventListener('keydown', onKey);
  };
}

/** The reveal is skipped where motion is turned down, and when she answered nothing at all. */
export const wantsStrike = (answers: number): boolean => answers > 0 && !calm();
