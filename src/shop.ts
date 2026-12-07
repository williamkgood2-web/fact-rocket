/**
 * The shop: everything a player can get for her hunter (or her rocket), and what she has on.
 * Skin, eyes and everyday hair are free, so every child can make a hero who looks like them
 * from the first minute. The fancy things cost gems, and a few are prizes for real milestones.
 */
import type { Looks } from './art';
import { DEFAULT_HUNTER, type HunterLook, type PetId } from './hero';
import { DEFAULT_ROCKET, type RocketLook } from './rocket';
import { AVATARS, type Profile } from './store';
import type { ThemeId } from './theme';

export type Slot = 'hair' | 'style' | 'outfit' | 'weapon' | 'hat' | 'aura' | 'pet' | 'skin' | 'eyes' | 'paint' | 'fins' | 'trail' | 'decal' | 'buddy';

export interface Item {
  slot: Slot;
  value: string;
  name: string;
  /** Gems. 0 is free. */
  price: number;
  /** A prize: it costs nothing, but she can only have it once she has done this. */
  prize?: { how: string; won(p: Profile): boolean };
}

export const itemId = (item: { slot: Slot; value: string }): string => `${item.slot}:${item.value}`;

// ---------- prizes ----------

const starCount = (p: Profile) => Object.values(p.stars).reduce((a, b) => a + b, 0);
const passedCount = (p: Profile) => Object.values(p.stars).filter((n) => n >= 2).length;
const masteredCount = (p: Profile) => Object.values(p.facts).filter((s) => s.m).length;

const PERFECT = { how: 'Get every problem right on a timed test', won: (p: Profile) => Object.values(p.stars).some((n) => n >= 3) };
const WEEK = { how: 'Play 7 days in a row', won: (p: Profile) => p.streak.count >= 7 || !!p.stickers['streak-7'] };
const STARS_30 = { how: 'Earn 30 stars', won: (p: Profile) => starCount(p) >= 30 };
const PASS_10 = { how: 'Pass 10 levels', won: (p: Profile) => passedCount(p) >= 10 };
const FACTS_50 = { how: 'Know 50 facts fast', won: (p: Profile) => masteredCount(p) >= 50 };

// ---------- the catalog ----------

type Row = [value: string, name: string, price?: number, prize?: Item['prize']];

const items = (slot: Slot, rows: Row[]): Item[] => rows.map(([value, name, price = 0, prize]) => ({ slot, value, name, price, prize }));

