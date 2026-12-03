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
} from './engine';
import { applyTestResult, newProfile, parseData, unlockedIndex } from './store';
import { TRACKS } from './skills';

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
    expect(factStatus(s, 3000)).toBe('fast');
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
