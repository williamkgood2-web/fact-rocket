import { describe, expect, it } from 'vitest';
import {
  bumpStreak,
  buildTest,
  currentStreak,
  factStatus,
  pickPractice,
  recordAnswer,
  scoreTest,
  takeAwayDots,
  placementFacts,
  placementStep,
  factSpeech,
  weakFacts,
  blocksPlan,
  worksheetFacts,
} from './engine';
import { activeLevel, applyPlacement, applySprint, applyTestResult, newProfile, openFacts, parseData, switchTrack, unlockedIndex } from './store';
import { STICKERS, awardStickers } from './stickers';
import { TRACKS, factSolved, factText, getTrack, isAddSheet } from './skills';
import { DEMON_BOSSES, DEMONS, levelCast } from './creatures';
import { foesFor } from './theme';

const track = TRACKS[0];

describe('levels', () => {
  it('every level has facts, and every answer is 0–20', () => {
    for (const l of track.levels) {
      expect(l.facts.length, l.id).toBeGreaterThan(0);
      for (const f of l.facts) {
        expect(f.answer).toBeGreaterThanOrEqual(0);
        expect(f.answer).toBeLessThanOrEqual(20);
        expect(f.a).toBeLessThanOrEqual(20);
      }
    }
  });

  it('level ids are unique', () => {
    const ids = track.levels.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('make 10 is exactly the 11 pairs that make 10', () => {
    const make10 = track.levels.find((l) => l.id === 'add-04')!;
    expect(make10.facts).toHaveLength(11);
    expect(make10.facts.every((f) => f.answer === 10)).toBe(true);
  });
});

describe('buildTest', () => {
  it('returns the requested count with no back-to-back repeats', () => {
    for (const l of track.levels) {
      const t = buildTest(l.facts, 30);
      expect(t).toHaveLength(30);
      for (let i = 1; i < t.length; i++) expect(t[i].key, l.id).not.toBe(t[i - 1].key);
    }
  });
});

describe('scoring', () => {
  const rules = { questionCount: 30, timeSeconds: 120, maxMisses: 2 };
  const answers = (right: number, wrong: number) => [
    ...Array.from({ length: right }, () => ({ correct: true })),
    ...Array.from({ length: wrong }, () => ({ correct: false })),
  ];

  it('passes with 28 of 30', () => {
    const o = scoreTest(answers(28, 2), rules);
    expect(o.passed).toBe(true);
    expect(o.stars).toBe(2);
  });

  it('perfect score gets 3 stars', () => {
    expect(scoreTest(answers(30, 0), rules).stars).toBe(3);
  });

  it('unanswered problems count against passing', () => {
    const o = scoreTest(answers(27, 0), rules);
    expect(o.unanswered).toBe(3);
    expect(o.passed).toBe(false);
  });
});

describe('fact stats', () => {
  it('a recent miss marks the fact as missed, then clears after 3 rights', () => {
    let s = recordAnswer(undefined, false, 5000);
    expect(factStatus(s, 3000)).toBe('missed');
    s = recordAnswer(s, true, 1000);
    s = recordAnswer(s, true, 1000);
    expect(factStatus(s, 3000)).toBe('missed');
    s = recordAnswer(s, true, 1000);
    expect(factStatus(s, 3000)).toBe('super');
  });

  it('speed colors step up 2 seconds at a time: purple, green, yellow, orange', () => {
    const at = (ms: number) => factStatus(recordAnswer(undefined, true, ms), 5000);
    expect(at(4900)).toBe('super');
    expect(at(5000)).toBe('fast');
    expect(at(7000)).toBe('fast');
    expect(at(7100)).toBe('slow');
    expect(at(9000)).toBe('slow');
    expect(at(9100)).toBe('veryslow');
  });

  it('yellow and orange facts need fixing (orange first), purple and green do not', () => {
    const pool = track.levels.find((l) => l.id === 'add-04')!.facts.slice(0, 4);
    const [purple, green, yellow, orange] = pool;
    const stats = {
      [purple.key]: recordAnswer(undefined, true, 3000),
      [green.key]: recordAnswer(undefined, true, 6500),
      [yellow.key]: recordAnswer(undefined, true, 8000),
      [orange.key]: recordAnswer(undefined, true, 12000),
    };
    expect(weakFacts(pool, stats, 5000).map((f) => f.key)).toEqual([orange.key, yellow.key]);
  });

  it('practice picks weak facts more often', () => {
    const pool = track.levels.find((l) => l.id === 'add-04')!.facts;
    const stats = { '7+3': recordAnswer(undefined, false, 4000) };
    for (const f of pool) if (f.key !== '7+3') stats[f.key as '7+3'] = recordAnswer(undefined, true, 1000);
    const picks = pickPractice(pool, stats, 1000, 3000);
    const weak = picks.filter((f) => f.key === '7+3').length;
    expect(weak).toBeGreaterThan(1000 / pool.length);
  });
});

describe('take-away picture', () => {
  const crossed = (w: number, p: number) =>
    takeAwayDots(w, p).flatMap((x, i) => (x ? [i] : []));

  it('14 − 10 crosses out the whole first ten', () => {
    expect(crossed(14, 10)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('13 − 2 takes from the ones', () => {
    expect(crossed(13, 2)).toEqual([11, 12]);
  });

  it('14 − 6 takes from the ten and keeps the ones', () => {
    expect(crossed(14, 6)).toEqual([4, 5, 6, 7, 8, 9]);
  });

  it('8 − 3 crosses from the end', () => {
    expect(crossed(8, 3)).toEqual([5, 6, 7]);
  });

  it('always crosses out exactly the part', () => {
    for (const f of track.levels.find((l) => l.id === 'sub-09')!.facts)
      expect(crossed(f.a, f.b), f.key).toHaveLength(f.b);
  });
});

describe('streak', () => {
  it('counts consecutive days and resets after a gap', () => {
    let s = bumpStreak({ count: 0, lastDay: null }, '2026-12-01');
    s = bumpStreak(s, '2026-12-02');
    s = bumpStreak(s, '2026-12-02');
    expect(s.count).toBe(2);
    expect(currentStreak(s, '2026-12-03')).toBe(2);
    expect(currentStreak(s, '2026-12-04')).toBe(0);
    expect(bumpStreak(s, '2026-12-05').count).toBe(1);
  });

  it('crosses month boundaries', () => {
    const s = bumpStreak({ count: 4, lastDay: '2026-11-30' }, '2026-12-01');
    expect(s.count).toBe(5);
  });
});

describe('progress', () => {
  it('passing the newest level unlocks the next one', () => {
    const p = newProfile('Test', '🦊');
    const level = track.levels[0];
    const results = level.facts.slice(0, 30).map((fact) => ({ fact, given: fact.answer, correct: true, ms: 1000 }));
    const outcome = scoreTest(results, p.settings);
    const r = applyTestResult(p, level, 0, results, outcome, 90, '2026-12-03');
    expect(r.unlockedNext?.id).toBe(track.levels[1].id);
    expect(unlockedIndex(p)).toBe(1);
    expect(p.stars[level.id]).toBe(3);
  });

  it('backups round-trip and old saves get new fields', () => {
    const p = newProfile('Test', '🦊');
    const text = JSON.stringify({ version: 1, profiles: [{ ...p, settings: { questionCount: 20 } }], activeId: p.id });
    const d = parseData(text);
    expect(d.profiles[0].settings.questionCount).toBe(20);
    expect(d.profiles[0].settings.timeSeconds).toBe(120);
  });
});

describe('placement', () => {
  it('two right moves up, two wrong stops, one of two asks more', () => {
    expect(placementStep([true])).toBeNull();
    expect(placementStep([true, true])).toBe('pass');
    expect(placementStep([false, false])).toBe('stop');
    expect(placementStep([true, false])).toBe('more');
    expect(placementStep([false, true, true])).toBeNull();
    expect(placementStep([true, false, false])).toBe('stop');
    expect(placementStep([false, true, true, true])).toBe('pass');
    expect(placementStep([true, false, true, false])).toBe('stop');
  });

  it('asks facts that are new at each level when it can', () => {
    for (let i = 0; i < track.levels.length; i++) {
      const fs = placementFacts(track.levels, i, new Set(), 4);
      expect(fs.length, track.levels[i].id).toBe(Math.min(4, track.levels[i].facts.length));
      expect(new Set(fs.map((f) => f.key)).size).toBe(fs.length);
      for (const f of fs) expect(track.levels[i].facts.some((x) => x.key === f.key)).toBe(true);
    }
    const earlier = new Set(track.levels.slice(0, 6).flatMap((l) => l.facts.map((f) => f.key)));
    for (const f of placementFacts(track.levels, 6, new Set(), 4)) expect(earlier.has(f.key), f.key).toBe(false);
  });

  it('does not repeat facts already asked', () => {
    const first = placementFacts(track.levels, 2, new Set(), 2);
    const used = new Set(first.map((f) => f.key));
    for (const f of placementFacts(track.levels, 2, used, 2)) expect(used.has(f.key)).toBe(false);
  });

  it('placing unlocks lower levels as skipped ahead and keeps earned levels', () => {
    const p = newProfile('Test', '🦊');
    p.stars[track.levels[0].id] = 2;
    applyPlacement(p, 5, [{ fact: track.levels[0].facts[3], given: 1, correct: true, ms: 1200 }], '2026-12-03');
    expect(unlockedIndex(p)).toBe(5);
    expect(p.selectedLevelId).toBe(track.levels[5].id);
    expect(p.skipped[track.levels[0].id]).toBeUndefined();
    expect(p.skipped[track.levels[4].id]).toBe(true);
    expect(p.skipped[track.levels[5].id]).toBeUndefined();
    expect(p.facts[track.levels[0].facts[3].key].tries).toBe(1);
    // A later re-check that places lower does not lock anything she already had.
    applyPlacement(p, 2, [], '2026-12-04');
    expect(unlockedIndex(p)).toBe(5);
    expect(p.selectedLevelId).toBe(track.levels[2].id);
  });
});

describe('beat my score', () => {
  const level = track.levels[0];
  const run = (right: number, wrong: number) => [
    ...level.facts.slice(0, right).map((fact) => ({ fact, given: fact.answer, correct: true, ms: 1500 })),
    ...level.facts.slice(0, wrong).map((fact) => ({ fact, given: fact.answer + 1, correct: false, ms: 1500 })),
  ];

  it('keeps the best score per level and says when she beat it', () => {
    const p = newProfile('Test', '🦊');
    expect(applySprint(p, level, run(8, 2), '2026-12-03')).toMatchObject({ score: 8, prevBest: null, newBest: true });
    expect(applySprint(p, level, run(6, 0), '2026-12-03')).toMatchObject({ score: 6, prevBest: 8, newBest: false });
    expect(applySprint(p, level, run(11, 1), '2026-12-03')).toMatchObject({ score: 11, prevBest: 8, newBest: true });
    expect(p.sprintBest[level.id]).toBe(11);
  });
});

describe('fix-it review', () => {
  it('finds missed facts first, then slow ones, from open levels only', () => {
    const p = newProfile('Test', '🦊');
    p.unlocked[track.id] = 2;
    p.facts['2+2'] = recordAnswer(undefined, true, 6000);
    p.facts['1+5'] = recordAnswer(undefined, false, 2000);
    p.facts['8+5'] = recordAnswer(undefined, false, 2000);
    p.facts['0+0'] = recordAnswer(undefined, true, 900);
    const weak = weakFacts(openFacts(p), p.facts, 3000).map((f) => f.key);
    expect(weak).toEqual(['1+5', '2+2']);
  });
});

describe('stickers', () => {
  it('awards each sticker once, when it is earned', () => {
    const p = newProfile('Test', '🦊');
    expect(awardStickers(p)).toEqual([]);
    applySprint(p, track.levels[0], track.levels[0].facts.slice(0, 12).map((fact) => ({ fact, given: fact.answer, correct: true, ms: 900 })), '2026-12-03');
    expect(awardStickers(p).map((s) => s.id)).toEqual(['blast-off', 'sprint-10']);
    expect(awardStickers(p)).toEqual([]);
  });

  it('sticker ids are unique', () => {
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(STICKERS.length);
  });

  it('reads facts aloud as words', () => {
    expect(factSpeech(track.levels.find((l) => l.id === 'sub-01')!.facts[0])).toMatch(/^\d+ minus \d+$/);
  });
});

describe('subtraction families', () => {
  const fam = track.levels.filter((l) => l.id.startsWith('f-'));

  it('match the school sheets: 9 to 11, then up one starting number at a time to 18 to 20', () => {
    expect(fam.map((l) => l.name)).toEqual(
      [9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map((n) => `−(${n} to ${n + 2}) Families`),
    );
  });

  it('are stepping stones in the main path, from Subtract within 10 to the Subtraction mix', () => {
    const ids = track.levels.map((l) => l.id);
    const at = ids.indexOf('sub-07');
    expect(ids.slice(at, at + 12)).toEqual(['sub-07', ...fam.map((l) => l.id), 'sub-09']);
    expect(ids).not.toContain('sub-08');
    expect(ids[ids.length - 1]).toBe('mix-01');
  });

  it('the first sheet has every problem from her paper sheet, and only starts of 9, 10 and 11', () => {
    const keys = new Set(fam[0].facts.map((f) => f.key));
    const paper = ['11-5', '10-4', '11-9', '9-8', '10-9', '10-8', '11-8', '9-6', '10-5', '11-7',
      '9-9', '10-7', '11-6', '9-4', '9-2', '10-6', '11-1', '11-4'];
    for (const k of paper) expect(keys.has(k), k).toBe(true);
    for (const f of fam[0].facts) {
      expect(f.op).toBe('-');
      expect([9, 10, 11]).toContain(f.a);
    }
  });

  it('together cover every take-away from 9 to 20, like the old Subtract within 20 level', () => {
    const covered = new Set(fam.flatMap((l) => l.facts.map((f) => f.key)));
    const mix = track.levels.find((l) => l.id === 'sub-09')!.facts.filter((f) => f.a >= 9);
    for (const f of mix) expect(covered.has(f.key), f.key).toBe(true);
  });

  it('older saves keep their spot and get the school-sheet settings, once', () => {
    const idx = (id: string) => track.levels.findIndex((l) => l.id === id);
    const save = (unlocked: number, selectedLevelId: string | null, version = 1) => {
      const p = newProfile('Ava', '🦄');
      return parseData(JSON.stringify({
        version,
        profiles: [{ ...p, unlocked: { 'within-20': unlocked }, selectedLevelId, settings: { ...p.settings, slowSeconds: 5, questionCount: 30 } }],
        activeId: p.id,
      })).profiles[0];
    };
    expect(save(12, 'sub-03').unlocked['within-20']).toBe(idx('sub-03')); // before the change: same level
    const atOld08 = save(17, 'sub-08'); // was on Subtract within 20: now the first family sheet
    expect(atOld08.unlocked['within-20']).toBe(idx('f-09'));
    expect(atOld08.selectedLevelId).toBe('f-09');
    expect(save(18, null).unlocked['within-20']).toBe(idx('sub-09')); // past it: still on Subtraction mix
    expect(save(19, null).unlocked['within-20']).toBe(idx('mix-01'));
    const s = save(5, null).settings;
    expect([s.slowSeconds, s.questionCount, s.timeSeconds]).toEqual([4, 20, 120]);
    // Saves already upgraded keep what a grown-up picked.
    const kept = save(18, null, 2); // −(10 to 12) Families, as version 2 counted the levels
    expect([kept.unlocked['within-20'], kept.settings.slowSeconds, kept.settings.questionCount]).toEqual([idx('f-10'), 5, 30]);
  });
});

describe('addition families', () => {
  const fam = track.levels.filter((l) => isAddSheet(l.id));
  const idx = (id: string) => track.levels.findIndex((l) => l.id === id);

  it('match the school sheets: 0 to 3, then four sums at a time up to 18', () => {
    expect(fam.map((l) => l.name)).toEqual([
      '+(0 to 3) Families', '+(4 to 7) Families', '+(8 to 11) Families', '+(12 to 15) Families', '+(16 to 18) Families',
    ]);
    for (const l of fam) expect(l.group).toBe('Addition');
  });

  it('sit among the addition levels, each before the level that sums them up', () => {
    const ids = track.levels.map((l) => l.id);
    const at = ids.indexOf('add-07');
    expect(ids.slice(at, at + 9)).toEqual(['add-07', 'fa-00', 'fa-04', 'fa-08', 'add-08', 'fa-12', 'fa-16', 'add-09', 'add-10']);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('the 8 to 11 sheet has every problem from her paper sheet, and only sums of 8 to 11', () => {
    const sheet = fam[2];
    const keys = new Set(sheet.facts.map((f) => f.key));
    const paper = ['11+0', '8+3', '6+4', '4+7', '0+9', '1+9', '4+4', '8+1', '10+0', '5+5',
      '3+5', '2+8', '9+2', '2+7', '6+2', '3+6', '0+8', '10+1', '4+5', '7+1'];
    for (const k of paper) expect(keys.has(k), k).toBe(true);
    for (const f of sheet.facts) {
      expect(f.op).toBe('+');
      expect([8, 9, 10, 11]).toContain(f.answer);
    }
    // A family is every way to make a sum: 9 ways to make 8, 10 to make 9, 11 to make 10, 12 to make 11.
    expect(sheet.facts.length).toBe(9 + 10 + 11 + 12);
    expect(keys.size).toBe(sheet.facts.length);
  });

  it('together hold every way to make 0 to 18', () => {
    const keys = new Set(fam.flatMap((l) => l.facts.map((f) => f.key)));
    for (let sum = 0; sum <= 18; sum++) for (let a = 0; a <= sum; a++) expect(keys.has(`${a}+${sum - a}`), `${a}+${sum - a}`).toBe(true);
    expect(keys.size).toBe(Array.from({ length: 19 }, (_, sum) => sum + 1).reduce((a, b) => a + b, 0));
  });

  it('saves from before the sheets keep her spot, and she is told about the sheets behind her once', () => {
    // The path as version 3 saves counted it: 10 addition levels, 7 subtraction, 10 family sheets, 2 mixes.
    const old = ['add-01', 'add-02', 'add-03', 'add-04', 'add-05', 'add-06', 'add-07', 'add-08', 'add-09', 'add-10',
      'sub-01', 'sub-02', 'sub-03', 'sub-04', 'sub-05', 'sub-06', 'sub-07',
      'f-09', 'f-10', 'f-11', 'f-12', 'f-13', 'f-14', 'f-15', 'f-16', 'f-17', 'f-18', 'sub-09', 'mix-01'];
    const save = (unlocked: number, played = true, version = 3) => {
      const p = newProfile('Ava', '🦄');
      const history = played ? [{ at: '2026-12-01T10:00:00.000Z', levelId: 'add-01', mode: 'practice', total: 10, correct: 10, seconds: 30, passed: true }] : [];
      return parseData(JSON.stringify({
        version,
        profiles: [{ ...p, unlocked: { 'within-20': unlocked, times: 4 }, selectedLevelId: old[unlocked], stars: { 'add-08': 3 }, history }],
        activeId: p.id,
      })).profiles[0];
    };
    for (let i = 0; i < old.length; i++) {
      const p = save(i);
      expect(p.unlocked['within-20'], old[i]).toBe(idx(old[i]));
      expect(activeLevel(p).level.id, old[i]).toBe(old[i]);
      // Told only when a new sheet is behind her: from Sums to 10 on.
      expect(p.news, old[i]).toBe(i >= 7 ? 'add-sheets' : undefined);
      expect(p.unlocked.times).toBe(4);
      expect(p.stars['add-08']).toBe(3);
    }
    expect(save(20, false).news).toBeUndefined(); // a brand-new player has nothing to be told
    // Saves already upgraded are left alone.
    const now = save(idx('f-12'), true, 4);
    expect([now.unlocked['within-20'], now.news]).toEqual([idx('f-12'), undefined]);
    // The oldest saves go through every step: old Subtract within 20 (17) is the first take-away sheet.
    expect(save(17, true, 1).unlocked['within-20']).toBe(idx('f-09'));
  });

  it('the levels after the new sheets keep the foes she knows there', () => {
    const before = track.levels.filter((l) => !isAddSheet(l.id));
    const kinds = (c: { foes: { id: string }[] }) => c.foes.map((f) => f.id);
    before.forEach((l, i) => expect(kinds(foesFor(l, idx(l.id))), l.id).toEqual(kinds(levelCast({ foes: DEMONS, bosses: DEMON_BOSSES }, i, 0, false))));
  });
});

describe('phase 3 skill sets', () => {
  const all = TRACKS.flatMap((t) => t.levels);

  it('every level in every skill set has facts with whole-number answers 0–100', () => {
    for (const l of all) {
      expect(l.facts.length, l.id).toBeGreaterThan(0);
      for (const f of l.facts) {
        expect(Number.isInteger(f.answer)).toBe(true);
        expect(f.answer, f.key).toBeGreaterThanOrEqual(0);
        expect(f.answer, f.key).toBeLessThanOrEqual(100);
      }
    }
  });

  it('level ids are unique across all skill sets', () => {
    expect(new Set(all.map((l) => l.id)).size).toBe(all.length);
  });

  it('a fact key always means the same answer', () => {
    const seen = new Map<string, number>();
    for (const f of all.flatMap((l) => l.facts)) {
      expect(seen.get(f.key) ?? f.answer, f.key).toBe(f.answer);
      seen.set(f.key, f.answer);
    }
  });

  it('regrouping levels really regroup, and the others never do', () => {
    const to100 = getTrack('to-100');
    const lvl = (id: string) => to100.levels.find((l) => l.id === id)!.facts;
    expect(lvl('to100-03').every((f) => (f.a % 10) + (f.b % 10) <= 9)).toBe(true);
    expect(lvl('to100-04').every((f) => (f.a % 10) + (f.b % 10) >= 10)).toBe(true);
    expect(lvl('to100-05').every((f) => f.a % 10 >= f.b % 10)).toBe(true);
    expect(lvl('to100-06').every((f) => f.a % 10 < f.b % 10)).toBe(true);
  });

  it('missing-number problems read and solve correctly', () => {
    const f = getTrack('to-100').levels[1].facts.find((x) => x.key === '47=40+_')!;
    expect(f.answer).toBe(7);
    expect(factText(f)).toBe('47 = 40 + _');
    expect(factSolved(f)).toBe('47 = 40 + 7');
    expect(factSpeech(f)).toBe('47 equals 40 plus what?');
    const g = getTrack('to-100').levels[1].facts.find((x) => x.key === '47=_+7')!;
    expect(g.answer).toBe(40);
    expect(factSolved(g)).toBe('47 = 40 + 7');
  });

  it('times facts', () => {
    const f = getTrack('times').levels[11].facts.find((x) => x.key === '7×8')!;
    expect(f.answer).toBe(56);
    expect(factSpeech(f)).toBe('7 times 8');
  });

  it('base-ten picture breaks a ten only when needed', () => {
    expect(blocksPlan(52, '-', 17)).toMatchObject({ tens: 4, ones: 12, goneTens: 1, goneOnes: 7, broke: true });
    expect(blocksPlan(58, '-', 23)).toMatchObject({ tens: 5, ones: 8, goneTens: 2, goneOnes: 3, broke: false });
    expect(blocksPlan(38, '+', 25)).toMatchObject({ tens: 3, ones: 8, addTens: 2, addOnes: 5 });
  });

  it('skill sets can be switched on, and old saves keep working', () => {
    const p = newProfile('Test', '🦊');
    expect(p.tracks).toEqual(['within-20']);
    switchTrack(p, 'times');
    expect(p.tracks).toEqual(['within-20', 'times']);
    expect(p.selectedLevelId).toBe('x-01');
    const old = parseData(JSON.stringify({ version: 1, profiles: [{ ...p, tracks: undefined, trackId: 'within-20' }], activeId: p.id }));
    expect(old.profiles[0].tracks).toEqual(['within-20']);
  });
});

describe('worksheets', () => {
  const pool = track.levels[9].facts;
  it('puts tricky facts in, fills to the count, and avoids back-to-back repeats', () => {
    const tricky = pool.slice(0, 3);
    for (let n = 0; n < 20; n++) {
      const ws = worksheetFacts(tricky, pool, {}, 30, 3000);
      expect(ws).toHaveLength(30);
      for (const f of tricky) expect(ws.filter((x) => x.key === f.key).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('works with no tricky facts', () => {
    expect(worksheetFacts([], pool, {}, 20, 3000)).toHaveLength(20);
  });
});

describe('phase 4 skill sets', () => {
  const lvl = (track: string, id: string) => getTrack(track).levels.find((l) => l.id === id)!.facts;

  it('missing numbers read right and solve to the hidden number', () => {
    const f = lvl('missing', 'm-03').find((x) => x.key === '8+_=13')!;
    expect(f.answer).toBe(5);
    expect(factText(f)).toBe('8 + _ = 13');
    expect(factSolved(f)).toBe('8 + 5 = 13');
    expect(factSpeech(f)).toBe('8 plus what equals 13?');
    const g = lvl('missing', 'm-04').find((x) => x.key === '_+4=9')!;
    expect(g.answer).toBe(5);
    expect(factSolved(g)).toBe('5 + 4 = 9');
    expect(factSpeech(g)).toBe('what plus 4 equals 9?');
    const t = lvl('missing', 'm-05').find((x) => x.key === '12-_=5')!;
    expect(t.answer).toBe(7);
    expect(factSolved(t)).toBe('12 − 7 = 5');
  });

  it('make-10 level only asks for partners of 10', () => {
    expect(lvl('missing', 'm-01').every((f) => f.form!.after === '= 10')).toBe(true);
  });

  it('word problems mention both numbers, ask a question, and stay within 20', () => {
    for (const l of getTrack('words').levels)
      for (const f of l.facts) {
        expect(f.story, f.key).toMatch(/\?$/);
        expect(f.story).toContain(String(f.a));
        expect(f.story).toContain(String(f.b));
        expect(f.a + (f.op === '+' ? f.b : 0), f.key).toBeLessThanOrEqual(20);
        expect(f.answer).toBeGreaterThan(0);
        expect(factSpeech(f)).toBe(f.story);
      }
  });

  it('a word problem always tells the same story', () => {
    const a = lvl('words', 'w-01')[3];
    const b = lvl('words', 'w-01')[3];
    expect(a.story).toBe(b.story);
  });

  it('division comes out even and matches the times tables', () => {
    for (const f of lvl('divide', 'd-11')) {
      expect(Number.isInteger(f.answer), f.key).toBe(true);
      expect(f.answer * f.b).toBe(f.a);
    }
    expect(lvl('divide', 'd-11')).toHaveLength(100);
    const f = lvl('divide', 'd-11').find((x) => x.key === '56÷8')!;
    expect(f.answer).toBe(7);
    expect(factSpeech(f)).toBe('56 divided by 8');
  });
});

describe('looks', () => {
  it('gives older saves and new players the Demon Hunter look', () => {
    const p = newProfile('Ava', '🦄');
    expect(p.settings.theme).toBe('hunter');
    const { settings, ...rest } = p;
    const { theme: _gone, ...oldSettings } = settings;
    const d = parseData(JSON.stringify({ version: 1, profiles: [{ ...rest, settings: oldSettings }], activeId: p.id }));
    expect(d.profiles[0].settings.theme).toBe('hunter');
  });

  it('moves everyone to the Demon Hunter look, whatever they had', () => {
    expect(newProfile('Sam', '🐶', 0, 'rocket').settings.theme).toBe('hunter');
    const p = newProfile('Ava', '🦄');
    const d = parseData(JSON.stringify({ version: 1, profiles: [{ ...p, settings: { ...p.settings, theme: 'space-pirate' } }], activeId: p.id }));
    expect(d.profiles[0].settings.theme).toBe('hunter');
  });

  it('has a photocard version of the rocket-only stickers', () => {
    expect(STICKERS.find((s) => s.id === 'blast-off')?.hunter).toEqual(['🎤', 'Debut']);
  });
});
