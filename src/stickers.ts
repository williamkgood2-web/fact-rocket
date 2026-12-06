/**
 * The sticker book. Each sticker has a rule checked against her saved progress, so stickers
 * can never get out of step with what she has actually done. Add new ones to the end.
 */
import { factStatus, knowsFast } from './engine';
import type { Profile } from './store';
import { theme } from './theme';

export interface Sticker {
  id: string;
  emoji: string;
  name: string;
  /** How to earn it, shown on the empty spot in the book. */
  how: string;
  earned(p: Profile): boolean;
  /** Photocard version for the Demon Hunter look: [emoji, name]. */
  hunter?: [string, string];
}

const passed = (p: Profile, levelId: string) => (p.stars[levelId] ?? 0) >= 2;
const count = (p: Profile, mode: string) => p.history.filter((r) => r.mode === mode).length;
const fastFacts = (p: Profile) =>
  Object.values(p.facts).filter((s) => knowsFast(factStatus(s, p.settings.slowSeconds * 1000))).length;
const bestSprint = (p: Profile) => Math.max(0, ...Object.values(p.sprintBest));
const bestRush = (p: Profile) => Math.max(0, ...Object.values(p.rushBest));
/** A lifetime tally kept by grant() in store.ts: right answers, longest combo, gifts opened… */
const tally = (p: Profile, key: string) => p.counts[key] ?? 0;

