import { describe, expect, it } from 'vitest';
import { dayKey, recordAnswer, scoreTest, type AnswerResult } from './engine';
import {
  activity,
  advanceQuests,
  allQuestsDone,
  chestCoins,
  coinsFor,
  comboTracker,
  GEMS,
  isComboMilestone,
  levelPower,
  newDaily,
  seededRandom,
  sumCoins,
  welcomeGift,
  type Daily,
} from './rewards';
import { TRACKS } from './skills';
import {
  activePower,
  battleOpen,
  openBattle,
  applyPractice,
  applyRush,
  applyTestResult,
  clearProgress,
  ensureDaily,
  giftWaiting,
  grant,
  newProfile,
  openGift,
  parseData,
} from './store';

const levels = TRACKS[0].levels;
const today = dayKey(new Date(2026, 11, 6));
const right = (level = levels[0], ms = 1500): AnswerResult[] => level.facts.map((fact) => ({ fact, given: fact.answer, correct: true, ms }));

describe('combos', () => {
  it('counts runs of right answers, and bonus hits once a combo is going', () => {
    const c = comboTracker();
    expect([c.hit(), c.hit(), c.hit(), c.hit()]).toEqual([1, 2, 3, 4]);
    expect(c.hits).toBe(2); // the 3rd and 4th were combo hits
    c.miss();
    expect(c.run).toBe(0);
    c.hit();
    expect(c.best).toBe(4);
    expect(c.hits).toBe(2);
  });

  it('shouts at 3, 5, 10 and every 5 after', () => {
    expect([1, 2, 3, 4, 5, 6, 10, 12, 15, 20].filter(isComboMilestone)).toEqual([3, 5, 10, 15, 20]);
  });
});

describe('gems', () => {
  it('a right answer is a gem, and combo hits double it', () => {
    const lines = coinsFor(activity('practice', { right: 8, total: 10, bestCombo: 5, comboHits: 3 }));
    expect(sumCoins(lines)).toBe(8 + 3);
  });

  it('nothing right earns nothing', () => {
    expect(coinsFor(activity('sprint', { total: 12 }))).toEqual([]);
  });

  it('passing a level for the first time is the big payout', () => {
    const first = activity('test', { right: 19, total: 20, passed: true, firstPass: true, newStars: 2 });
    const again = activity('test', { right: 19, total: 20, passed: true });
    expect(sumCoins(coinsFor(first))).toBe(19 + GEMS.pass + GEMS.firstPass + 2 * GEMS.star);
    expect(sumCoins(coinsFor(again))).toBe(19 + GEMS.pass);
    expect(sumCoins(coinsFor(first))).toBeGreaterThan(2 * sumCoins(coinsFor(again)));
  });

  it('a perfect practice round gets a bonus, a short review round does not', () => {
    expect(coinsFor(activity('practice', { right: 10, total: 10 })).some((l) => l.kind === 'perfect')).toBe(true);
    expect(coinsFor(activity('review', { right: 2, total: 2 })).some((l) => l.kind === 'perfect')).toBe(false);
  });

  it('mastering new facts pays more than just answering', () => {
    const lines = coinsFor(activity('practice', { right: 5, total: 10, mastered: 4 }));
    expect(lines.find((l) => l.kind === 'mastered')).toEqual({ kind: 'mastered', coins: 4 * GEMS.mastered, count: 4 });
  });

  it('rush pays for waves, records and golden foes', () => {
    const a = activity('rush', { right: 23, total: 26, waves: 2, newBest: true, golden: 1 });
    expect(sumCoins(coinsFor(a))).toBe(23 + GEMS.record + 2 * GEMS.wave + GEMS.golden);
  });
});

