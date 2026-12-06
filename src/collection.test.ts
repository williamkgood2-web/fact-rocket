import { beforeAll, describe, expect, it, vi } from 'vitest';
import { BLOB_BOSSES, BLOBS, DEMON_BOSSES, DEMONS, levelCast, speciesById, type Cast } from './creatures';
import { dayKey, type AnswerResult } from './engine';
import { activity } from './rewards';
import { TRACKS } from './skills';
import { awardStickers, STICKERS } from './stickers';
import { applyRush, applySprint, grant, newProfile, openGift } from './store';
import { buy, findItem } from './shop';
import { allFoes, foesFor, isBossLevel, setTheme } from './theme';

const today = dayKey(new Date(2026, 11, 6));
const hunter: Cast = { foes: DEMONS, bosses: DEMON_BOSSES };
const rocket: Cast = { foes: BLOBS, bosses: BLOB_BOSSES };
const ids = (list: { id: string }[]) => list.map((s) => s.id);

beforeAll(() => {
  // The look is set on the page; these tests only need its words and foes.
  vi.stubGlobal('document', { documentElement: { dataset: {} }, querySelector: () => null });
});

describe('who lives in a level', () => {
  it('is three different kinds of foe, led by the first', () => {
    for (const cast of [hunter, rocket]) {
      for (let level = 0; level < 40; level++) {
        const c = levelCast(cast, level, 0, false);
        expect(new Set(ids(c.foes)).size).toBe(3);
        expect(c.boss).toBe(c.foes[0]);
        expect(c.bossLevel).toBe(false);
      }
    }
  });

  it('brings one new kind each level and keeps two from the level before', () => {
    const a = ids(levelCast(hunter, 4, 0, false).foes);
    const b = ids(levelCast(hunter, 5, 0, false).foes);
    expect(b.filter((id) => a.includes(id))).toHaveLength(2);
  });

  it('gives boss levels a crowned boss, taking turns', () => {
    const turns = [0, 1, 2, 3, 4].map((turn) => levelCast(hunter, 9, turn, true).boss.id);
    expect(turns).toEqual([...ids(DEMON_BOSSES), DEMON_BOSSES[0].id]);
    expect(levelCast(hunter, 9, 0, true).boss.boss).toBe(true);
  });

  it('sends every boss into a Rush, starting from a different one on each level', () => {
    for (const cast of [hunter, rocket]) {
      const starts = new Set<string>();
      for (let level = 0; level < cast.bosses.length; level++) {
        const raid = levelCast(cast, level, 0, false).raid;
        expect(ids(raid).sort()).toEqual(ids(cast.bosses).sort());
        starts.add(raid[0].id);
      }
      expect(starts.size).toBe(cast.bosses.length);
    }
  });
});

describe('the book of foes', () => {
  it('knows every foe by a different id and name', () => {
    const all = [...DEMONS, ...DEMON_BOSSES, ...BLOBS, ...BLOB_BOSSES];
    expect(new Set(ids(all)).size).toBe(all.length);
    expect(new Set(all.map((s) => s.name)).size).toBe(all.length);
    for (const s of all) expect(speciesById(s.id)).toBe(s);
    for (const s of [...DEMON_BOSSES, ...BLOB_BOSSES]) expect(s.boss, s.id).toBe(true);
    for (const s of [...DEMONS, ...BLOBS]) expect(s.boss, s.id).toBeFalsy();
  });

  for (const look of ['hunter', 'rocket'] as const) {
    it(`can be filled from the first skill set alone (${look})`, () => {
      setTheme(look);
      const met = new Set<string>();
      const levels = TRACKS[0].levels;
      levels.forEach((level, index) => {
        const cast = foesFor(level, index);
        // Practice and the games bring the level's foes, the timed test its boss, Rush the crowned bosses.
        for (const s of [...cast.foes, cast.boss, ...cast.raid]) met.add(s.id);
        expect(cast.bossLevel).toBe(isBossLevel(level));
      });
      expect([...met].sort()).toEqual(ids(allFoes()).sort());
    });

    it(`puts a different boss on each boss level in turn (${look})`, () => {
      setTheme(look);
      const bossLevels = TRACKS.flatMap((t) => t.levels.map((level, index) => ({ level, index }))).filter((x) => isBossLevel(x.level));
      const bosses = bossLevels.map((x) => foesFor(x.level, x.index).boss);
      expect(bossLevels.length).toBeGreaterThan(3);
      for (const b of bosses) expect(b.boss).toBe(true);
      const kinds = allFoes().filter((s) => s.boss).length;
      // In any stretch of boss levels as long as the list of bosses, each boss comes once.
      expect(new Set(ids(bosses.slice(0, kinds))).size).toBe(kinds);
      for (let i = 1; i < bosses.length; i++) expect(bosses[i].id).not.toBe(bosses[i - 1].id);
    });
  }

  it('counts each kind she zaps, round after round', () => {
    const p = newProfile('Ava', '🦊');
    grant(p, activity('practice', { right: 5, total: 5, foes: { grumble: 3, bloop: 2 } }), today);
    grant(p, activity('rush', { right: 4, total: 4, foes: { grumble: 1, 'big-grumble': 1 } }), today);
    expect(p.counts).toMatchObject({ 'z:grumble': 4, 'z:bloop': 2, 'z:big-grumble': 1, zaps: 9 });
  });

  it('keeps her longest combo and most waves, and adds up the golden ones', () => {
    const p = newProfile('Ava', '🦊');
    grant(p, activity('rush', { right: 20, total: 20, bestCombo: 12, waves: 2, golden: 1 }), today);
    grant(p, activity('rush', { right: 8, total: 9, bestCombo: 6, waves: 0, golden: 2 }), today);
    grant(p, activity('practice', { right: 10, total: 10, bestCombo: 10, waves: 9 }), today);
    expect(p.counts).toMatchObject({ combo: 12, waves: 2, golden: 3, zaps: 38 });
  });
});

