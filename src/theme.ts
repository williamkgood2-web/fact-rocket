/**
 * Looks a player can have, picked per player on the Grown-ups screen.
 * A look is a color set (the [data-theme] rules in the CSS) plus the words, icons, hero and foes
 * below. "rocket" is the app's original look; "hunter" is the Demon Hunter look.
 */
import { emblem, hunterFig, rocketFig, type Looks, type Pose } from './art';
import { BLOB_BOSSES, BLOBS, DEMON_BOSSES, DEMONS, levelCast, type Cast, type LevelCast, type Species } from './creatures';
import type { Quest, RewardLine } from './rewards';
import { TRACKS, isAddSheet } from './skills';
import { setSoundStyle } from './sound';

export type ThemeId = 'hunter' | 'rocket';

export const THEMES: { id: ThemeId; name: string; icon: string; blurb: string }[] = [
  { id: 'hunter', name: 'Demon Hunter', icon: '⚔️', blurb: 'Neon concert stage, demons to zap, a hunter to dress up' },
  { id: 'rocket', name: 'Rocket', icon: '🚀', blurb: 'Bright and sunny, space blobs to pop, a rocket to paint' },
];

export const DEFAULT_THEME: ThemeId = 'hunter';

export const isTheme = (x: unknown): x is ThemeId => THEMES.some((t) => t.id === x);

/** Places a big picture shows: the top of finish cards and the welcome screen. */
export type Art = 'welcome' | 'warmup' | 'pass' | 'try' | 'practice' | 'fixed' | 'sprint' | 'record';

export interface Words {
  testIcon: string;
  testLabel: string;
  /** Button that starts a timed test from a finish card. */
  takeTest: string;
  practiceIcon: string;
  fixIcon: string;
  fixLabel: string;
  fixMistakes: string;
  sprintIcon: string;
  /** Before the sprint score: "✓ 12". */
  scoreMark: string;
  stickersIcon: string;
  sticker: string;
  stickers: string;
  /** Short name for the collection tab. */
  cardsTab: string;
  levelsIcon: string;
  nextIcon: string;
  ready: string;
  go: string;
  /** Said after a right answer in practice. */
  praise: string[];
  passTitle(level: number): string;
  perfectTitle: string;
  tryTitle: string;
  warmupLine(name: string): string;
  placedTitle: string;
  climbIcon: string;
  art: Record<Art, string>;
  confetti: string[];
  /** Browser bar color on phones. */
  barColor: string;

  /** One foe, and many: "demon", "demons". */
  foe: string;
  foes: string;
  /** Her hero, as in "My hunter". */
  hero: string;
  shopIcon: string;
  rushIcon: string;
  rushLabel: string;
  /** The meter on the home screen: how much of her level she knows fast. */
  powerIcon: string;
  powerLabel: string;
  powerHint: string;
  powerFull: string;
  questsTitle: string;
  /** Shouted when an answer beats the speed setting. */
  fast: string;
  /** In the timed test, each answer charges one of these: "strikes", "lasers". */
  charges: string;
  /** The reveal at the end of a timed test. */
  strikeTitle: string;
  won(boss: string): string;
  lost(boss: string, left: number): string;
  /** The collection of foes she has zapped. */
  bookTitle: string;
  /** What her hero says on the home screen. */
  hello(name: string): string[];
  fixLine(name: string): string;
  fullLine(name: string): string;
  /** The battle is still locked: what to do about it. */
  lockedLine(boss: string): string;
  /** She has just charged the shield: the battle opens. */
  openedTitle(boss: string): string;
  openedLine: string;
  /** Under the Rush button. */
  rushPitch: string;
}

