/** Pure logic: building tests, scoring, fact stats, streaks. No DOM here, so it is easy to test. */
import type { Fact } from './skills';

export interface FactStat {
  tries: number;
  right: number;
  /** Last 5 results, oldest first. */
  recent: boolean[];
  /** Smoothed time for correct answers, in ms. */
  avgMs: number | null;
  /** Set once she has known this fact fast, so "new fact mastered!" is only celebrated the first time. */
  m?: 1;
}

/**
 * Speed colors step up 2 seconds at a time from the speed setting (5 s here):
 * super = purple, under 5 s · fast = green, up to 7 s · slow = yellow, up to 9 s · veryslow = orange, slower.
 */
export type FactStatus = 'new' | 'missed' | 'veryslow' | 'slow' | 'fast' | 'super';

/** How many more seconds each speed color gets than the one before it. */
export const SPEED_STEP_MS = 2000;
/** A word problem has to be read first: wherever speed counts, it gets this many times longer. */
export const STORY_TIME = 2.5;
/** The speed setting as it applies to one fact. */
export const speedFor = (f: { story?: string }, speedMs: number): number => (f.story ? speedMs * STORY_TIME : speedMs);

export interface AnswerResult {
  fact: Fact;
  given: number | null;
  correct: boolean;
  ms: number;
}

export interface TestRules {
  questionCount: number;
  timeSeconds: number;
  maxMisses: number;
}

export interface TestOutcome {
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  needed: number;
  passed: boolean;
  stars: number;
}

export function shuffle<T>(arr: T[], rand = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Worksheet-style test: every fact in the level shows up before any repeats, and no fact comes twice in a row. */
export function buildTest(pool: Fact[], count: number, rand = Math.random): Fact[] {
  if (pool.length === 0) return [];
  const out: Fact[] = [];
  while (out.length < count) {
    const round = shuffle(pool, rand);
    if (out.length && round.length > 1 && round[0].key === out[out.length - 1].key) round.push(round.shift()!);
    out.push(...round);
  }
  return out.slice(0, count);
}

/** speedMs is the speed setting: under it is purple, then each color gets SPEED_STEP_MS more. */
export function factStatus(stat: FactStat | undefined, speedMs: number): FactStatus {
  if (!stat || stat.tries === 0) return 'new';
  if (stat.recent.slice(-3).includes(false)) return 'missed';
  const ms = stat.avgMs;
  if (ms == null) return 'fast';
  if (ms < speedMs) return 'super';
  if (ms <= speedMs + SPEED_STEP_MS) return 'fast';
  if (ms <= speedMs + 2 * SPEED_STEP_MS) return 'slow';
  return 'veryslow';
}

/** Purple and green both count as knowing a fact fast. */
export const knowsFast = (s: FactStatus): boolean => s === 'super' || s === 'fast';

export function recordAnswer(stat: FactStat | undefined, correct: boolean, ms: number | null): FactStat {
  const s: FactStat = stat
    ? { ...stat, recent: [...stat.recent] }
    : { tries: 0, right: 0, recent: [], avgMs: null };
  s.tries++;
  if (correct) s.right++;
  s.recent.push(correct);
  if (s.recent.length > 5) s.recent.shift();
  if (correct && ms != null) {
    const capped = Math.min(ms, 20000);
    s.avgMs = s.avgMs == null ? Math.round(capped) : Math.round(s.avgMs * 0.6 + capped * 0.4);
  }
  return s;
}

const WEIGHT: Record<FactStatus, number> = { missed: 6, veryslow: 4, slow: 3, new: 2, fast: 1, super: 1 };

/** Practice leans toward facts she misses, answers slowly, or hasn't seen yet. */
export function pickPractice(
  pool: Fact[],
  stats: Record<string, FactStat>,
  count: number,
  slowMs: number,
  rand = Math.random,
): Fact[] {
  if (pool.length === 0) return [];
  const out: Fact[] = [];
  const gap = Math.min(3, pool.length - 1);
  while (out.length < count) {
    const recent = new Set(out.slice(out.length - gap).map((f) => f.key));
    const candidates = gap > 0 ? pool.filter((f) => !recent.has(f.key)) : pool;
    const weights = candidates.map((f) => WEIGHT[factStatus(stats[f.key], slowMs)]);
    let r = rand() * weights.reduce((x, y) => x + y, 0);
    let pick = candidates[candidates.length - 1];
    for (let i = 0; i < candidates.length; i++) {
      r -= weights[i];
      if (r < 0) {
        pick = candidates[i];
        break;
      }
    }
    out.push(pick);
  }
  return out;
}

/** Unanswered problems (time ran out) count as misses, like on a paper sheet. */
export function scoreTest(results: { correct: boolean }[], rules: TestRules): TestOutcome {
  const total = rules.questionCount;
  const correct = results.filter((r) => r.correct).length;
  const wrong = results.length - correct;
  const unanswered = Math.max(0, total - results.length);
  const needed = Math.max(0, total - rules.maxMisses);
  const passed = correct >= needed;
  const stars = passed ? (correct === total ? 3 : 2) : correct >= total / 2 ? 1 : 0;
  return { total, correct, wrong, unanswered, needed, passed, stars };
}

/**
 * Which dots to cross out in a ten-frame picture of whole − part (first frame = dots 0–9).
 * Follows the strategies first graders are taught:
 * - within 10, or few enough to take from the ones: cross out from the end (13 − 2 leaves 11)
 * - taking 10: cross out the whole full ten (14 − 10 leaves the 4)
 * - otherwise "take from ten": cross out of the full ten, keep the ones (14 − 6 → 4 + 4)
 */
export function takeAwayDots(whole: number, part: number): boolean[] {
  const out = Array.from({ length: whole }, () => false);
  const cross = (from: number, to: number) => {
    for (let i = Math.max(0, from); i < Math.min(whole, to); i++) out[i] = true;
  };
  const ones = whole - 10;
  if (whole <= 10 || part <= ones) cross(whole - part, whole);
  else if (part >= 10) {
    cross(0, 10);
    cross(whole - (part - 10), whole);
  } else cross(10 - part, 10);
  return out;
}

export interface Streak {
  count: number;
  lastDay: string | null;
}

export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function shiftDay(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + delta));
}

