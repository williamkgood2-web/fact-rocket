/**
 * The sticker book. Each sticker has a rule checked against her saved progress, so stickers
 * can never get out of step with what she has actually done. Add new ones to the end.
 */
import { factStatus } from './engine';
import type { Profile } from './store';

export interface Sticker {
  id: string;
  emoji: string;
  name: string;
  /** How to earn it, shown on the empty spot in the book. */
  how: string;
  earned(p: Profile): boolean;
}

const passed = (p: Profile, levelId: string) => (p.stars[levelId] ?? 0) >= 2;
const count = (p: Profile, mode: string) => p.history.filter((r) => r.mode === mode).length;
const fastFacts = (p: Profile) =>
  Object.values(p.facts).filter((s) => factStatus(s, p.settings.slowSeconds * 1000) === 'fast').length;
const bestSprint = (p: Profile) => Math.max(0, ...Object.values(p.sprintBest));

export const STICKERS: Sticker[] = [
  { id: 'blast-off', emoji: '🚀', name: 'Blast off', how: 'Finish anything at all', earned: (p) => p.history.length > 0 },
  { id: 'first-star', emoji: '⭐', name: 'First star', how: 'Earn a star on a timed test', earned: (p) => Object.values(p.stars).some((n) => n > 0) },
  { id: 'test-champ', emoji: '🏆', name: 'Test champ', how: 'Pass a timed test', earned: (p) => p.history.some((r) => r.mode === 'test' && r.passed) },
  { id: 'perfect', emoji: '💯', name: 'Perfect', how: 'Get every problem right on a timed test', earned: (p) => Object.values(p.stars).some((n) => n >= 3) },
  { id: 'practice-5', emoji: '💡', name: 'Bright idea', how: 'Do 5 practice rounds', earned: (p) => count(p, 'practice') >= 5 },
  { id: 'practice-20', emoji: '🧩', name: 'Puzzle pro', how: 'Do 20 practice rounds', earned: (p) => count(p, 'practice') >= 20 },
  { id: 'fixer', emoji: '🛠️', name: 'Fixer', how: 'Finish a fix-it review', earned: (p) => count(p, 'review') >= 1 },
  { id: 'sprint-10', emoji: '⚡', name: 'Zippy', how: 'Get 10 right in Beat my score', earned: (p) => bestSprint(p) >= 10 },
  { id: 'sprint-20', emoji: '🌪️', name: 'Whirlwind', how: 'Get 20 right in Beat my score', earned: (p) => bestSprint(p) >= 20 },
  { id: 'sprint-30', emoji: '☄️', name: 'Comet', how: 'Get 30 right in Beat my score', earned: (p) => bestSprint(p) >= 30 },
  { id: 'record', emoji: '📈', name: 'New record', how: 'Beat your own best score', earned: (p) => p.history.some((r) => r.mode === 'sprint' && r.passed) },
  { id: 'streak-3', emoji: '🔥', name: 'On fire', how: 'Play 3 days in a row', earned: (p) => p.streak.count >= 3 },
  { id: 'streak-7', emoji: '🌋', name: 'Volcano', how: 'Play 7 days in a row', earned: (p) => p.streak.count >= 7 },
  { id: 'streak-14', emoji: '🌈', name: 'Rainbow', how: 'Play 14 days in a row', earned: (p) => p.streak.count >= 14 },
  { id: 'doubles', emoji: '👯', name: 'Double trouble', how: 'Pass the Doubles level', earned: (p) => passed(p, 'add-03') },
  { id: 'make-10', emoji: '🔟', name: 'Ten buddies', how: 'Pass the Make 10 level', earned: (p) => passed(p, 'add-04') },
  { id: 'add-master', emoji: '➕', name: 'Adding ace', how: 'Pass the Addition mix level', earned: (p) => passed(p, 'add-10') },
  { id: 'sub-master', emoji: '➖', name: 'Take-away ace', how: 'Pass the Subtraction mix level', earned: (p) => passed(p, 'sub-09') },
  { id: 'crown', emoji: '👑', name: 'Math royalty', how: 'Pass the last level', earned: (p) => passed(p, 'mix-01') },
  { id: 'facts-25', emoji: '🧠', name: 'Brainy', how: 'Know 25 facts fast', earned: (p) => fastFacts(p) >= 25 },
  { id: 'facts-75', emoji: '🦉', name: 'Wise owl', how: 'Know 75 facts fast', earned: (p) => fastFacts(p) >= 75 },
  { id: 'facts-150', emoji: '🐉', name: 'Fact dragon', how: 'Know 150 facts fast', earned: (p) => fastFacts(p) >= 150 },
  { id: 'place-value', emoji: '🧱', name: 'Block builder', how: 'Pass Add and subtract tens', earned: (p) => passed(p, 'pv-04') },
  { id: 'regroup', emoji: '🔄', name: 'Ten trader', how: 'Pass Break a ten', earned: (p) => passed(p, 'to100-06') },
  { id: 'to-100', emoji: '🎯', name: 'Century', how: 'Pass Adding to 100 mix', earned: (p) => passed(p, 'to100-07') },
  { id: 'times-5', emoji: '✋', name: 'High five', how: 'Pass the ×5 level', earned: (p) => passed(p, 'x-04') },
  { id: 'times-9', emoji: '🧮', name: 'Nifty nines', how: 'Pass the ×9 level', earned: (p) => passed(p, 'x-11') },
  { id: 'times-all', emoji: '🏅', name: 'Times champion', how: 'Pass Times tables mix', earned: (p) => passed(p, 'x-12') },
  { id: 'missing', emoji: '🔍', name: 'Number detective', how: 'Pass Missing number mix', earned: (p) => passed(p, 'm-06') },
  { id: 'words', emoji: '📖', name: 'Story solver', how: 'Pass Word problem mix', earned: (p) => passed(p, 'w-06') },
  { id: 'divide', emoji: '🍕', name: 'Fair sharer', how: 'Pass Division mix', earned: (p) => passed(p, 'd-11') },
];

/** Gives her any stickers she has newly earned and returns them (to celebrate on screen). */
export function awardStickers(p: Profile, now = new Date()): Sticker[] {
  const fresh = STICKERS.filter((s) => !p.stickers[s.id] && s.earned(p));
  for (const s of fresh) p.stickers[s.id] = now.toISOString();
  return fresh;
}

export const stickerById = (id: string) => STICKERS.find((s) => s.id === id);