const ROCKET: Words = {
  testIcon: '⏱️',
  testLabel: 'Timed test',
  takeTest: '⏱️ Take the timed test',
  practiceIcon: '💡',
  fixIcon: '🛠️',
  fixLabel: 'Fix-it review',
  fixMistakes: '🛠️ Fix my mistakes',
  sprintIcon: '⚡',
  scoreMark: '✓',
  stickersIcon: '📒',
  sticker: 'sticker',
  stickers: 'stickers',
  cardsTab: 'Stickers',
  levelsIcon: '🗺️',
  nextIcon: '🚀',
  ready: 'Get ready!',
  go: 'Go!',
  praise: ['Yes!', 'Great job!', 'You got it!', 'Super!', 'Pop!', 'Nice one!'],
  passTitle: (n) => `You passed level ${n}!`,
  perfectTitle: 'Perfect score!',
  tryTitle: 'Good try!',
  warmupLine: (name) => `Let's see how high your rocket can fly, ${name}.`,
  placedTitle: 'Your rocket starts at',
  climbIcon: '🚀',
  art: { welcome: 'hero-cool', warmup: 'hero-cool', pass: 'hero-cheer', try: 'hero-cool', practice: 'hero-cheer', fixed: '🎉', sprint: 'hero-cool', record: '🏆' },
  confetti: ['#5B3FD9', '#FF8A3D', '#22A45D', '#F5A524', '#E5484D', '#3BA3F5'],
  barColor: '#5B3FD9',
  foe: 'blob',
  foes: 'blobs',
  hero: 'rocket',
  shopIcon: '🔧',
  rushIcon: '👾',
  rushLabel: 'Blob rush',
  powerIcon: '⛽',
  powerLabel: 'Rocket fuel',
  powerHint: 'Answer fast in any game to fill the tank.',
  powerFull: 'Tank is full! Ready for the timed test!',
  questsTitle: "Today's missions",
  fast: 'Turbo!',
  charges: 'lasers',
  strikeTitle: 'Fire the lasers!',
  won: (boss) => `${boss} is popped!`,
  lost: (boss, left) => `${boss} got away with ${left} left. Next time!`,
  bookTitle: 'Blobs I popped',
  hello: (name) => [`Hi ${name}! Ready for blast-off?`, `Let's pop some blobs, ${name}!`, 'Practice makes rockets fly!', `Three, two, one… go, ${name}!`],
  fixLine: (name) => `A few facts need a tune-up, ${name}. Let's fix them!`,
  fullLine: (name) => `The tank is full, ${name}! Time for the timed test!`,
  lockedLine: (boss) => `Fill the tank to take on ${boss}.`,
  openedTitle: (boss) => `${boss} is here!`,
  openedLine: 'Your tank is full. The timed test is open: beat it to reach the next level!',
  rushPitch: 'Pop them before they reach you!',
};

const HUNTER: Words = {
  testIcon: '⚔️',
  testLabel: 'Demon battle',
  takeTest: '⚔️ Start a demon battle',
  practiceIcon: '🎤',
  fixIcon: '🛡️',
  fixLabel: 'Fix the shield',
  fixMistakes: '🛡️ Fix my mistakes',
  sprintIcon: '💥',
  scoreMark: '⚔️',
  stickersIcon: '💖',
  sticker: 'photocard',
  stickers: 'photocards',
  cardsTab: 'Cards',
  levelsIcon: '🌙',
  nextIcon: '🌟',
  ready: 'Hunters, ready?',
  go: 'Go!',
  praise: ['Slay!', 'Demon zapped!', 'So golden!', 'Yes, hunter!', 'Sparkly!', 'Got it!'],
  passTitle: (n) => `Level ${n} demons defeated!`,
  perfectTitle: 'Perfect! Not one demon got away!',
  tryTitle: 'Good try, hunter!',
  warmupLine: (name) => `Show us your hunter moves, ${name}! Let's find your level.`,
  placedTitle: 'Your hunt starts at',
  climbIcon: '🌟',
  art: { welcome: 'hero-cheer', warmup: 'hero-cool', pass: 'hero-cheer', try: 'hero-cool', practice: 'hero-cheer', fixed: 'emblem', sprint: 'hero-cool', record: 'emblem' },
  confetti: ['#FF4FAE', '#4FE3FF', '#FFD23F', '#A77BFF', '#FFFFFF', '#FF8FD0'],
  barColor: '#12082A',
  foe: 'demon',
  foes: 'demons',
  hero: 'hunter',
  shopIcon: '✨',
  rushIcon: '👾',
  rushLabel: 'Demon rush',
  powerIcon: '🛡️',
  powerLabel: 'Shield power',
  powerHint: 'Answer fast in any game to charge the shield.',
  powerFull: 'Shield at full power! Ready for the battle!',
  questsTitle: "Today's quests",
  fast: 'Lightning!',
  charges: 'strikes',
  strikeTitle: 'Final strike!',
  won: (boss) => `${boss} is defeated!`,
  lost: (boss, left) => `${boss} got away with ${left} left. Next time!`,
  bookTitle: 'Demons I zapped',
  hello: (name) => [`Hi ${name}! Let's zap some demons!`, `Ready to hunt, ${name}?`, 'Practice makes golden!', `Show those demons, ${name}!`],
  fixLine: (name) => `A few cracks in the shield, ${name}. Let's fix them!`,
  fullLine: (name) => `Shield at full power, ${name}! Battle time!`,
  lockedLine: (boss) => `Charge the shield to wake ${boss}.`,
  openedTitle: (boss) => `${boss} woke up!`,
  openedLine: 'Your shield is charged. The demon battle is open: win it to reach the next level!',
  rushPitch: 'Zap them before they reach you!',
};

const WORDS: Record<ThemeId, Words> = { rocket: ROCKET, hunter: HUNTER };

const CASTS: Record<ThemeId, Cast> = {
  hunter: { foes: DEMONS, bosses: DEMON_BOSSES },
  rocket: { foes: BLOBS, bosses: BLOB_BOSSES },
};

let current: ThemeId = DEFAULT_THEME;

/** Switches the whole page to a look. Called on every screen change, for the active player. */
export function setTheme(id: ThemeId): void {
  current = isTheme(id) ? id : DEFAULT_THEME;
  document.documentElement.dataset.theme = current;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', WORDS[current].barColor);
  setSoundStyle(current);
}