export const STICKERS: Sticker[] = [
  { id: 'blast-off', emoji: '🚀', name: 'Blast off', how: 'Finish anything at all', earned: (p) => p.history.length > 0, hunter: ['🎤', 'Debut'] },
  { id: 'first-star', emoji: '⭐', name: 'First star', how: 'Earn a star on a timed test', earned: (p) => Object.values(p.stars).some((n) => n > 0), hunter: ['🌟', 'Rising star'] },
  { id: 'test-champ', emoji: '🏆', name: 'Test champ', how: 'Pass a timed test', earned: (p) => p.history.some((r) => r.mode === 'test' && r.passed), hunter: ['⚔️', 'First win'] },
  { id: 'perfect', emoji: '💯', name: 'Perfect', how: 'Get every problem right on a timed test', earned: (p) => Object.values(p.stars).some((n) => n >= 3), hunter: ['💎', 'Flawless'] },
  { id: 'practice-5', emoji: '💡', name: 'Bright idea', how: 'Do 5 practice rounds', earned: (p) => count(p, 'practice') >= 5, hunter: ['🎶', 'Warm-up'] },
  { id: 'practice-20', emoji: '🧩', name: 'Puzzle pro', how: 'Do 20 practice rounds', earned: (p) => count(p, 'practice') >= 20, hunter: ['💃', 'Practice pro'] },
  { id: 'fixer', emoji: '🛠️', name: 'Fixer', how: 'Finish a fix-it review', earned: (p) => count(p, 'review') >= 1, hunter: ['🛡️', 'Shield fixer'] },
  { id: 'sprint-10', emoji: '⚡', name: 'Zippy', how: 'Get 10 right in Beat my score', earned: (p) => bestSprint(p) >= 10, hunter: ['👟', 'Quick feet'] },
  { id: 'sprint-20', emoji: '🌪️', name: 'Whirlwind', how: 'Get 20 right in Beat my score', earned: (p) => bestSprint(p) >= 20, hunter: ['🌀', 'Spin move'] },
  { id: 'sprint-30', emoji: '☄️', name: 'Comet', how: 'Get 30 right in Beat my score', earned: (p) => bestSprint(p) >= 30, hunter: ['🌠', 'Shooting star'] },
  { id: 'record', emoji: '📈', name: 'New record', how: 'Beat your own best score', earned: (p) => p.history.some((r) => (r.mode === 'sprint' || r.mode === 'rush') && r.passed), hunter: ['🔁', 'Encore'] },
  { id: 'streak-3', emoji: '🔥', name: 'On fire', how: 'Play 3 days in a row', earned: (p) => p.streak.count >= 3 },
  { id: 'streak-7', emoji: '🌋', name: 'Volcano', how: 'Play 7 days in a row', earned: (p) => p.streak.count >= 7, hunter: ['💜', 'Superfan'] },
  { id: 'streak-14', emoji: '🌈', name: 'Rainbow', how: 'Play 14 days in a row', earned: (p) => p.streak.count >= 14, hunter: ['✨', 'Superstar'] },
  { id: 'doubles', emoji: '👯', name: 'Double trouble', how: 'Pass the Doubles level', earned: (p) => passed(p, 'add-03'), hunter: ['👯', 'Duet'] },
  { id: 'make-10', emoji: '🔟', name: 'Ten buddies', how: 'Pass the Make 10 level', earned: (p) => passed(p, 'add-04'), hunter: ['🔟', 'Perfect ten'] },
  { id: 'add-master', emoji: '➕', name: 'Adding ace', how: 'Pass the Addition mix level', earned: (p) => passed(p, 'add-10') },
  { id: 'sub-master', emoji: '➖', name: 'Take-away ace', how: 'Pass the Subtraction mix level', earned: (p) => passed(p, 'sub-09') },
  { id: 'crown', emoji: '👑', name: 'Math royalty', how: 'Pass the last level', earned: (p) => passed(p, 'mix-01'), hunter: ['👑', 'Headliner'] },
  { id: 'facts-25', emoji: '🧠', name: 'Brainy', how: 'Know 25 facts fast', earned: (p) => fastFacts(p) >= 25, hunter: ['🗡️', 'Sharp mind'] },
  { id: 'facts-75', emoji: '🦉', name: 'Wise owl', how: 'Know 75 facts fast', earned: (p) => fastFacts(p) >= 75, hunter: ['🐦', 'Wise magpie'] },
  { id: 'facts-150', emoji: '🐉', name: 'Fact dragon', how: 'Know 150 facts fast', earned: (p) => fastFacts(p) >= 150, hunter: ['🐯', 'Tiger spirit'] },
  { id: 'place-value', emoji: '🧱', name: 'Block builder', how: 'Pass Add and subtract tens', earned: (p) => passed(p, 'pv-04') },
  { id: 'regroup', emoji: '🔄', name: 'Ten trader', how: 'Pass Break a ten', earned: (p) => passed(p, 'to100-06') },
  { id: 'to-100', emoji: '🎯', name: 'Century', how: 'Pass Adding to 100 mix', earned: (p) => passed(p, 'to100-07') },
  { id: 'times-5', emoji: '✋', name: 'High five', how: 'Pass the ×5 level', earned: (p) => passed(p, 'x-04') },
  { id: 'times-9', emoji: '🧮', name: 'Nifty nines', how: 'Pass the ×9 level', earned: (p) => passed(p, 'x-11') },
  { id: 'times-all', emoji: '🏅', name: 'Times champion', how: 'Pass Times tables mix', earned: (p) => passed(p, 'x-12') },
  { id: 'missing', emoji: '🔍', name: 'Number detective', how: 'Pass Missing number mix', earned: (p) => passed(p, 'm-06') },
  { id: 'words', emoji: '📖', name: 'Story solver', how: 'Pass Word problem mix', earned: (p) => passed(p, 'w-06') },
  { id: 'divide', emoji: '🍕', name: 'Fair sharer', how: 'Pass Division mix', earned: (p) => passed(p, 'd-11') },
  // The game layer: combos, Rush, golden foes, daily gifts and the shop.
  { id: 'combo-10', emoji: '🎆', name: 'Combo star', how: 'Get a combo of 10', earned: (p) => tally(p, 'combo') >= 10, hunter: ['🎇', 'Fever time'] },
  { id: 'combo-20', emoji: '💥', name: 'Super combo', how: 'Get a combo of 20', earned: (p) => tally(p, 'combo') >= 20, hunter: ['🎉', 'Show stopper'] },
  { id: 'rush-15', emoji: '👾', name: 'Blob buster', how: 'Zap 15 in one rush', earned: (p) => bestRush(p) >= 15, hunter: ['🌙', 'Night hunter'] },
  { id: 'rush-30', emoji: '🛸', name: 'Space ace', how: 'Zap 30 in one rush', earned: (p) => bestRush(p) >= 30, hunter: ['🦋', 'Untouchable'] },
  { id: 'golden', emoji: '🥇', name: 'Gold rush', how: 'Zap a golden one', earned: (p) => tally(p, 'golden') >= 1, hunter: ['🌕', 'Golden moon'] },
  { id: 'gifts-3', emoji: '🎁', name: 'Gift getter', how: 'Open 3 daily gifts', earned: (p) => tally(p, 'gifts') >= 3, hunter: ['🎀', 'Fan gift'] },
  { id: 'gifts-10', emoji: '🎊', name: 'Party time', how: 'Open 10 daily gifts', earned: (p) => tally(p, 'gifts') >= 10, hunter: ['💝', 'Fan favorite'] },
  { id: 'shop-1', emoji: '🛍️', name: 'Something new', how: 'Get something in the shop', earned: (p) => tally(p, 'bought') >= 1, hunter: ['👗', 'New look'] },
  { id: 'shop-10', emoji: '🎨', name: 'Designer', how: 'Get 10 things in the shop', earned: (p) => tally(p, 'bought') >= 10, hunter: ['👠', 'Fashion star'] },
  { id: 'zaps-500', emoji: '🎖️', name: 'Fact fan', how: 'Get 500 answers right', earned: (p) => tally(p, 'zaps') >= 500, hunter: ['🏹', 'Sure shot'] },
  { id: 'zaps-2000', emoji: '🌌', name: 'Galaxy brain', how: 'Get 2,000 answers right', earned: (p) => tally(p, 'zaps') >= 2000, hunter: ['🐲', 'Legend'] },
];

/** Gives her any stickers she has newly earned and returns them (to celebrate on screen). */
export function awardStickers(p: Profile, now = new Date()): Sticker[] {
  const fresh = STICKERS.filter((s) => !p.stickers[s.id] && s.earned(p));
  for (const s of fresh) p.stickers[s.id] = now.toISOString();
  return fresh;
}

export const stickerById = (id: string) => STICKERS.find((s) => s.id === id);

/** How a sticker looks in the current look (a photocard in the Demon Hunter look). */
export function stickerLook(s: Sticker): { emoji: string; name: string } {
  return theme() === 'hunter' && s.hunter ? { emoji: s.hunter[0], name: s.hunter[1] } : s;
}