export function bumpStreak(s: Streak, today: string): Streak {
  if (s.lastDay === today) return s;
  return { count: s.lastDay === shiftDay(today, -1) ? s.count + 1 : 1, lastDay: today };
}

export function currentStreak(s: Streak, today: string): number {
  return s.lastDay === today || s.lastDay === shiftDay(today, -1) ? s.count : 0;
}

// ---------- placement warm-up ----------

/** An answer counts toward placement only if it is right and quick enough to show she knows it. */
export const PLACEMENT_MS = 5000;

export type PlacementStep = 'pass' | 'more' | 'stop';

/**
 * After each problem at a level: 2 asked, both right → pass; both wrong → stop.
 * One of two → ask 2 more and need 3 of 4.
 */
export function placementStep(ok: boolean[]): PlacementStep | null {
  const right = ok.filter(Boolean).length;
  if (ok.length < 2) return null;
  if (ok.length === 2) return right === 2 ? 'pass' : right === 0 ? 'stop' : 'more';
  if (ok.length < 4) return right >= 3 ? 'pass' : right + (4 - ok.length) < 3 ? 'stop' : null;
  return right >= 3 ? 'pass' : 'stop';
}

/**
 * Problems to ask for one level: facts this level adds that earlier levels don't have,
 * not asked yet, and not the trivial "+ 0" / "− 0" kind past level 1.
 */
export function placementFacts(
  levels: { facts: Fact[] }[],
  index: number,
  used: Set<string>,
  count: number,
  rand = Math.random,
): Fact[] {
  const earlier = new Set(levels.slice(0, index).flatMap((l) => l.facts.map((f) => f.key)));
  const own = levels[index].facts.filter((f) => !used.has(f.key));
  const tiers = [
    own.filter((f) => !earlier.has(f.key) && (index === 0 || f.b !== 0)),
    own.filter((f) => !earlier.has(f.key)),
    own,
  ];
  const out: Fact[] = [];
  for (const tier of tiers) {
    for (const f of shuffle(tier, rand)) {
      if (out.length >= count) break;
      if (!out.some((x) => x.key === f.key)) out.push(f);
    }
  }
  return out;
}

// ---------- fix-it review ----------

/** Facts she has missed recently or answers slowly, missed ones first. Duplicates (same key) removed. */
export function weakFacts(pool: Fact[], stats: Record<string, FactStat>, slowMs: number): Fact[] {
  const seen = new Set<string>();
  const missed: Fact[] = [];
  const verySlow: Fact[] = [];
  const slow: Fact[] = [];
  for (const f of pool) {
    if (seen.has(f.key)) continue;
    seen.add(f.key);
    const s = factStatus(stats[f.key], slowMs);
    if (s === 'missed') missed.push(f);
    else if (s === 'veryslow') verySlow.push(f);
    else if (s === 'slow') slow.push(f);
  }
  return [...missed, ...verySlow, ...slow];
}

export { factSpeech } from './skills';

// ---------- base-ten blocks picture ----------

export interface BlocksPlan {
  /** First number as rods (tens) and cubes (ones). */
  tens: number;
  ones: number;
  /** Addition: what the second number adds, drawn in the second color. */
  addTens: number;
  addOnes: number;
  /** Subtraction: how many rods and cubes get crossed out. */
  goneTens: number;
  goneOnes: number;
  /** Subtraction that needs regrouping: one ten was broken into 10 ones. */
  broke: boolean;
}

/**
 * How to draw a + b or a − b with tens rods and ones cubes. When there aren't enough ones to
 * take away, one rod is traded for 10 cubes first, the way 2nd graders are taught to regroup.
 */
export function blocksPlan(a: number, op: '+' | '-', b: number): BlocksPlan {
  let tens = Math.floor(a / 10);
  let ones = a % 10;
  const bt = Math.floor(b / 10);
  const bo = b % 10;
  if (op === '+') return { tens, ones, addTens: bt, addOnes: bo, goneTens: 0, goneOnes: 0, broke: false };
  let broke = false;
  if (bo > ones && tens > 0) {
    tens -= 1;
    ones += 10;
    broke = true;
  }
  return { tens, ones, addTens: 0, addOnes: 0, goneTens: bt, goneOnes: bo, broke };
}

// ---------- printable worksheets ----------

/**
 * Problems for a paper worksheet. Tricky facts come first (each up to twice), then the rest is
 * filled from the fill pool, leaning toward weak facts. Shuffled, with no fact twice in a row.
 */
export function worksheetFacts(
  tricky: Fact[],
  fill: Fact[],
  stats: Record<string, FactStat>,
  count: number,
  slowMs: number,
  rand = Math.random,
): Fact[] {
  const picked = [...tricky, ...tricky].slice(0, Math.min(count, tricky.length * 2));
  if (picked.length < count && fill.length) picked.push(...pickPractice(fill, stats, count - picked.length, slowMs, rand));
  const out = shuffle(picked, rand);
  // Break up repeats that landed side by side.
  for (let i = 1; i < out.length; i++) {
    if (out[i].key !== out[i - 1].key) continue;
    const j = out.findIndex((f, k) => k > i && f.key !== out[i].key && out[k - 1]?.key !== out[i].key && out[k + 1]?.key !== out[i].key);
    if (j > 0) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
