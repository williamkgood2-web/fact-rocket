/**
 * The curriculum. A track is an ordered list of levels; a level is a named pool of facts.
 * To grow the app (missing numbers, adding to 100, multiplication...), add a new Track here.
 */

export type Op = '+' | '-';

export interface Fact {
  a: number;
  b: number;
  op: Op;
  answer: number;
  /** Stable id used for progress stats, e.g. "8+5" or "13-5". */
  key: string;
}

export interface Level {
  id: string;
  group: string;
  name: string;
  /** A one-line strategy hint shown to the child. */
  tip: string;
  facts: Fact[];
}

export interface Track {
  id: string;
  name: string;
  levels: Level[];
}

export function makeFact(a: number, op: Op, b: number): Fact {
  return { a, b, op, answer: op === '+' ? a + b : a - b, key: `${a}${op}${b}` };
}

export function factText(f: Fact): string {
  return `${f.a} ${f.op === '-' ? '−' : '+'} ${f.b}`;
}

const nums = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/** Addition facts with both numbers 0–10. */
function additions(keep: (a: number, b: number) => boolean): Fact[] {
  const out: Fact[] = [];
  for (const a of nums(0, 10)) for (const b of nums(0, 10)) if (keep(a, b)) out.push(makeFact(a, '+', b));
  return out;
}

/** Subtraction facts from the same fact families: whole − part, where part and the answer are 0–10. */
function subtractions(keep: (whole: number, part: number) => boolean): Fact[] {
  const out: Fact[] = [];
  for (const part of nums(0, 10))
    for (const diff of nums(0, 10)) {
      const whole = part + diff;
      if (keep(whole, part)) out.push(makeFact(whole, '-', part));
    }
  return out;
}

const level = (id: string, group: string, name: string, tip: string, facts: Fact[]): Level => ({
  id,
  group,
  name,
  tip,
  facts,
});

export const TRACKS: Track[] = [
  {
    id: 'within-20',
    name: 'Add and subtract within 20',
    levels: [
      level('add-01', 'Addition', 'Plus 0 and 1', 'Plus 1 is the next counting number. Plus 0 changes nothing.', additions((a, b) => a <= 1 || b <= 1)),
      level('add-02', 'Addition', 'Plus 2', 'Start at the bigger number and hop two more.', additions((a, b) => a === 2 || b === 2)),
      level('add-03', 'Addition', 'Doubles', 'The same number twice, like 4 + 4.', additions((a, b) => a === b)),
      level('add-04', 'Addition', 'Make 10', 'Two numbers that fit together to make 10.', additions((a, b) => a + b === 10)),
      level('add-05', 'Addition', 'Plus 10', 'Adding 10 to a small number makes a teen number.', additions((a, b) => a === 10 || b === 10)),
      level('add-06', 'Addition', 'Doubles plus 1', 'Use a double you know, then add 1. 6 + 7 is 6 + 6 + 1.', additions((a, b) => Math.abs(a - b) === 1)),
      level('add-07', 'Addition', 'Plus 9', 'Add 10, then take 1 away. 9 + 6 is 16 − 1.', additions((a, b) => a === 9 || b === 9)),
      level('add-08', 'Addition', 'Sums to 10', 'All the facts that make 10 or less.', additions((a, b) => a + b <= 10)),
      level('add-09', 'Addition', 'Sums to 20', 'Make a 10 first, then add what is left.', additions((a, b) => a + b > 10)),
      level('add-10', 'Addition', 'Addition mix', 'Every addition fact up to 10 + 10.', additions(() => true)),
      level('sub-01', 'Subtraction', 'Minus 0 and 1', 'Minus 1 is the number before. Minus 0 changes nothing.', subtractions((_, p) => p <= 1)),
      level('sub-02', 'Subtraction', 'Minus 2', 'Count back two: hop, hop.', subtractions((_, p) => p === 2)),
      level('sub-03', 'Subtraction', 'Half of doubles', 'If 6 + 6 = 12, then 12 − 6 = 6.', subtractions((w, p) => w === 2 * p)),
      level('sub-04', 'Subtraction', 'Take from 10', 'Use your make-10 partners. 10 − 3 = 7 because 3 + 7 = 10.', subtractions((w) => w === 10)),
      level('sub-05', 'Subtraction', 'Minus 10', 'Take 10 away from a teen number and the ones are left.', subtractions((_, p) => p === 10)),
      level('sub-06', 'Subtraction', 'Minus 9', 'Take 10 away, then add 1 back. 15 − 9 is 5 + 1.', subtractions((_, p) => p === 9)),
      level('sub-07', 'Subtraction', 'Subtract within 10', 'Think addition: 8 − 3 is "3 plus what makes 8?"', subtractions((w) => w <= 10)),
      level('sub-08', 'Subtraction', 'Subtract within 20', 'Count up to 10, then on to the big number.', subtractions((w) => w > 10)),
      level('sub-09', 'Subtraction', 'Subtraction mix', 'Every subtraction fact within 20.', subtractions(() => true)),
      level('mix-01', 'Mixed', 'Add and subtract mix', 'Watch the sign! Plus or minus?', [...additions(() => true), ...subtractions(() => true)]),
    ],
  },
];

export function getTrack(id: string): Track {
  return TRACKS.find((t) => t.id === id) ?? TRACKS[0];
}