describe('daily quests', () => {
  const can = { fix: true, master: true };

  it('are the same all day and different for different days and players', () => {
    expect(newDaily('2026-12-06', 'ava', can)).toEqual(newDaily('2026-12-06', 'ava', can));
    const days = Array.from({ length: 30 }, (_, i) => JSON.stringify(newDaily(`2026-11-${String(i + 1).padStart(2, '0')}`, 'ava', can).quests));
    expect(new Set(days).size).toBeGreaterThan(8);
  });

  it('always three: how much, which mode, how well', () => {
    for (let i = 0; i < 200; i++) {
      const d = newDaily(`day-${i}`, 'x', can);
      expect(d.quests).toHaveLength(3);
      expect(d.quests[0].kind).toBe('zap');
      expect(['practice', 'battle', 'sprint', 'rush']).toContain(d.quests[1].kind);
      expect(['combo', 'fast', 'perfect', 'master', 'fix']).toContain(d.quests[2].kind);
      expect(d.quests.every((q) => q.goal > 0 && q.progress === 0 && !q.done)).toBe(true);
    }
  });

  it('never asks to fix or master when there is nothing to fix or master', () => {
    for (let i = 0; i < 300; i++) {
      const kinds = newDaily(`day-${i}`, 'x', { fix: false, master: false }).quests.map((q) => q.kind);
      expect(kinds).not.toContain('fix');
      expect(kinds).not.toContain('master');
    }
  });

  it('offers fixing about half the time when there are weak facts', () => {
    const n = Array.from({ length: 400 }, (_, i) => newDaily(`day-${i}`, 'x', can).quests[2].kind).filter((k) => k === 'fix').length;
    expect(n).toBeGreaterThan(140);
    expect(n).toBeLessThan(260);
  });

  const daily = (...quests: [Daily['quests'][number]['kind'], number][]): Daily => ({
    day: today,
    opened: false,
    quests: quests.map(([kind, goal]) => ({ kind, goal, progress: 0, reward: GEMS.quest, done: false })),
  });

  it('progress adds up over rounds and stops at the goal', () => {
    const d = daily(['zap', 20], ['practice', 2], ['combo', 5]);
    expect(advanceQuests(d, activity('practice', { right: 9, total: 10, bestCombo: 4 }))).toEqual([]);
    expect(d.quests.map((q) => q.progress)).toEqual([9, 1, 4]);
    const done = advanceQuests(d, activity('practice', { right: 10, total: 10, bestCombo: 10 }));
    expect(done.map((q) => q.kind)).toEqual(['practice', 'combo']);
    expect(d.quests.map((q) => q.progress)).toEqual([19, 2, 5]);
    expect(advanceQuests(d, activity('sprint', { right: 30, total: 31 })).map((q) => q.kind)).toEqual(['zap']);
    expect(d.quests[0].progress).toBe(20);
    expect(allQuestsDone(d)).toBe(true);
    // A finished quest never finishes twice.
    expect(advanceQuests(d, activity('practice', { right: 10, total: 10, bestCombo: 10 }))).toEqual([]);
  });

  it('each kind counts the right thing', () => {
    const d = daily(['battle', 1], ['sprint', 1], ['rush', 1], ['fast', 5], ['perfect', 1], ['master', 3], ['fix', 1]);
    advanceQuests(d, activity('practice', { right: 9, total: 10, fast: 2, mastered: 1 }));
    expect(d.quests.map((q) => q.progress)).toEqual([0, 0, 0, 2, 0, 1, 0]);
    advanceQuests(d, activity('test', { right: 20, total: 20, perfect: true, passed: true, fast: 20, mastered: 2 }));
    expect(d.quests.map((q) => q.progress)).toEqual([1, 0, 0, 5, 1, 3, 0]);
    advanceQuests(d, activity('review', { right: 3, total: 3 }));
    advanceQuests(d, activity('sprint', { right: 3, total: 3 }));
    advanceQuests(d, activity('rush', { right: 3, total: 3 }));
    expect(allQuestsDone(d)).toBe(true);
  });

  it('the gift grows with the streak, up to a week', () => {
    expect([0, 1, 2, 8, 30].map(chestCoins)).toEqual([25, 25, 30, 60, 60]);
  });

  it('seeded random numbers repeat for the same seed and stay between 0 and 1', () => {
    const a = seededRandom('abc');
    const b = seededRandom('abc');
    for (let i = 0; i < 100; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('shield power', () => {
  it('is how many of a level’s facts she knows fast', () => {
    const facts = levels[2].facts; // Doubles: 11 facts
    const stats = Object.fromEntries(facts.slice(0, 4).map((f) => [f.key, recordAnswer(undefined, true, 1500)]));
    expect(levelPower(facts, stats, 4000)).toEqual({ have: 4, need: 8 });
    stats[facts[4].key] = recordAnswer(undefined, true, 9000); // right but slow: not yet
    stats[facts[5].key] = recordAnswer(undefined, false, null); // missed: not yet
    expect(levelPower(facts, stats, 4000).have).toBe(4);
  });

  it('big levels are full after 28 different facts', () => {
    const big = TRACKS.find((t) => t.id === 'to-100')!.levels.find((l) => l.id === 'to100-03')!;
    expect(big.facts.length).toBeGreaterThan(200);
    const stats = Object.fromEntries(big.facts.slice(0, 60).map((f) => [f.key, recordAnswer(undefined, true, 1500)]));
    expect(levelPower(big.facts, stats, 4000)).toEqual({ have: 28, need: 28 });
  });
});

describe('earning in the app', () => {
  it('a practice round pays gems, moves quests, and counts new facts once', () => {
    const p = newProfile('Ava', '🦊');
    ensureDaily(p, today);
    const answers = right().slice(0, 10);
    const mastered = applyPractice(p, levels[0], answers, today);
    expect(mastered).toBe(10);
    const r = grant(p, activity('practice', { right: 10, total: 10, bestCombo: 10, comboHits: 8, fast: 10, mastered }), today);
    expect(r.coins).toBeGreaterThanOrEqual(10 + 8 + GEMS.perfectRound + 10 * GEMS.mastered);
    expect(p.coins).toBe(r.coins);
    expect(p.earned).toBe(r.coins);
    expect(p.counts.zaps).toBe(10);
    expect(p.counts.combo).toBe(10);
    // The same facts again: already mastered, nothing new to celebrate.
    expect(applyPractice(p, levels[0], answers, today)).toBe(0);
  });

  it('a fact she misses and relearns is not "new" again', () => {
    const p = newProfile('Ava', '🦊');
    const fact = levels[0].facts[0];
    const ok: AnswerResult = { fact, given: fact.answer, correct: true, ms: 1000 };
    expect(applyPractice(p, levels[0], [ok], today)).toBe(1);
    applyPractice(p, levels[0], [{ ...ok, given: 99, correct: false }], today);
    expect(applyPractice(p, levels[0], [ok, ok, ok], today)).toBe(0);
  });

  it('slow right answers do not master a fact', () => {
    const p = newProfile('Ava', '🦊');
    expect(applyPractice(p, levels[0], right(levels[0], 15000).slice(0, 5), today)).toBe(0);
  });

  it('the first pass of a level is flagged, later passes are not', () => {
    const p = newProfile('Ava', '🦊');
    const results = right().slice(0, 20);
    const rules = { questionCount: 20, timeSeconds: 120, maxMisses: 2 };
    const first = applyTestResult(p, levels[0], 0, results, scoreTest(results, rules), 50, today);
    expect(first).toMatchObject({ firstPass: true, newStars: 3 });
    expect(first.mastered).toBeGreaterThan(0);
    const again = applyTestResult(p, levels[0], 0, results, scoreTest(results, rules), 48, today);
    expect(again).toMatchObject({ firstPass: false, newStars: 0, mastered: 0, newBest: true });
  });

  it('finishing all three quests makes the gift ready; it opens once', () => {
    const p = newProfile('Ava', '🦊');
    const d = ensureDaily(p, today);
    expect(giftWaiting(p, today)).toBe(0);
    for (const q of d.quests) {
      q.goal = 1;
      q.kind = 'zap';
    }
    const before = p.coins;
    const r = grant(p, activity('practice', { right: 1, total: 1 }), today);
    expect(r.quests).toHaveLength(3);
    expect(r.giftReady).toBe(true);
    expect(p.coins - before).toBe(1 + 3 * GEMS.quest);
    expect(giftWaiting(p, today)).toBe(chestCoins(0));
    const coins = p.coins;
    expect(openGift(p, today)).toBe(chestCoins(0));
    expect(p.coins).toBe(coins + chestCoins(0));
    expect(openGift(p, today)).toBe(0);
    expect(p.counts.gifts).toBe(1);
    // Later rounds today don't make it "ready" again.
    expect(grant(p, activity('practice', { right: 1, total: 1 }), today).giftReady).toBe(false);
  });

  it('a new day brings new quests and a closed gift', () => {
    const p = newProfile('Ava', '🦊');
    const d = ensureDaily(p, today);
    d.quests.forEach((q) => ((q.done = true), (q.progress = q.goal)));
    expect(ensureDaily(p, today)).toBe(d);
    const next = ensureDaily(p, '2026-12-07');
    expect(next.day).toBe('2026-12-07');
    expect(next.quests.every((q) => !q.done)).toBe(true);
    expect(giftWaiting(p, '2026-12-07')).toBe(0);
  });

  it('shield power follows the level she is on', () => {
    const p = newProfile('Ava', '🦊');
    const need = Math.ceil(levels[0].facts.length * 0.7);
    expect(activePower(p)).toEqual({ have: 0, need });
    applyPractice(p, levels[0], right().slice(0, 3), today);
    expect(activePower(p).have).toBe(3);
  });

  it('the battle is locked until the shield is charged, and then stays open', () => {
    const p = newProfile('Ava', '🦊');
    const level = levels[0];
    const need = activePower(p).need;
    expect(battleOpen(p, level)).toBe(false);
    expect(openBattle(p, level)).toBe(false);
    expect(ensureDaily(p, today).quests.some((q) => q.kind === 'battle')).toBe(false);
    applyPractice(p, level, right().slice(0, need - 1), today);
    expect(battleOpen(p, level)).toBe(false);
    applyPractice(p, level, right().slice(0, need), today);
    expect(battleOpen(p, level)).toBe(true);
    // She has just earned it: celebrated once.
    expect(openBattle(p, level)).toBe(true);
    expect(openBattle(p, level)).toBe(false);
    // Losing her speed later does not lock it again.
    p.facts = {};
    expect(battleOpen(p, level)).toBe(true);
    expect(battleOpen(p, levels[1])).toBe(false);
  });

  it('a level she was already tested on is open, and a grown-up can open them all', () => {
    const p = newProfile('Ava', '🦊');
    p.stars[levels[0].id] = 1;
    expect(battleOpen(p, levels[0])).toBe(true);
    // Open because of her history, not just earned: nothing to celebrate.
    expect(openBattle(p, levels[0])).toBe(false);
    expect(battleOpen(p, levels[1])).toBe(false);
    p.settings.battleAlways = true;
    expect(battleOpen(p, levels[1])).toBe(true);
    expect(parseData(JSON.stringify({ version: 3, profiles: [p], activeId: p.id })).profiles[0].settings.battleAlways).toBe(true);
  });

  it('"always open" can be switched off again: only what she earned stays open', () => {
    const p = newProfile('Ava', '🦊');
    p.settings.battleAlways = true;
    // Home looks at the level while the box is ticked: nothing is remembered.
    expect(openBattle(p, levels[0])).toBe(false);
    expect(p.battles).toEqual({});
    p.settings.battleAlways = false;
    expect(battleOpen(p, levels[0])).toBe(false);
    // With the box ticked she charges the shield anyway: that is remembered, without the fanfare.
    p.settings.battleAlways = true;
    applyPractice(p, levels[0], right(), today);
    expect(openBattle(p, levels[0])).toBe(false);
    p.settings.battleAlways = false;
    p.facts = {};
    expect(battleOpen(p, levels[0])).toBe(true);
  });

  it('a demon that reaches her in rush is not a wrong answer', () => {
    const p = newProfile('Ava', '🦊');
    const level = levels[0];
    applyPractice(p, level, right(), today);
    const full = activePower(p);
    expect(full.have).toBe(full.need);
    // A rush always ends with three demons reaching her; a fact she typed wrong still counts.
    const reached: AnswerResult[] = level.facts.slice(0, 3).map((fact) => ({ fact, given: null, correct: false, ms: 4000 }));
    applyRush(p, level, [...right(level).slice(3, 8), ...reached], 5, 30, today);
    expect(Object.values(p.facts).filter((f) => f.recent.includes(false))).toHaveLength(0);
    applyRush(p, level, [{ fact: level.facts[0], given: 99, correct: false, ms: 900 }], 0, 5, today);
    expect(p.facts[level.facts[0].key].recent.at(-1)).toBe(false);
  });

  it('word problems get reading time before they count as slow', () => {
    const words = TRACKS.find((t) => t.id === 'words')!.levels[0];
    const p = newProfile('Ava', '🦊');
    const speed = p.settings.slowSeconds * 1000;
    // Nine seconds a story: slow for a bare fact, quick for a story read first.
    const stats = Object.fromEntries(words.facts.map((f) => [f.key, recordAnswer(undefined, true, 9000)]));
    const power = levelPower(words.facts, stats, speed);
    expect(power.have).toBe(power.need);
    const bare = levelPower(levels[0].facts, Object.fromEntries(levels[0].facts.map((f) => [f.key, recordAnswer(undefined, true, 9000)])), speed);
    expect(bare.have).toBe(0);
  });

  it('rush keeps a best score per level', () => {
    const p = newProfile('Ava', '🦊');
    const some = right().slice(0, 12);
    expect(applyRush(p, levels[0], some, 12, 40, today)).toMatchObject({ score: 12, prevBest: null, newBest: true });
    expect(applyRush(p, levels[0], some.slice(0, 5), 5, 20, today)).toMatchObject({ score: 5, prevBest: 12, newBest: false });
    expect(p.rushBest[levels[0].id]).toBe(12);
    expect(p.history.filter((h) => h.mode === 'rush')).toHaveLength(2);
  });

  it('clearing progress clears gems and items too, but keeps settings', () => {
    const p = newProfile('Ava', '🦊');
    p.coins = 99;
    p.owned.bow = 'x';
    p.wearing.hat = 'bow';
    p.settings.questionCount = 20;
    clearProgress(p);
    expect(p).toMatchObject({ coins: 0, earned: 0, owned: {}, wearing: {}, daily: null, counts: {} });
    expect(p.settings.questionCount).toBe(20);
  });
});

describe('saves from before gems', () => {
  const fast = { tries: 4, right: 4, recent: [true, true, true, true], avgMs: 2000 };
  const slow = { tries: 4, right: 4, recent: [true, true, true, true], avgMs: 12000 };
  const old = (extra: object) =>
    JSON.stringify({ version: 2, activeId: 'a', profiles: [{ id: 'a', name: 'Ava', avatar: '🦊', unlocked: { 'within-20': 3 }, ...extra }] });

  it('get a welcome gift for stars, photocards and fast facts, once', () => {
    const text = old({
      stars: { 'add-01': 3, 'add-02': 2 },
      stickers: { 'blast-off': 'x', 'first-star': 'x' },
      facts: { '1+1': fast, '2+1': fast, '9+8': slow },
      history: [{ at: 'x', levelId: 'add-01', mode: 'test', total: 20, correct: 20, seconds: 50, passed: true }],
    });
    const data = parseData(text);
    const p = data.profiles[0];
    const gift = welcomeGift(5, 2, 2);
    expect(gift).toBe(50 + 40 + 16 + 2);
    expect(p).toMatchObject({ coins: gift, earned: gift, welcome: gift });
    expect(data.version).toBe(4);
    // Facts she already knew are marked, so they aren't celebrated as new.
    expect(p.facts['1+1'].m).toBe(1);
    expect(p.facts['9+8'].m).toBeUndefined();
    // Loading the upgraded save again changes nothing.
    const again = parseData(JSON.stringify(data)).profiles[0];
    expect(again.coins).toBe(gift);
    expect(again.welcome).toBe(gift);
  });

  it('a player who never played gets no gift, and the gift has a ceiling', () => {
    expect(parseData(old({})).profiles[0]).toMatchObject({ coins: 0, welcome: undefined });
    expect(welcomeGift(87, 31, 400)).toBe(500);
  });

  it('new players start with no gems and nothing to announce', () => {
    expect(newProfile('Ava', '🦊')).toMatchObject({ coins: 0, earned: 0, welcome: undefined, owned: {}, wearing: {}, daily: null });
  });
});
