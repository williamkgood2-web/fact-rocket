/** Saved data: players, settings and progress, kept in this browser's localStorage. */
import { bumpStreak, currentStreak, factStatus, knowsFast, recordAnswer, speedFor, weakFacts, type AnswerResult, type FactStat, type Streak, type TestOutcome } from './engine';
import {
  advanceQuests,
  allQuestsDone,
  chestCoins,
  coinsFor,
  levelPower,
  newDaily,
  sumCoins,
  welcomeGift,
  type Activity,
  type Daily,
  type Quest,
  type RewardLine,
} from './rewards';
import { DEFAULT_TRACK, TRACKS, getTrack, isAddSheet, type Fact, type Level, type Track } from './skills';
import { DEFAULT_THEME, type ThemeId } from './theme';

export interface Settings {
  questionCount: number;
  timeSeconds: number;
  maxMisses: number;
  /** Fact map speed, in seconds: right in under this is purple; green, yellow and orange each get 2 seconds more (SPEED_STEP_MS). */
  slowSeconds: number;
  sound: boolean;
  /** Read problems aloud in the untimed modes. */
  readAloud: boolean;
  /** The look: colors, words and pictures. */
  theme: ThemeId;
  /** The timed test is open on every level, without charging the shield first. */
  battleAlways: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  questionCount: 30,
  timeSeconds: 120,
  maxMisses: 2,
  slowSeconds: 4,
  sound: true,
  readAloud: false,
  theme: DEFAULT_THEME,
  battleAlways: false,
};

export interface TestRecord {
  at: string;
  levelId: string;
  mode: 'test' | 'practice' | 'placement' | 'sprint' | 'review' | 'rush';
  total: number;
  correct: number;
  seconds: number;
  passed: boolean;
}

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  settings: Settings;
  /** The skill set she is working in now. */
  trackId: string;
  /** Skill sets a grown-up has turned on for her. */
  tracks: string[];
  /** Highest unlocked level index, per track. */
  unlocked: Record<string, number>;
  selectedLevelId: string | null;
  stars: Record<string, number>;
  /** Levels she placed past in the warm-up without earning stars there. */
  skipped: Record<string, boolean>;
  bestSeconds: Record<string, number>;
  /** Most right answers in a 60-second Beat my score sprint, per level. */
  sprintBest: Record<string, number>;
  /** Sticker id → when she earned it. */
  stickers: Record<string, string>;
  facts: Record<string, FactStat>;
  history: TestRecord[];
  streak: Streak;
  /** Gems she can spend in the shop. */
  coins: number;
  /** Every gem she has ever earned. */
  earned: number;
  /** A welcome gift waiting to be announced: players from before gems existed get one, once. */
  welcome?: number;
  /** Something new on the map waiting to be announced, once: 'add-sheets' is the school's addition family sheets. */
  news?: 'add-sheets';
  /** Shop items she owns: item id → when she got it. */
  owned: Record<string, string>;
  /** What her hunter (or rocket) has on: slot → the item's value ("hair" → "galaxy"). See shop.ts. */
  wearing: Record<string, string>;
  /** Today's quests and gift. */
  daily: Daily | null;
  /** Most foes zapped in one Rush, per level. */
  rushBest: Record<string, number>;
  /** Lifetime tallies for photocards and the book of foes: zaps, combo (longest), golden, gifts, bought, waves, and "z:<foe>" per kind of foe. */
  counts: Record<string, number>;
  /** Levels whose battle (timed test) she has opened by charging the shield: level id → when. */
  battles: Record<string, string>;
}

export interface AppData {
  version: 4;
  profiles: Profile[];
  activeId: string | null;
}

export const AVATARS = ['🦊', '🐼', '🐯', '🦄', '🐸', '🐙', '🐶', '🐱', '🦁', '🐰', '🐨', '🦖'];

const KEY = 'fact-rocket:v1';
const HISTORY_LIMIT = 500;

const uid = () => Math.random().toString(36).slice(2, 10);