export const ITEMS: Item[] = [
  ...items('hair', [
    ['midnight', 'Midnight pink'],
    ['black', 'Black'],
    ['brown', 'Brown'],
    ['blonde', 'Blonde'],
    ['ginger', 'Ginger'],
    ['ocean', 'Ocean', 60],
    ['mint', 'Mint', 60],
    ['cherry', 'Cherry', 60],
    ['lavender', 'Lavender', 80],
    ['sunset', 'Sunset', 100],
    ['silver', 'Silver', 120],
    ['galaxy', 'Galaxy', 200],
    ['rainbow', 'Rainbow', 250],
    ['gold', 'Golden', 0, PERFECT],
  ]),
  ...items('style', [
    ['long', 'Long'],
    ['bob', 'Bob'],
    ['pony', 'Ponytail'],
    ['tails', 'Pigtails', 60],
    ['buns', 'Space buns', 60],
  ]),
  ...items('outfit', [
    ['stage', 'Stage star'],
    ['ocean', 'Ocean wave', 80],
    ['mint', 'Mint breeze', 80],
    ['cherry', 'Cherry pop', 100],
    ['sunshine', 'Sunshine', 100],
    ['candy', 'Candy', 120],
    ['shadow', 'Shadow', 150],
    ['starlight', 'Starlight', 180],
    ['royal', 'Royal', 0, PASS_10],
  ]),
  ...items('weapon', [
    ['glaive', 'Glaive'],
    ['sword', 'Star sword', 80],
    ['wand', 'Star wand', 100],
    ['stick', 'Light stick', 120],
    ['mic', 'Mic stand', 150],
    ['moon', 'Moon staff', 200],
  ]),
  ...items('hat', [
    ['none', 'Nothing'],
    ['bow', 'Big bow', 40],
    ['flower', 'Flower', 40],
    ['stars', 'Star clips', 50],
    ['cat', 'Cat ears', 70],
    ['bunny', 'Bunny ears', 70],
    ['shades', 'Heart shades', 90],
    ['phones', 'Headphones', 100],
    ['halo', 'Halo', 180],
    ['crown', 'Crown', 0, STARS_30],
  ]),
  ...items('aura', [
    ['none', 'Nothing'],
    ['sparkle', 'Sparkles', 100],
    ['hearts', 'Hearts', 120],
    ['rainbow', 'Rainbow', 200],
    ['wings', 'Wings', 250],
    ['flame', 'Fire', 0, WEEK],
  ]),
  ...items('pet', [
    ['none', 'No pet'],
    ['bunny', 'Moon bunny', 150],
    ['kitty', 'Star kitty', 150],
    ['fox', 'Fox', 200],
    ['dragon', 'Baby dragon', 0, FACTS_50],
  ]),
  ...items('skin', [
    ['rose', 'Rose'],
    ['peach', 'Peach'],
    ['honey', 'Honey'],
    ['bronze', 'Bronze'],
    ['cocoa', 'Cocoa'],
  ]),
  ...items('eyes', [
    ['berry', 'Berry'],
    ['brown', 'Brown'],
    ['ocean', 'Blue'],
    ['forest', 'Green'],
    ['amber', 'Amber'],
    ['storm', 'Gray'],
  ]),
  ...items('paint', [
    ['white', 'White'],
    ['red', 'Red'],
    ['blue', 'Blue'],
    ['green', 'Green', 60],
    ['yellow', 'Yellow', 60],
    ['pink', 'Pink', 60],
    ['purple', 'Purple', 80],
    ['teal', 'Teal', 80],
    ['night', 'Night sky', 150],
    ['gold', 'Gold', 0, PERFECT],
  ]),
  ...items('fins', [
    ['orange', 'Orange'],
    ['red', 'Red'],
    ['blue', 'Blue'],
    ['green', 'Green', 40],
    ['purple', 'Purple', 40],
    ['pink', 'Pink', 40],
    ['teal', 'Teal', 40],
    ['night', 'Night sky', 80],
    ['gold', 'Gold', 120],
  ]),
  ...items('trail', [
    ['fire', 'Fire'],
    ['plasma', 'Plasma', 100],
    ['slime', 'Slime', 100],
    ['berry', 'Berry', 120],
    ['royal', 'Royal', 150],
    ['rainbow', 'Rainbow', 0, WEEK],
  ]),
  ...items('decal', [
    ['none', 'Nothing'],
    ['stripe', 'Stripes', 50],
    ['dots', 'Dots', 50],
    ['star', 'Star', 80],
    ['heart', 'Heart', 80],
    ['bolt', 'Lightning', 100],
    ['flames', 'Flames', 150],
  ]),
  ...items(
    'buddy',
    AVATARS.map((a, i): Row => [a, ['Fox', 'Panda', 'Tiger', 'Unicorn', 'Frog', 'Octopus', 'Dog', 'Cat', 'Lion', 'Bunny', 'Koala', 'Dino'][i] ?? 'Buddy']),
  ),
];

/** The shelves of the shop, per look. */
/** Three hunters to start as. Each is only a starting point: everything can be changed in the shop. */
export const STARTERS: { name: string; look: Partial<HunterLook> }[] = [
  { name: 'Nova', look: {} },
  { name: 'Marin', look: { skin: 'honey', eyes: 'ocean', hair: 'black', style: 'bob', outfit: 'ocean', weapon: 'sword' } },
  { name: 'Soleil', look: { skin: 'bronze', eyes: 'amber', hair: 'ginger', style: 'pony', outfit: 'sunshine', weapon: 'wand' } },
];

/** Dresses a new player as one of the starters; she owns what it comes with. */
export function startAs(p: Profile, starter: (typeof STARTERS)[number], now = new Date()): void {
  for (const [slot, value] of Object.entries(starter.look)) {
    p.owned[`${slot}:${value}`] = now.toISOString();
    p.wearing[slot] = value;
  }
}

export const SLOTS: Record<ThemeId, { slot: Slot; label: string; icon: string }[]> = {
  hunter: [
    { slot: 'hair', label: 'Hair color', icon: '🎨' },
    { slot: 'style', label: 'Hairstyle', icon: '✂️' },
    { slot: 'outfit', label: 'Outfit', icon: '👗' },
    { slot: 'weapon', label: 'Gear', icon: '⚔️' },
    { slot: 'hat', label: 'Headwear', icon: '🎀' },
    { slot: 'aura', label: 'Glow', icon: '✨' },
    { slot: 'pet', label: 'Pet', icon: '🐾' },
    { slot: 'skin', label: 'Skin', icon: '🙂' },
    { slot: 'eyes', label: 'Eyes', icon: '👀' },
  ],
  rocket: [
    { slot: 'paint', label: 'Paint', icon: '🎨' },
    { slot: 'fins', label: 'Fins', icon: '📐' },
    { slot: 'trail', label: 'Flame', icon: '🔥' },
    { slot: 'decal', label: 'Sticker', icon: '⭐' },
    { slot: 'buddy', label: 'Pilot', icon: '🐾' },
  ],
};

