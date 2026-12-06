/**
 * The battle stage: a strip at the top of the problem card with the player's hero on the left
 * and a foe on the right. Right answers zap the foe; a run of them builds a combo.
 * It draws and makes the sounds; the screens decide what counts (combos, golden foes, gems).
 */
import { setPose } from './art';
import { creature, type LevelCast, type Species } from './creatures';
import { h, pulse } from './dom';
import { floatText, sparks } from './fx';
import { GEMS, isComboMilestone } from './rewards';
import { sfx } from './sound';
import { heroFig, theme, words } from './theme';
import { gemsView } from './widgets';

export interface Stage {
  el: HTMLElement;
  /**
   * The next foe pops in: the level's boss with boss, otherwise one of its foes (now and then a golden one).
   * In Rush the bosses take turns: raid says which wave this is.
   */
  spawn(o?: { boss?: boolean; raid?: number }): void;
  /** Right answer: the hero attacks and the foe is zapped. run is her run of right answers so far. */
  strike(o?: { fast?: boolean; run?: number }): void;
  /** Wrong answer: the foe wiggles and giggles, and the combo is gone. */
  taunt(): void;
  /** The timed test: the hero charges a strike, the same for every answer (it never says right or wrong). */
  charge(count: number): void;
  /** Rush: how close the foe has come, from 0 (just arrived) to 1 (it reached her). */
  approach(t: number): void;
  /** Rush: the foe reached her. */
  bonk(): void;
  /** Shows her run of right answers (0 hides it: she used a hint, or the run is over). */
  setCombo(run: number): void;
  /** The round is over: the hero celebrates. */
  cheer(): void;
  /** The foe on stage right now is a golden one. */
  readonly golden: boolean;
  /** Foes zapped this round: kind → how many. */
  readonly zapped: Record<string, number>;
}

const SPARKS: Record<string, string[]> = {
  hunter: ['#ffd23f', '#ff8fd8', '#8ff0ff'],
  rocket: ['#ffb400', '#ff8a3d', '#ffffff'],
};

export function battleStage(o: { cast: LevelCast; goldenOdds?: number }): Stage {
  const w = words();
  const hero = heroFig('cool', { side: true });
  const heroSpot = h('div', { class: 'stage-hero' }, hero);
  const combo = h('div', { class: 'combo', hidden: true });
  const mid = h('div', { class: 'stage-mid' }, combo);
  const foeSpot = h('div', { class: 'stage-foe' });
  const fx = h('div', { class: 'stage-fx' });
  const el = h('div', { class: 'stage', 'aria-hidden': 'true' }, heroSpot, mid, foeSpot, fx);

  const zapped: Record<string, number> = {};
  let slot: HTMLElement | null = null;
  let foe: HTMLElement | null = null;
  let species: Species | null = null;
  let golden = false;
  let said = 0;
  let saidAt = 0;

  /** Floating words stack up when several come at once ("Lightning!" and "Combo ×5!"). */
  const say = (content: Parameters<typeof floatText>[1], cls: string) => {
    const now = performance.now();
    if (now - saidAt > 500) said = 0;
    saidAt = now;
    floatText(mid, content, cls, '50%', `${16 + (said++ % 3) * 24}%`);
  };

  const centerOf = (node: Element) => {
    const s = el.getBoundingClientRect();
    const r = node.getBoundingClientRect();
    return { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top, size: r.width };
  };

  const setCombo = (run: number) => {
    combo.hidden = run < 2;
    combo.textContent = `×${run}`;
    combo.classList.toggle('hot', run >= 5);
    combo.classList.toggle('blazing', run >= 10);
    if (run >= 2) pulse(combo, 'bump');
  };

  return {
    el,
    zapped,
    get golden() {
      return golden;
    },

    spawn(s = {}) {
      // A zapped foe finishes sparkling away on its own while the next one pops in.
      foeSpot.querySelectorAll('.foe-slot').forEach((x) => !x.querySelector('.zapped') && x.remove());
      const others = o.cast.foes.filter((x) => x !== species);
      species = !s.boss ? others[Math.floor(Math.random() * others.length)] : s.raid != null ? o.cast.raid[s.raid % o.cast.raid.length] : o.cast.boss;
      golden = !s.boss && !!o.goldenOdds && Math.random() < 1 / o.goldenOdds;
      foe = creature(species, { golden });
      slot = h('div', { class: 'foe-slot' }, foe);
      foeSpot.classList.toggle('big', !!s.boss);
      foeSpot.append(slot);
      pulse(foe, 'spawn');
    },

    strike({ fast = false, run = 0 } = {}) {
      const d = foe;
      if (!d || !species || d.classList.contains('zapped')) return;
      const gone = slot;
      const big = foeSpot.classList.contains('big');
      if (big) sfx.boom();
      else sfx.hit(run);
      if (fast) sfx.crit();
      if (golden) sfx.coin();
      if (isComboMilestone(run)) sfx.combo(run);

      pulse(hero, 'attack', 450);
      const at = centerOf(d);
      d.classList.remove('spawn', 'taunt');
      d.classList.add('zapped');
      zapped[species.id] = (zapped[species.id] ?? 0) + 1;

      const cut = h('span', { class: theme() === 'hunter' ? 'slash' : 'laser' });
      if (theme() === 'hunter') {
        cut.style.left = `${at.x}px`;
        cut.style.top = `${at.y}px`;
        cut.style.width = `${at.size * 1.7}px`;
      } else {
        const from = centerOf(hero);
        const start = from.x + from.size / 2 - 4;
        cut.style.left = `${start}px`;
        cut.style.top = `${from.y}px`;
        cut.style.width = `${Math.max(0, at.x - start)}px`;
      }
      fx.append(cut);
      sparks(fx, at.x, at.y, { n: big ? 14 : 8, reach: at.size * (big ? 0.9 : 0.75), colors: golden ? ['#ffe27a', '#fff3b0', '#ffc93a'] : SPARKS[theme()] });
      if (big) pulse(el, 'quake', 500);

      if (golden) say(gemsView(GEMS.golden, { plus: true }), 'gold');
      if (fast) say(`⚡ ${w.fast}`, 'fast');
      if (isComboMilestone(run)) say(`Combo ×${run}!`, 'hot');
      setCombo(run);

      window.setTimeout(() => {
        gone?.remove();
        cut.remove();
      }, 650);
    },

    taunt() {
      sfx.oops();
      if (foe && !foe.classList.contains('zapped')) pulse(foe, 'taunt');
      setCombo(0);
    },

    charge(count) {
      sfx.swing();
      pulse(hero, 'attack', 450);
      combo.hidden = false;
      combo.classList.add('charge');
      combo.textContent = `⚡${count}`;
      pulse(combo, 'bump');
    },

    approach(t) {
      if (!slot) return;
      const k = Math.max(0, Math.min(1, t));
      const gap = foeSpot.offsetLeft - (heroSpot.offsetLeft + heroSpot.offsetWidth) + foeSpot.offsetWidth * 0.2;
      slot.style.transform = `translateX(${-Math.round(k * Math.max(0, gap))}px)`;
      foeSpot.classList.toggle('close', k > 0.7);
    },

    bonk() {
      sfx.hurt();
      pulse(hero, 'hurt', 550);
      if (foe) pulse(foe, 'taunt');
      setCombo(0);
    },

    setCombo,

    cheer() {
      setPose(hero, 'cheer');
    },
  };
}