export function newProfile(name: string, avatar: string, startIndex = 0, theme: ThemeId = DEFAULT_THEME): Profile {
  const trackId = DEFAULT_TRACK;
  return normalizeProfile({ id: uid(), name, avatar, trackId, unlocked: { [trackId]: startIndex }, settings: { ...DEFAULT_SETTINGS, theme } });
}

/** Fills in anything missing so older saves keep working as the app grows. */
export function normalizeProfile(p: Partial<Profile>): Profile {
  const trackId = p.trackId && TRACKS.some((t) => t.id === p.trackId) ? p.trackId : DEFAULT_TRACK;
  const tracks = (p.tracks ?? []).filter((id) => TRACKS.some((t) => t.id === id));
  if (!tracks.includes(trackId)) tracks.unshift(trackId);
  const settings = { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) };
  // There is one look now: everyone is a demon hunter. (The rocket look's code is still there, unused.)
  settings.theme = DEFAULT_THEME;
  return {
    id: p.id ?? uid(),
    name: p.name ?? 'Player',
    avatar: p.avatar ?? AVATARS[0],
    settings,
    trackId,
    tracks,
    unlocked: p.unlocked ?? { [trackId]: 0 },
    selectedLevelId: p.selectedLevelId ?? null,
    stars: p.stars ?? {},
    skipped: p.skipped ?? {},
    bestSeconds: p.bestSeconds ?? {},
    sprintBest: p.sprintBest ?? {},
    stickers: p.stickers ?? {},
    facts: p.facts ?? {},
    history: p.history ?? [],
    streak: p.streak ?? { count: 0, lastDay: null },
    coins: Math.max(0, Math.round(p.coins ?? 0)),
    earned: Math.max(0, Math.round(p.earned ?? p.coins ?? 0)),
    welcome: p.welcome || undefined,
    news: p.news === 'add-sheets' ? p.news : undefined,
    owned: p.owned ?? {},
    wearing: p.wearing ?? {},
    daily: p.daily ?? null,
    rushBest: p.rushBest ?? {},
    counts: p.counts ?? {},
    battles: p.battles ?? {},
  };
}

/** Within 20 as it was in version 1 saves, which keep her spot as an index into this list. */
const WITHIN_20_V1 = [
  ...['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'].map((n) => `add-${n}`),
  ...['01', '02', '03', '04', '05', '06', '07', '08', '09'].map((n) => `sub-${n}`),
  'mix-01',
];

