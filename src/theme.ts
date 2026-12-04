/**
 * Looks a player can have, picked per player on the Grown-ups screen.
 * A look is a color set (the [data-theme] rules in the CSS) plus the words, icons and
 * pictures below. "rocket" is the app's original look; "hunter" is the Demon Hunter look.
 */
import { emblem, heroGirl } from './art';
import { setSoundStyle } from './sound';

export type ThemeId = 'hunter' | 'rocket';

export const THEMES: { id: ThemeId; name: string; icon: string; blurb: string }[] = [
  { id: 'hunter', name: 'Demon Hunter', icon: '⚔️', blurb: 'Neon concert stage, demons to zap, photocards' },
  { id: 'rocket', name: 'Rocket', icon: '🚀', blurb: 'The original bright purple look' },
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
  levelsIcon: '🗺️',
  nextIcon: '🚀',
  ready: 'Get ready!',
  go: 'Go!',
  praise: ['Yes!', 'Great job!', 'You got it!', 'Super!'],
  passTitle: (n) => `You passed level ${n}!`,
  perfectTitle: 'Perfect score!',
  tryTitle: 'Good try!',
  warmupLine: (name) => `Let's see how high your rocket can fly, ${name}.`,
  placedTitle: 'Your rocket starts at',
  climbIcon: '🚀',
  art: { welcome: '🚀', warmup: '🚀', pass: '🏆', try: '💪', practice: '⭐', fixed: '🎉', sprint: '⚡', record: '🏆' },
  confetti: ['#5B3FD9', '#FF8A3D', '#22A45D', '#F5A524', '#E5484D', '#3BA3F5'],
  barColor: '#5B3FD9',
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
};

const WORDS: Record<ThemeId, Words> = { rocket: ROCKET, hunter: HUNTER };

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

/** The big picture for a finish card or welcome screen, in the current look. */
export function artFor(kind: Art): Node {
  const a = WORDS[current].art[kind];
  if (a === 'emblem') return emblem();
  if (a === 'hero-cool' || a === 'hero-cheer') return heroGirl(a === 'hero-cool' ? 'cool' : 'cheer');
  return document.createTextNode(a);
}

/** The hunter buddy for the 3-2-1 countdown (Demon Hunter look only). */
export function countdownArt(): Node | null {
  return current === 'hunter' ? heroGirl('cool') : null;
}