const DEFAULTS: Record<Slot, string> = { ...DEFAULT_HUNTER, pet: 'none', ...DEFAULT_ROCKET, buddy: AVATARS[0] };

export const itemsIn = (slot: Slot): Item[] => ITEMS.filter((i) => i.slot === slot);

export const findItem = (slot: Slot, value: string): Item | undefined => ITEMS.find((i) => i.slot === slot && i.value === value);

// ---------- owning and wearing ----------

/** Free things belong to everyone; the rest she has to buy or win first. */
export function owns(p: Profile, item: Item): boolean {
  return (item.price === 0 && !item.prize) || !!p.owned[itemId(item)];
}

export type Offer =
  | { kind: 'owned' }
  /** A prize she has won and can take for free. */
  | { kind: 'prize' }
  /** A prize she hasn't won yet. */
  | { kind: 'locked'; how: string }
  | { kind: 'buy'; price: number }
  /** She needs this many more gems. */
  | { kind: 'short'; price: number; more: number };

/** What the shop says about an item for this player. */
export function offer(p: Profile, item: Item): Offer {
  if (owns(p, item)) return { kind: 'owned' };
  if (item.prize) return item.prize.won(p) ? { kind: 'prize' } : { kind: 'locked', how: item.prize.how };
  return p.coins >= item.price ? { kind: 'buy', price: item.price } : { kind: 'short', price: item.price, more: item.price - p.coins };
}

/** Puts on something she owns. */
export function wear(p: Profile, item: Item): boolean {
  if (!owns(p, item)) return false;
  if (item.slot === 'buddy') p.avatar = item.value;
  else p.wearing[item.slot] = item.value;
  return true;
}

/** Buys an item (or takes a prize she has won) and puts it on. False if she can't have it yet. */
export function buy(p: Profile, item: Item, now = new Date()): boolean {
  const o = offer(p, item);
  if (o.kind !== 'buy' && o.kind !== 'prize') return false;
  if (o.kind === 'buy') p.coins -= o.price;
  p.owned[itemId(item)] = now.toISOString();
  p.counts.bought = (p.counts.bought ?? 0) + 1;
  return wear(p, item);
}

/**
 * What she has on in a slot. Anything she doesn't own (or that no longer exists) falls back to
 * the starting look. With tryOn, that one item is shown as if she had it on (the shop's preview).
 */
export function worn(p: Profile, slot: Slot, tryOn?: Item): string {
  if (tryOn?.slot === slot) return tryOn.value;
  if (slot === 'buddy') return p.avatar;
  const value = p.wearing[slot];
  const item = value ? findItem(slot, value) : undefined;
  return item && owns(p, item) ? item.value : DEFAULTS[slot];
}

/** Her hunter, pet and rocket as they look right now. */
export function looksOf(p: Profile, tryOn?: Item): Looks {
  const w = (slot: Slot) => worn(p, slot, tryOn);
  const hunter: HunterLook = {
    skin: w('skin') as HunterLook['skin'],
    eyes: w('eyes') as HunterLook['eyes'],
    hair: w('hair') as HunterLook['hair'],
    style: w('style') as HunterLook['style'],
    outfit: w('outfit') as HunterLook['outfit'],
    weapon: w('weapon') as HunterLook['weapon'],
    hat: w('hat') as HunterLook['hat'],
    aura: w('aura') as HunterLook['aura'],
  };
  const rocket: RocketLook = {
    paint: w('paint') as RocketLook['paint'],
    fins: w('fins') as RocketLook['fins'],
    trail: w('trail') as RocketLook['trail'],
    decal: w('decal') as RocketLook['decal'],
  };
  return { hunter, pet: w('pet') as PetId, rocket, buddy: w('buddy') };
}

/** Prizes she has won but not picked up yet (the shop tab shows a dot). */
export function prizesWaiting(p: Profile, theme: ThemeId): Item[] {
  const slots = new Set(SLOTS[theme].map((s) => s.slot));
  return ITEMS.filter((i) => slots.has(i.slot) && offer(p, i).kind === 'prize');
}
