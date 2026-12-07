/**
 * The game layer's rules: gems, combos, daily quests and shield power.
 * Pure logic on plain data (no DOM, no saved-data shapes), so it is easy to test.
 * Gems reward effort and, most of all, learning: new facts mastered and levels passed pay the most.
 */
import { factStatus, knowsFast, speedFor, type FactStat } from './engine';
import type { Fact } from './skills';

// ---------- combos ----------

/** A run of this many right answers in a row is a combo. */
export const COMBO_MIN = 3;

export interface Combo {
  /** Right answer: returns the run so far. */
  hit(): number;
  /** Wrong answer (or a hint): the run starts over. */
  miss(): void;
  /** Right answers in a row right now. */
  readonly run: number;
  /** Longest run this round. */
  readonly best: number;
  /** Right answers given while a combo was going (each earns a bonus gem). */
  readonly hits: number;
}

export function comboTracker(): Combo {
  let run = 0;
  let best = 0;
  let hits = 0;
  return {
    hit() {
      run++;
      if (run > best) best = run;
      if (run >= COMBO_MIN) hits++;
      return run;
    },
    miss() {
      run = 0;
    },
    get run() {
      return run;
    },
    get best() {
      return best;
    },
    get hits() {
      return hits;
    },
  };
}

/** Runs worth a shout: 3, 5, 10, then every 5 after that. */
export const isComboMilestone = (run: number): boolean => run === 3 || run === 5 || (run >= 10 && run % 5 === 0);

// ---------- what she did in one round ----------

export type Mode = 'test' | 'practice' | 'review' | 'sprint' | 'rush' | 'fix' | 'placement';

export interface Activity {
  mode: Mode;
  /** Right answers that count (first try and no hint, in the untimed modes). */
  right: number;
  total: number;
  /** Longest run of right answers in a row. */
  bestCombo: number;
  /** Right answers given while a combo of 3 or more was going. */
  comboHits: number;
  /** Right answers quicker than the speed setting (purple-fast). */
  fast: number;
  /** Facts she knew fast for the very first time. */
  mastered: number;
  /** Timed test only. */
  passed?: boolean;
  perfect?: boolean;
  /** First time passing this level. */
  firstPass?: boolean;
  /** Stars earned beyond her best for this level. */
  newStars?: number;
  /** Beat her best time (test) or best score (sprint, rush). */
  newBest?: boolean;
  /** Golden foes zapped. */
  golden?: number;
  /** Rush only: waves cleared. */
  waves?: number;
  /** Foes zapped on the battle stage: kind → how many (for her book of foes). */
  foes?: Record<string, number>;
}

export const activity = (mode: Mode, a: Partial<Activity> = {}): Activity => ({
  mode,
  right: 0,
  total: 0,
  bestCombo: 0,
  comboHits: 0,
  fast: 0,
  mastered: 0,
  ...a,
});

// ---------- gems ----------

export type RewardKind = 'right' | 'combo' | 'pass' | 'perfect' | 'firstPass' | 'stars' | 'best' | 'mastered' | 'golden' | 'waves' | 'quest';

export interface RewardLine {
  kind: RewardKind;
  coins: number;
  /** How many: stars, facts, waves… (for the label). */
  count?: number;
}

export const GEMS = {
  right: 1,
  comboHit: 1,
  pass: 10,
  perfect: 10,
  firstPass: 25,
  star: 10,
  best: 5,
  perfectRound: 5,
  record: 10,
  mastered: 2,
  golden: 5,
  wave: 3,
  quest: 15,
} as const;

/** Gems for one round, as a list of reasons (the finish card shows them). */
export function coinsFor(a: Activity): RewardLine[] {
  const lines: RewardLine[] = [];
  const add = (kind: RewardKind, coins: number, count?: number) => {
    if (coins > 0) lines.push({ kind, coins, count });
  };
  add('right', a.right * GEMS.right, a.right);
  add('combo', a.comboHits * GEMS.comboHit, a.bestCombo);
  if (a.mode === 'test') {
    if (a.passed) add('pass', GEMS.pass);
    if (a.perfect) add('perfect', GEMS.perfect);
    if (a.firstPass) add('firstPass', GEMS.firstPass);
    add('stars', (a.newStars ?? 0) * GEMS.star, a.newStars);
    if (a.newBest) add('best', GEMS.best);
  } else if (a.mode === 'practice' || a.mode === 'review') {
    if (isPerfectRound(a)) add('perfect', GEMS.perfectRound);
  } else if (a.mode === 'sprint' || a.mode === 'rush') {
    if (a.newBest) add('best', GEMS.record);
    add('waves', (a.waves ?? 0) * GEMS.wave, a.waves);
  }
  add('mastered', a.mastered * GEMS.mastered, a.mastered);
  add('golden', (a.golden ?? 0) * GEMS.golden, a.golden);
  return lines;
}

