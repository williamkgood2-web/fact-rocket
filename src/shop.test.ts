import { describe, expect, it } from 'vitest';
import { AURAS, DEFAULT_HUNTER, EYES, HAIR, HATS, OUTFITS, PETS, SKINS, STYLES, WEAPONS } from './hero';
import { DECALS, DEFAULT_ROCKET, FINS, PAINTS, TRAILS } from './rocket';
import { buy, findItem, itemId, ITEMS, itemsIn, looksOf, offer, owns, prizesWaiting, SLOTS, startAs, STARTERS, wear, worn, type Item, type Slot } from './shop';
import { AVATARS, newProfile, parseData } from './store';

const item = (slot: Slot, value: string): Item => {
  const found = findItem(slot, value);
  if (!found) throw new Error(`no ${slot}:${value} in the shop`);
  return found;
};

/** A player with this many gems. */
const player = (coins = 0) => Object.assign(newProfile('Ava', '🦊'), { coins, earned: coins });

describe('the catalog', () => {
  it('has no two items with the same id, and every item has a name and a fair price', () => {
    const ids = ITEMS.map(itemId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const i of ITEMS) {
      expect(i.name, itemId(i)).not.toBe('');
      expect(i.price, itemId(i)).toBeGreaterThanOrEqual(0);
      // A prize is won, never bought.
      if (i.prize) expect(i.price, itemId(i)).toBe(0);
    }
  });

  it('only sells things the art can draw', () => {
    const drawable: Record<Slot, readonly string[]> = {
      hair: Object.keys(HAIR),
      style: STYLES,
      outfit: Object.keys(OUTFITS),
      weapon: WEAPONS,
      hat: HATS,
      aura: AURAS,
      pet: PETS,
      skin: Object.keys(SKINS),
      eyes: Object.keys(EYES),
      paint: Object.keys(PAINTS),
      fins: Object.keys(FINS),
      trail: Object.keys(TRAILS),
      decal: DECALS,
      buddy: AVATARS,
    };
    for (const i of ITEMS) expect(drawable[i.slot], itemId(i)).toContain(i.value);
    // And everything the art can draw is on a shelf, so nothing is drawn for nobody.
    for (const [slot, values] of Object.entries(drawable)) {
      expect(itemsIn(slot as Slot).map((i) => i.value).sort(), slot).toEqual([...values].sort());
    }
  });

  it('puts every item on a shelf of exactly one look', () => {
    const hunter = SLOTS.hunter.map((s) => s.slot);
    const rocket = SLOTS.rocket.map((s) => s.slot);
    expect(hunter.filter((s) => rocket.includes(s))).toEqual([]);
    for (const i of ITEMS) expect([...hunter, ...rocket], itemId(i)).toContain(i.slot);
    for (const s of [...SLOTS.hunter, ...SLOTS.rocket]) expect(itemsIn(s.slot).length, s.label).toBeGreaterThan(1);
  });

  it('makes skin, eyes and everyday hair free, so any child can make a hero like them from the start', () => {
    const p = player();
    for (const slot of ['skin', 'eyes', 'buddy'] as const) for (const i of itemsIn(slot)) expect(owns(p, i), itemId(i)).toBe(true);
    for (const value of ['black', 'brown', 'blonde', 'ginger']) expect(owns(p, item('hair', value))).toBe(true);
    for (const value of ['long', 'bob', 'pony']) expect(owns(p, item('style', value))).toBe(true);
  });

  it('always has something a new player can afford after a round or two', () => {
    const cheapest = (slots: { slot: Slot }[]) => Math.min(...slots.flatMap((s) => itemsIn(s.slot)).filter((i) => i.price > 0).map((i) => i.price));
    expect(cheapest(SLOTS.hunter)).toBeLessThanOrEqual(40);
    expect(cheapest(SLOTS.rocket)).toBeLessThanOrEqual(40);
  });
});

describe('a new player', () => {
  it('starts in the starting look', () => {
    const looks = looksOf(player());
    expect(looks.hunter).toEqual(DEFAULT_HUNTER);
    expect(looks.rocket).toEqual(DEFAULT_ROCKET);
    expect(looks.pet).toBe('none');
    expect(looks.buddy).toBe('🦊');
  });

  it('owns the starting look, and it is free', () => {
    const p = player();
    for (const [slot, value] of [...Object.entries(DEFAULT_HUNTER), ...Object.entries(DEFAULT_ROCKET), ['pet', 'none']]) {
      expect(offer(p, item(slot as Slot, value)), `${slot}:${value}`).toEqual({ kind: 'owned' });
    }
  });
});

describe('buying', () => {
  it('takes the gems, keeps the item for good and puts it on', () => {
    const p = player(100);
    const ocean = item('hair', 'ocean');
    expect(offer(p, ocean)).toEqual({ kind: 'buy', price: 60 });
    expect(buy(p, ocean)).toBe(true);
    expect(p.coins).toBe(40);
    expect(p.earned).toBe(100); // spending never lowers what she has earned in all
    expect(offer(p, ocean)).toEqual({ kind: 'owned' });
    expect(worn(p, 'hair')).toBe('ocean');
    expect(looksOf(p).hunter.hair).toBe('ocean');
    expect(p.counts.bought).toBe(1);
  });

  it('never charges twice for the same thing', () => {
    const p = player(200);
    const ocean = item('hair', 'ocean');
    buy(p, ocean);
    expect(buy(p, ocean)).toBe(false);
    expect(p.coins).toBe(140);
    expect(p.counts.bought).toBe(1);
  });

  it('says how many more gems she needs when she is short, and changes nothing', () => {
    const p = player(25);
    const ocean = item('hair', 'ocean');
    expect(offer(p, ocean)).toEqual({ kind: 'short', price: 60, more: 35 });
    expect(buy(p, ocean)).toBe(false);
    expect(p).toMatchObject({ coins: 25, owned: {}, wearing: {} });
  });

  it('never lets the gems go below zero', () => {
    const p = player(60);
    expect(buy(p, item('hair', 'ocean'))).toBe(true);
    expect(p.coins).toBe(0);
    expect(buy(p, item('hair', 'mint'))).toBe(false);
    expect(p.coins).toBe(0);
  });

  it('survives a save and a reload', () => {
    const p = player(300);
    buy(p, item('pet', 'fox'));
    buy(p, item('paint', 'pink'));
    const again = parseData(JSON.stringify({ version: 3, profiles: [p], activeId: p.id })).profiles[0];
    expect(again.coins).toBe(300 - 200 - 60);
    expect(looksOf(again)).toMatchObject({ pet: 'fox', rocket: { paint: 'pink' } });
  });
});