/** Within 20 as it was in version 2 and 3 saves: the subtraction family sheets, before the addition ones. */
const WITHIN_20_V3 = [
  ...['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'].map((n) => `add-${n}`),
  ...['01', '02', '03', '04', '05', '06', '07'].map((n) => `sub-${n}`),
  ...[9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map((n) => `f-${String(n).padStart(2, '0')}`),
  'sub-09',
  'mix-01',
];

/**
 * Version 2: the school's subtraction family sheets joined Within 20 in place of Subtract within 20,
 * and every player gets the school-sheet settings (20 problems in 2:00, purple under 4 seconds).
 */
function upgradeToV2(p: Partial<Profile>): Partial<Profile> {
  const renamed = (id: string) => (id === 'sub-08' ? 'f-09' : id);
  const newIndex = (oldIndex: number) => {
    const id = WITHIN_20_V1[Math.max(0, Math.min(oldIndex, WITHIN_20_V1.length - 1))];
    const i = WITHIN_20_V3.indexOf(renamed(id));
    return i >= 0 ? i : oldIndex;
  };
  const old = p.unlocked?.['within-20'];
  return {
    ...p,
    unlocked: old == null ? p.unlocked : { ...p.unlocked, 'within-20': newIndex(old) },
    selectedLevelId: p.selectedLevelId ? renamed(p.selectedLevelId) : p.selectedLevelId,
    settings: { ...p.settings, slowSeconds: 4, questionCount: 20, timeSeconds: 120 } as Settings,
  };
}

/**
 * Version 3: the game layer (gems, shop, quests). Players who were already playing get a welcome
 * gift for the stars, photocards and fast facts they earned before gems existed, and the facts they
 * already know fast are marked, so only facts mastered from now on are celebrated as new.
 */
function upgradeToV3(p: Partial<Profile>): Partial<Profile> {
  const speedMs = (p.settings?.slowSeconds ?? DEFAULT_SETTINGS.slowSeconds) * 1000;
  const facts: Record<string, FactStat> = {};
  let fast = 0;
  for (const [key, stat] of Object.entries(p.facts ?? {})) {
    const known = knowsFast(factStatus(stat, speedMs));
    if (known) fast++;
    facts[key] = known ? { ...stat, m: 1 } : stat;
  }
  const stars = Object.values(p.stars ?? {}).reduce((a, b) => a + b, 0);
  const gift = p.history?.length ? welcomeGift(stars, Object.keys(p.stickers ?? {}).length, fast) : 0;
  return { ...p, facts, coins: gift, earned: gift, welcome: gift || undefined };
}

/**
 * Version 4: the school's addition family sheets joined Within 20, in among the addition levels.
 * Her spot is saved as a place in the list, so it moves along with the level she was on. Sheets that
 * land behind her are open straight away, and a player who was already playing is told about them once.
 */
function upgradeToV4(p: Partial<Profile>): Partial<Profile> {
  const levels = getTrack('within-20').levels;
  const old = p.unlocked?.['within-20'];
  if (old == null) return p;
  const id = WITHIN_20_V3[Math.max(0, Math.min(Math.round(old), WITHIN_20_V3.length - 1))];
  const now = levels.findIndex((l) => l.id === id);
  const index = now >= 0 ? now : old;
  const behind = levels.slice(0, index).some((l) => isAddSheet(l.id));
  return { ...p, unlocked: { ...p.unlocked, 'within-20': index }, news: behind && p.history?.length ? 'add-sheets' : undefined };
}

const DATA_VERSION = 4;

export function parseData(text: string): AppData {
  const raw = JSON.parse(text) as { version?: number; profiles?: Partial<Profile>[]; activeId?: string | null };
  if (!raw || !Array.isArray(raw.profiles)) throw new Error('Not a Fact Hunter backup');
  const from = raw.version ?? 1;
  const upgrade = (p: Partial<Profile>) => {
    if (from < 2) p = upgradeToV2(p);
    if (from < 3) p = upgradeToV3(p);
    if (from < 4) p = upgradeToV4(p);
    return p;
  };
  const profiles = raw.profiles.map((p) => normalizeProfile(upgrade(p)));
  const activeId = profiles.some((p) => p.id === raw.activeId) ? raw.activeId! : (profiles[0]?.id ?? null);
  return { version: DATA_VERSION, profiles, activeId };
}

export function loadData(): AppData {
  try {
    const text = localStorage.getItem(KEY);
    if (text) {
      const d = parseData(text);
      // Save an upgraded copy right away, so the upgrade happens once and not on every launch.
      if ((JSON.parse(text).version ?? 1) < DATA_VERSION) saveData(d);
      return d;
    }
  } catch {
    /* fall through to a fresh start */
  }
  return { version: DATA_VERSION, profiles: [], activeId: null };
}

export function saveData(d: AppData): void {
  localStorage.setItem(KEY, JSON.stringify(d));
}

// ---------- progress helpers ----------

export function trackOf(p: Profile): Track {
  return getTrack(p.trackId);
}

export function unlockedIndex(p: Profile): number {
  const t = trackOf(p);
  return Math.max(0, Math.min(p.unlocked[t.id] ?? 0, t.levels.length - 1));
}

/** The level shown on the home screen: the one she picked, or her newest unlocked level. */
export function activeLevel(p: Profile): { level: Level; index: number } {
  const t = trackOf(p);
  const picked = p.selectedLevelId ? t.levels.findIndex((l) => l.id === p.selectedLevelId) : -1;
  const index = picked >= 0 && picked <= unlockedIndex(p) ? picked : unlockedIndex(p);
  return { level: t.levels[index], index };
}

export function levelById(p: Profile, id: string): { level: Level; index: number } {
  const t = trackOf(p);
  const index = Math.max(0, t.levels.findIndex((l) => l.id === id));
  return { level: t.levels[index], index };
}

function addHistory(p: Profile, r: TestRecord) {
  p.history.push(r);
  if (p.history.length > HISTORY_LIMIT) p.history.splice(0, p.history.length - HISTORY_LIMIT);
}

/**
 * Saves her answers into the fact stats. Returns how many facts she knew fast for the very first
 * time (a time only counts when the answer was right, so a wrong answer never changes her speed).
 */
function recordFacts(p: Profile, results: AnswerResult[]): number {
  const speedMs = p.settings.slowSeconds * 1000;
  let mastered = 0;
  for (const r of results) {
    const stat = recordAnswer(p.facts[r.fact.key], r.correct, r.correct ? r.ms : null);
    if (!stat.m && knowsFast(factStatus(stat, speedFor(r.fact, speedMs)))) {
      stat.m = 1;
      mastered++;
    }
    p.facts[r.fact.key] = stat;
  }
  return mastered;
}

export function applyTestResult(
  p: Profile,
  level: Level,
  index: number,
  results: AnswerResult[],
  outcome: TestOutcome,
  seconds: number,
  today: string,
): { unlockedNext: Level | null; newBest: boolean; mastered: number; firstPass: boolean; newStars: number } {
  const mastered = recordFacts(p, results);
  const hadStars = p.stars[level.id] ?? 0;
  addHistory(p, {
    at: new Date().toISOString(),
    levelId: level.id,
    mode: 'test',
    total: outcome.total,
    correct: outcome.correct,
    seconds,
    passed: outcome.passed,
  });
  p.stars[level.id] = Math.max(hadStars, outcome.stars);
  p.streak = bumpStreak(p.streak, today);

  let newBest = false;
  if (outcome.passed) {
    const best = p.bestSeconds[level.id];
    if (best == null || seconds < best) {
      newBest = best != null;
      p.bestSeconds[level.id] = seconds;
    }
  }

  let unlockedNext: Level | null = null;
  const t = trackOf(p);
  if (outcome.passed && index === unlockedIndex(p) && index < t.levels.length - 1) {
    p.unlocked[t.id] = index + 1;
    unlockedNext = t.levels[index + 1];
    p.selectedLevelId = unlockedNext.id;
  }
  // Two stars is a pass, so fewer than two until now means this is the first time she passed it.
  return { unlockedNext, newBest, mastered, firstPass: outcome.passed && hadStars < 2, newStars: Math.max(0, outcome.stars - hadStars) };
}

/** Saves a practice or fix-it round. Returns how many facts she mastered for the first time. */
export function applyPractice(p: Profile, level: Level, firstTries: AnswerResult[], today: string, mode: 'practice' | 'review' = 'practice'): number {
  const mastered = recordFacts(p, firstTries);
  addHistory(p, {
    at: new Date().toISOString(),
    levelId: level.id,
    mode,
    total: firstTries.length,
    correct: firstTries.filter((r) => r.correct).length,
    seconds: 0,
    passed: true,
  });
  p.streak = bumpStreak(p.streak, today);
  return mastered;
}

/**
 * Result of the "Find my level" warm-up. Opens every level up to the placed one (never locks
 * anything she already had), marks the ones she skipped past, and records her answers.
 */
export function applyPlacement(p: Profile, placedIndex: number, answers: AnswerResult[], today: string): number {
  const t = trackOf(p);
  const index = Math.max(0, Math.min(placedIndex, t.levels.length - 1));
  const mastered = recordFacts(p, answers);
  for (const l of t.levels.slice(0, index)) if (!p.stars[l.id]) p.skipped[l.id] = true;
  p.unlocked[t.id] = Math.max(unlockedIndex(p), index);
  p.selectedLevelId = t.levels[index].id;
  addHistory(p, {
    at: new Date().toISOString(),
    levelId: t.levels[index].id,
    mode: 'placement',
    total: answers.length,
    correct: answers.filter((r) => r.correct).length,
    seconds: 0,
    passed: true,
  });
  p.streak = bumpStreak(p.streak, today);
  return mastered;
}

export const SPRINT_SECONDS = 60;

/** Saves a Beat my score sprint. Returns her score and the best it had to beat. */
export function applySprint(
  p: Profile,
  level: Level,
  results: AnswerResult[],
  today: string,
): { score: number; prevBest: number | null; newBest: boolean; mastered: number } {
  const mastered = recordFacts(p, results);
  const score = results.filter((r) => r.correct).length;
  const prevBest = p.sprintBest[level.id] ?? null;
  const newBest = score > 0 && (prevBest == null || score > prevBest);
  if (newBest) p.sprintBest[level.id] = score;
  addHistory(p, {
    at: new Date().toISOString(),
    levelId: level.id,
    mode: 'sprint',
    total: results.length,
    correct: score,
    seconds: SPRINT_SECONDS,
    passed: newBest && prevBest != null,
  });
  p.streak = bumpStreak(p.streak, today);
  return { score, prevBest, newBest, mastered };
}

/**
 * Saves a Rush. Her score is the foes she zapped before running out of hearts; results holds her
 * first answer to each fact (a foe she zaps on the second try still counts for the score, not the stats).
 */
export function applyRush(
  p: Profile,
  level: Level,
  results: AnswerResult[],
  score: number,
  seconds: number,
  today: string,
): { score: number; prevBest: number | null; newBest: boolean; mastered: number } {
  // A foe that got to her before she answered is not a wrong answer. Every rush ends with three
  // of those, and they must not count against facts she knows (or drain the shield).
  const mastered = recordFacts(p, results.filter((r) => r.given !== null));
  const prevBest = p.rushBest[level.id] ?? null;
  const newBest = score > 0 && (prevBest == null || score > prevBest);
  if (newBest) p.rushBest[level.id] = score;
  addHistory(p, {
    at: new Date().toISOString(),
    levelId: level.id,
    mode: 'rush',
    total: results.length,
    correct: results.filter((r) => r.correct).length,
    seconds,
    passed: newBest && prevBest != null,
  });
  p.streak = bumpStreak(p.streak, today);
  return { score, prevBest, newBest, mastered };
}

/** Every fact in the levels she has open, across her skill sets (deduplicated), for the fix-it review. */
export function openFacts(p: Profile): Fact[] {
  const seen = new Set<string>();
  const out: Fact[] = [];
  for (const l of p.tracks.flatMap((id) => openLevels(p, id)))
    for (const f of l.facts) if (!seen.has(f.key)) (seen.add(f.key), out.push(f));
  return out;
}

/** Highest unlocked level index in a given skill set. */
export function unlockedIn(p: Profile, trackId: string): number {
  const t = getTrack(trackId);
  return Math.max(0, Math.min(p.unlocked[t.id] ?? 0, t.levels.length - 1));
}

/** The levels she can play in a skill set. */
export function openLevels(p: Profile, trackId: string): Level[] {
  return getTrack(trackId).levels.slice(0, unlockedIn(p, trackId) + 1);
}

/** Switch her to another skill set (turning it on if needed) and pick a level there. */
export function switchTrack(p: Profile, trackId: string, levelId?: string): void {
  const t = getTrack(trackId);
  if (!p.tracks.includes(t.id)) p.tracks.push(t.id);
  p.trackId = t.id;
  p.selectedLevelId = levelId ?? t.levels[unlockedIn(p, t.id)].id;
}

// ---------- the game layer: gems, quests, the daily gift ----------

const speedMs = (p: Profile) => p.settings.slowSeconds * 1000;

/** How much of her current level she knows fast (the shield on the home screen). */
export function activePower(p: Profile): { have: number; need: number } {
  return levelPower(activeLevel(p).level.facts, p.facts, speedMs(p));
}

/**
 * Is this level's battle (the timed test) open to her? She earns it by charging the shield.
 * Once open it stays open, win or lose, and so does any level she has already been tested on.
 */
export function battleOpen(p: Profile, level: Level): boolean {
  if (p.settings.battleAlways || p.battles[level.id]) return true;
  if ((p.stars[level.id] ?? 0) > 0 || p.history.some((r) => r.mode === 'test' && r.levelId === level.id)) return true;
  const power = levelPower(level.facts, p.facts, speedMs(p));
  return power.have >= power.need;
}

/** Remembers that a level's battle is open. True the first time, when she has just earned it by charging the shield. */
export function openBattle(p: Profile, level: Level, now = new Date()): boolean {
  if (p.battles[level.id]) return false;
  const tested = (p.stars[level.id] ?? 0) > 0 || p.history.some((r) => r.mode === 'test' && r.levelId === level.id);
  const power = levelPower(level.facts, p.facts, speedMs(p));
  const charged = power.have >= power.need;
  // Open only because a grown-up said "always open": nothing to remember, so it locks again if they change their mind.
  if (!tested && !charged) return false;
  p.battles[level.id] = now.toISOString();
  return charged && !tested && !p.settings.battleAlways;
}

/** Today's quests, made fresh the first time she plays each day. */
export function ensureDaily(p: Profile, today: string): Daily {
  if (!p.daily || p.daily.day !== today) {
    const power = activePower(p);
    p.daily = newDaily(today, p.id, {
      fix: weakFacts(openFacts(p), p.facts, speedMs(p)).length > 0,
      master: power.need - power.have >= 3,
      battle: battleOpen(p, activeLevel(p).level),
    });
  }
  return p.daily;
}

export interface Reward {
  /** Gems earned this round, finished quests included. */
  coins: number;
  lines: RewardLine[];
  /** Facts she knew fast for the first time. */
  mastered: number;
  /** Quests this round finished. */
  quests: Quest[];
  /** This round finished the last quest: today's gift is ready to open. */
  giftReady: boolean;
}

/** Pays out a finished round: gems for what she did, quest progress, and the lifetime tallies. */
export function grant(p: Profile, a: Activity, today: string): Reward {
  const daily = ensureDaily(p, today);
  const wasDone = allQuestsDone(daily);
  const lines = coinsFor(a);
  const quests = advanceQuests(daily, a);
  for (const q of quests) lines.push({ kind: 'quest', coins: q.reward });
  const coins = sumCoins(lines);
  p.coins += coins;
  p.earned += coins;
  const c = p.counts;
  c.zaps = (c.zaps ?? 0) + a.right;
  c.combo = Math.max(c.combo ?? 0, a.bestCombo);
  c.golden = (c.golden ?? 0) + (a.golden ?? 0);
  if (a.mode === 'rush') c.waves = Math.max(c.waves ?? 0, a.waves ?? 0);
  for (const [kind, n] of Object.entries(a.foes ?? {})) c[`z:${kind}`] = (c[`z:${kind}`] ?? 0) + n;
  return { coins, lines, mastered: a.mastered, quests, giftReady: !wasDone && allQuestsDone(daily) && !daily.opened };
}

/** Gems waiting in today's gift, or 0 if the quests aren't done or she already opened it. */
export function giftWaiting(p: Profile, today: string): number {
  const d = p.daily;
  if (!d || d.day !== today || d.opened || !allQuestsDone(d)) return 0;
  return chestCoins(currentStreak(p.streak, today));
}

/** Opens today's gift. Returns the gems inside (0 if there was nothing to open). */
export function openGift(p: Profile, today: string): number {
  const coins = giftWaiting(p, today);
  if (!coins || !p.daily) return 0;
  p.daily.opened = true;
  p.coins += coins;
  p.earned += coins;
  p.counts.gifts = (p.counts.gifts ?? 0) + 1;
  return coins;
}

/** Wipes everything she has earned (stars, cards, gems, items, stats) but keeps her settings and skill sets. */
export function clearProgress(p: Profile): void {
  Object.assign(p, {
    stars: {},
    bestSeconds: {},
    sprintBest: {},
    rushBest: {},
    stickers: {},
    skipped: {},
    facts: {},
    history: [],
    streak: { count: 0, lastDay: null },
    coins: 0,
    earned: 0,
    welcome: undefined,
    news: undefined,
    owned: {},
    wearing: {},
    daily: null,
    counts: {},
    battles: {},
  });
}
