/** Saved data: players, settings and progress, kept in this browser's localStorage. */
import { bumpStreak, recordAnswer, type AnswerResult, type FactStat, type Streak, type TestOutcome } from './engine';
import { DEFAULT_TRACK, TRACKS, getTrack, type Fact, type Level, type Track } from './skills';
import { DEFAULT_THEME, isTheme, type ThemeId } from './theme';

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
}

export const DEFAULT_SETTINGS: Settings = {
  questionCount: 30,
  timeSeconds: 120,
  maxMisses: 2,
  slowSeconds: 4,
  sound: true,
  readAloud: false,
  theme: DEFAULT_THEME,
};

export interface TestRecord {
  at: string;
  levelId: string;
  mode: 'test' | 'practice' | 'placement' | 'sprint' | 'review';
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
}

export interface AppData {
  version: 2;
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
  if (!isTheme(settings.theme)) settings.theme = DEFAULT_THEME;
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
  };
}

/** Within 20 as it was in version 1 saves, which keep her spot as an index into this list. */
const WITHIN_20_V1 = [
  ...['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'].map((n) => `add-${n}`),
  ...['01', '02', '03', '04', '05', '06', '07', '08', '09'].map((n) => `sub-${n}`),
  'mix-01',
];

/**
 * Version 2: the school's subtraction family sheets joined Within 20 in place of Subtract within 20,
 * and every player gets the school-sheet settings (20 problems in 2:00, purple under 4 seconds).
 */
function upgradeToV2(p: Partial<Profile>): Partial<Profile> {
  const levels = getTrack('within-20').levels;
  const renamed = (id: string) => (id === 'sub-08' ? 'f-09' : id);
  const newIndex = (oldIndex: number) => {
    const id = WITHIN_20_V1[Math.max(0, Math.min(oldIndex, WITHIN_20_V1.length - 1))];
    const i = levels.findIndex((l) => l.id === renamed(id));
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

const DATA_VERSION = 2;

export function parseData(text: string): AppData {
  const raw = JSON.parse(text) as { version?: number; profiles?: Partial<Profile>[]; activeId?: string | null };
  if (!raw || !Array.isArray(raw.profiles)) throw new Error('Not a Fact Rocket backup');
  const old = (raw.version ?? 1) < DATA_VERSION;
  const profiles = raw.profiles.map((p) => normalizeProfile(old ? upgradeToV2(p) : p));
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

export function applyTestResult(
  p: Profile,
  level: Level,
  index: number,
  results: AnswerResult[],
  outcome: TestOutcome,
  seconds: number,
  today: string,
): { unlockedNext: Level | null; newBest: boolean } {
  for (const r of results) p.facts[r.fact.key] = recordAnswer(p.facts[r.fact.key], r.correct, r.ms);
  addHistory(p, {
    at: new Date().toISOString(),
    levelId: level.id,
    mode: 'test',
    total: outcome.total,
    correct: outcome.correct,
    seconds,
    passed: outcome.passed,
  });
  p.stars[level.id] = Math.max(p.stars[level.id] ?? 0, outcome.stars);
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
  return { unlockedNext, newBest };
}

export function applyPractice(p: Profile, level: Level, firstTries: AnswerResult[], today: string, mode: 'practice' | 'review' = 'practice'): void {
  for (const r of firstTries) p.facts[r.fact.key] = recordAnswer(p.facts[r.fact.key], r.correct, r.correct ? r.ms : null);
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
}

/**
 * Result of the "Find my level" warm-up. Opens every level up to the placed one (never locks
 * anything she already had), marks the ones she skipped past, and records her answers.
 */
export function applyPlacement(p: Profile, placedIndex: number, answers: AnswerResult[], today: string): void {
  const t = trackOf(p);
  const index = Math.max(0, Math.min(placedIndex, t.levels.length - 1));
  for (const r of answers) p.facts[r.fact.key] = recordAnswer(p.facts[r.fact.key], r.correct, r.correct ? r.ms : null);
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
}

export const SPRINT_SECONDS = 60;

/** Saves a Beat my score sprint. Returns her score and the best it had to beat. */
export function applySprint(
  p: Profile,
  level: Level,
  results: AnswerResult[],
  today: string,
): { score: number; prevBest: number | null; newBest: boolean } {
  for (const r of results) p.facts[r.fact.key] = recordAnswer(p.facts[r.fact.key], r.correct, r.correct ? r.ms : null);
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
  return { score, prevBest, newBest };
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