describe('prizes', () => {
  const crown = item('hat', 'crown');

  it('cannot be bought with gems, however many she has', () => {
    const p = player(9999);
    const o = offer(p, crown);
    expect(o.kind).toBe('locked');
    expect(o.kind === 'locked' && o.how).toBe('Earn 30 stars');
    expect(buy(p, crown)).toBe(false);
    expect(p.coins).toBe(9999);
  });

  it('are free to take once she has won them', () => {
    const p = player(0);
    for (let i = 1; i <= 10; i++) p.stars[`level-${i}`] = 3;
    expect(offer(p, crown)).toEqual({ kind: 'prize' });
    expect(prizesWaiting(p, 'hunter').map(itemId)).toContain('hat:crown');
    expect(buy(p, crown)).toBe(true);
    expect(p.coins).toBe(0);
    expect(worn(p, 'hat')).toBe('crown');
    expect(prizesWaiting(p, 'hunter').map(itemId)).not.toContain('hat:crown');
  });

  it('wait in the look they belong to', () => {
    const p = player();
    p.stars['add-01'] = 3; // a perfect test wins golden hair (hunter) and gold paint (rocket)
    expect(prizesWaiting(p, 'hunter').map(itemId)).toEqual(['hair:gold']);
    expect(prizesWaiting(p, 'rocket').map(itemId)).toEqual(['paint:gold']);
  });

  it('every prize says how to win it, and a new player has won none', () => {
    const p = player();
    const prizes = ITEMS.filter((i) => i.prize);
    expect(prizes.length).toBeGreaterThanOrEqual(6);
    for (const i of prizes) {
      expect(i.prize!.how, itemId(i)).not.toBe('');
      expect(offer(p, i).kind, itemId(i)).toBe('locked');
    }
  });

  it('the week-long streak prize stays won after the streak ends', () => {
    const p = player();
    p.streak = { count: 7, lastDay: '2026-12-01' };
    expect(offer(p, item('aura', 'flame')).kind).toBe('prize');
    p.streak = { count: 1, lastDay: '2026-12-06' };
    p.stickers['streak-7'] = '2026-12-01T10:00:00Z';
    expect(offer(p, item('aura', 'flame')).kind).toBe('prize');
  });
});

describe('wearing', () => {
  it('only puts on what she owns', () => {
    const p = player(0);
    expect(wear(p, item('hair', 'galaxy'))).toBe(false);
    expect(worn(p, 'hair')).toBe(DEFAULT_HUNTER.hair);
    expect(wear(p, item('hair', 'blonde'))).toBe(true);
    expect(worn(p, 'hair')).toBe('blonde');
  });

  it('falls back to the starting look for anything she does not own or that no longer exists', () => {
    const p = player();
    p.wearing = { hair: 'galaxy', outfit: 'a-dress-from-an-old-version', paint: 'night' };
    expect(looksOf(p)).toMatchObject({ hunter: { hair: DEFAULT_HUNTER.hair, outfit: DEFAULT_HUNTER.outfit }, rocket: { paint: DEFAULT_ROCKET.paint } });
    // Once she owns it, what she chose shows.
    p.owned['hair:galaxy'] = '2026-12-06T10:00:00Z';
    expect(looksOf(p).hunter.hair).toBe('galaxy');
  });

  it('trying something on shows it without keeping it', () => {
    const p = player(0);
    const wings = item('aura', 'wings');
    expect(looksOf(p, wings).hunter.aura).toBe('wings');
    expect(looksOf(p, wings).hunter.hair).toBe(DEFAULT_HUNTER.hair);
    expect(looksOf(p).hunter.aura).toBe('none');
    expect(p).toMatchObject({ owned: {}, wearing: {} });
  });

  it('the pilot of the rocket is her buddy', () => {
    const p = player();
    expect(wear(p, item('buddy', '🐼'))).toBe(true);
    expect(p.avatar).toBe('🐼');
    expect(looksOf(p).buddy).toBe('🐼');
  });
});

describe('starter hunters', () => {
  it('there are three, all drawable, and the first is the classic look', () => {
    expect(STARTERS).toHaveLength(3);
    expect(STARTERS[0].look).toEqual({});
    for (const st of STARTERS) for (const [slot, value] of Object.entries(st.look)) expect(findItem(slot as Slot, value), `${st.name} ${slot}`).toBeTruthy();
  });

  it('a new player starts dressed as the one she picked, owns it, and pays nothing', () => {
    for (const st of STARTERS) {
      const p = player(0);
      startAs(p, st);
      expect(looksOf(p).hunter).toEqual({ ...DEFAULT_HUNTER, ...st.look });
      expect(p.coins).toBe(0);
      for (const [slot, value] of Object.entries(st.look)) expect(offer(p, findItem(slot as Slot, value)!)).toEqual({ kind: 'owned' });
    }
  });
});