describe('cards for the game layer', () => {
  const earned = (p: ReturnType<typeof newProfile>) => awardStickers(p).map((s) => s.id);
  const answers = (n: number): AnswerResult[] => TRACKS[0].levels[0].facts.slice(0, n).map((fact) => ({ fact, given: fact.answer, correct: true, ms: 1500 }));
  const level = TRACKS[0].levels[0];

  it('all have their own id, a picture and a way to earn them', () => {
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(STICKERS.length);
    for (const s of STICKERS) {
      expect(s.emoji, s.id).not.toBe('');
      expect(s.name, s.id).not.toBe('');
      expect(s.how, s.id).not.toBe('');
    }
  });

  it('a brand-new player has none', () => {
    expect(earned(newProfile('Ava', '🦊'))).toEqual([]);
  });

  it('come from combos, golden foes and right answers', () => {
    const p = newProfile('Ava', '🦊');
    grant(p, activity('practice', { right: 10, total: 10, bestCombo: 10, golden: 1 }), today);
    expect(earned(p)).toEqual(expect.arrayContaining(['combo-10', 'golden']));
    expect(p.stickers['combo-20']).toBeUndefined();
    p.counts.zaps = 500;
    expect(earned(p)).toEqual(['zaps-500']);
  });

  it('come from a big Rush, and from beating her own best there', () => {
    const p = newProfile('Ava', '🦊');
    applyRush(p, level, answers(5), 15, 60, today);
    expect(earned(p)).toEqual(expect.arrayContaining(['blast-off', 'rush-15']));
    expect(p.stickers.record).toBeUndefined(); // a first score is not a record yet
    applyRush(p, level, answers(5), 16, 60, today);
    expect(earned(p)).toEqual(['record']);
  });

  it('beating her best in Beat my score still counts as a record', () => {
    const p = newProfile('Ava', '🦊');
    applySprint(p, level, answers(3), today);
    applySprint(p, level, answers(4), today);
    expect(earned(p)).toContain('record');
  });

  it('come from daily gifts and from the shop', () => {
    const p = newProfile('Ava', '🦊');
    p.coins = 500;
    for (let day = 1; day <= 3; day++) {
      const d = dayKey(new Date(2026, 11, day));
      grant(p, activity('practice', { right: 1, total: 1 }), d);
      p.daily!.quests.forEach((q) => (q.done = true));
      expect(openGift(p, d)).toBeGreaterThan(0);
    }
    expect(buy(p, findItem('hat', 'bow')!)).toBe(true);
    expect(earned(p)).toEqual(expect.arrayContaining(['gifts-3', 'shop-1']));
    expect(p.stickers['gifts-10']).toBeUndefined();
    expect(p.stickers['shop-10']).toBeUndefined();
  });

  it('are given once', () => {
    const p = newProfile('Ava', '🦊');
    grant(p, activity('practice', { right: 3, total: 3, golden: 1 }), today);
    expect(earned(p)).toEqual(['golden']);
    grant(p, activity('practice', { right: 3, total: 3, golden: 1 }), today);
    expect(earned(p)).toEqual([]);
  });
});