export const theme = (): ThemeId => current;
export const words = (): Words => WORDS[current];

/**
 * The player's hero in the current look: her hunter (with her pet), or her rocket.
 * With side, the rocket flies to the right, toward the foes on the battle stage.
 */
export function heroFig(pose: Pose = 'cool', o: { side?: boolean; looks?: Looks } = {}): HTMLElement {
  return current === 'hunter' ? hunterFig(pose, o.looks) : rocketFig({ side: o.side, pose }, o.looks);
}

/** The big picture for a finish card or welcome screen, in the current look. */
export function artFor(kind: Art): Node {
  const a = WORDS[current].art[kind];
  if (a === 'emblem') return emblem();
  if (a === 'hero-cool' || a === 'hero-cheer') return heroFig(a === 'hero-cool' ? 'cool' : 'cheer');
  return document.createTextNode(a);
}

/** The hero for the 3-2-1 countdown. */
export const countdownArt = (): Node => heroFig('cool');

// ---------- foes ----------

/** The "mix" level that ends a group is its boss level. */
export const isBossLevel = (level: { name: string }): boolean => /\bmix\b/i.test(level.name);

/** Boss levels in the order they come across all the skill sets, so the bosses take turns. */
const BOSS_TURN = new Map(
  TRACKS.flatMap((t) => t.levels)
    .filter(isBossLevel)
    .map((l, turn) => [l.id, turn] as const),
);

/**
 * A level's place on its path for picking foes. Sheets that joined a path later keep their real place,
 * but are not counted for the levels after them, so those keep the foes she already knows there.
 */
const CAST_PLACE = new Map<string, number>();
for (const t of TRACKS) {
  let place = 0;
  t.levels.forEach((l, i) => CAST_PLACE.set(l.id, isAddSheet(l.id) ? i : place++));
}

/** Who lives in a level, in the current look. */
export function foesFor(level: { id: string; name: string }, index: number): LevelCast {
  return levelCast(CASTS[current], CAST_PLACE.get(level.id) ?? index, BOSS_TURN.get(level.id) ?? 0, isBossLevel(level));
}

/** Every foe of the current look, bosses last (the book of foes). */
export const allFoes = (): Species[] => [...CASTS[current].foes, ...CASTS[current].bosses];

// ---------- quests and rewards, in words ----------

export function questText(q: Quest): string {
  const w = WORDS[current];
  switch (q.kind) {
    case 'zap':
      return `Zap ${q.goal} ${w.foes}`;
    case 'practice':
      return `Do ${q.goal} practice rounds`;
    case 'battle':
      return current === 'hunter' ? 'Fight a demon battle' : 'Take a timed test';
    case 'sprint':
      return 'Play Beat my score';
    case 'rush':
      return `Play ${w.rushLabel}`;
    case 'combo':
      return `Get a combo of ${q.goal}`;
    case 'fast':
      return `Answer ${q.goal} lightning fast`;
    case 'perfect':
      return 'Get a perfect round';
    case 'master':
      return `Master ${q.goal} new facts`;
    case 'fix':
      return current === 'hunter' ? 'Fix the shield' : 'Do a fix-it review';
  }
}

export function questIcon(q: Quest): string {
  const w = WORDS[current];
  const icons: Record<Quest['kind'], string> = {
    zap: '✨',
    practice: w.practiceIcon,
    battle: w.testIcon,
    sprint: w.sprintIcon,
    rush: w.rushIcon,
    combo: '🔥',
    fast: '⚡',
    perfect: '💯',
    master: '🧠',
    fix: w.fixIcon,
  };
  return icons[q.kind];
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** One line of the "what you earned" list on a finish card. */
export function rewardText(l: RewardLine): { icon: string; text: string } {
  const w = WORDS[current];
  const n = l.count ?? 0;
  switch (l.kind) {
    case 'right':
      return { icon: '✅', text: `${n} right` };
    case 'combo':
      return { icon: '🔥', text: `Combo ×${n}` };
    case 'pass':
      return { icon: w.testIcon, text: current === 'hunter' ? 'Battle won' : 'Test passed' };
    case 'perfect':
      return { icon: '💯', text: 'Perfect!' };
    case 'firstPass':
      return { icon: '🔓', text: 'New level cleared' };
    case 'stars':
      return { icon: '⭐', text: `${plural(n, 'new star')}` };
    case 'best':
      return { icon: '🏅', text: 'New best' };
    case 'mastered':
      return { icon: '🧠', text: `${plural(n, 'new fact')} mastered` };
    case 'golden':
      return { icon: '🌟', text: n > 1 ? `Golden ${w.foes} ×${n}` : `Golden ${w.foe}` };
    case 'waves':
      return { icon: '🌊', text: `${plural(n, 'wave')} cleared` };
    case 'quest':
      return { icon: '🎯', text: 'Quest done' };
  }
}