export const sumCoins = (lines: RewardLine[]): number => lines.reduce((n, l) => n + l.coins, 0);

/** A whole round right on the first try (short review rounds don't count). */
export const isPerfectRound = (a: Activity): boolean => a.total >= 5 && a.right === a.total;

// ---------- daily quests ----------

export type QuestKind = 'zap' | 'practice' | 'battle' | 'sprint' | 'rush' | 'combo' | 'fast' | 'perfect' | 'master' | 'fix';

export interface Quest {
  kind: QuestKind;
  goal: number;
  progress: number;
  reward: number;
  done: boolean;
}

export interface Daily {
  /** The day these quests are for (dayKey). */
  day: string;
  quests: Quest[];
  /** She opened today's gift (it unlocks when all the quests are done). */
  opened: boolean;
}

/** Small seeded random number generator, so a day's quests are the same every time the app opens. */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const quest = (kind: QuestKind, goal: number): Quest => ({ kind, goal, progress: 0, reward: GEMS.quest, done: false });

/**
 * Three quests for a day: one about how much she plays, one that sends her to a game mode,
 * and one about playing well. What makes sense today depends on her progress:
 * fixing only when there is something to fix, mastering only when there are facts left to master.
 */
export function newDaily(day: string, seed: string, can: { fix: boolean; master: boolean; battle?: boolean }): Daily {
  const rand = seededRandom(`${day}:${seed}`);
  const pick = <T,>(list: T[]): T => list[Math.floor(rand() * list.length)];
  const volume = quest('zap', pick([20, 30, 40]));
  // The arcade game comes up most; a battle only when it is open to her.
  const modes = [quest('practice', 2), quest('sprint', 1), quest('rush', 1), quest('rush', 1)];
  if (can.battle !== false) modes.push(quest('battle', 1));
  const mode = pick<Quest>(modes);
  const skills: Quest[] = [quest('combo', pick([5, 8])), quest('fast', pick([5, 8])), quest('perfect', 1)];
  if (can.master) skills.push(quest('master', 3));
  // Fixing weak facts is the most useful thing she can do, so it comes up about half the time.
  const skill = can.fix && rand() < 0.5 ? quest('fix', 1) : pick(skills);
  return { day, quests: [volume, mode, skill], opened: false };
}

/** Moves the quests along after a round. Returns the ones this round finished. */
export function advanceQuests(d: Daily, a: Activity): Quest[] {
  const finished: Quest[] = [];
  for (const q of d.quests) {
    if (q.done) continue;
    q.progress = Math.min(q.goal, questProgress(q, a));
    if (q.progress >= q.goal) {
      q.done = true;
      finished.push(q);
    }
  }
  return finished;
}

function questProgress(q: Quest, a: Activity): number {
  const one = (yes: boolean) => q.progress + (yes ? 1 : 0);
  switch (q.kind) {
    case 'zap':
      return q.progress + a.right;
    case 'practice':
      return one(a.mode === 'practice');
    case 'battle':
      return one(a.mode === 'test');
    case 'sprint':
      return one(a.mode === 'sprint');
    case 'rush':
      return one(a.mode === 'rush');
    case 'combo':
      return Math.max(q.progress, a.bestCombo);
    case 'fast':
      return q.progress + a.fast;
    case 'perfect':
      return one(a.mode === 'test' ? !!a.perfect : (a.mode === 'practice' || a.mode === 'review') && isPerfectRound(a));
    case 'master':
      return q.progress + a.mastered;
    case 'fix':
      return one(a.mode === 'review' || a.mode === 'fix');
  }
}

export const allQuestsDone = (d: Daily): boolean => d.quests.every((q) => q.done);

/** The daily gift grows with her streak: 25 gems on day one, up to 60 from day eight on. */
export const chestCoins = (streakDays: number): number => 20 + 5 * Math.max(1, Math.min(streakDays, 8));

// ---------- shield power ----------

/** Big levels have hundreds of facts: the shield only looks at this many. */
export const POWER_FACTS = 40;
/** Knowing this share of them fast charges the shield and opens the level's battle. */
export const POWER_SHARE = 0.7;

/** How much of a level she knows fast: have of need facts. Full power opens the level's battle. */
export function levelPower(facts: Fact[], stats: Record<string, FactStat>, speedMs: number): { have: number; need: number } {
  const seen = new Set<string>();
  let have = 0;
  for (const f of facts) {
    if (seen.has(f.key)) continue;
    seen.add(f.key);
    if (knowsFast(factStatus(stats[f.key], speedFor(f, speedMs)))) have++;
  }
  const need = Math.ceil(Math.min(seen.size, POWER_FACTS) * POWER_SHARE);
  return { have: Math.min(have, need), need };
}

/** Gems an existing player gets, once, for everything she did before gems existed. */
export function welcomeGift(stars: number, stickers: number, fastFacts: number): number {
  return Math.min(500, 50 + 8 * stars + 8 * stickers + fastFacts);
}
