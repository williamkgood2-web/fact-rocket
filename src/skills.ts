/**
 * The curriculum. A track is an ordered list of levels; a level is a named pool of facts.
 * To grow the app (division, money, time...), add a new Track here.
 */

export type Op = '+' | '-' | '×' | '÷';

export interface Fact {
  a: number;
  b: number;
  op: Op;
  answer: number;
  /** Stable id used for progress stats, e.g. "8+5" or "13-5". */
  key: string;
  /**
   * Missing-number problems ("47 = 40 + _"): the text before and after the blank.
   * a, op and b still describe the math (here 47 − 40), so hints and checking work as usual.
   */
  form?: { before: string; after: string };
  /** Word problems: the story shown (and read aloud) instead of the bare numbers. */
  story?: string;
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
  /** Short name for tabs and buttons. */
  short: string;
  levels: Level[];
}

export function makeFact(a: number, op: Op, b: number): Fact {
  const answer = op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : a / b;
  return { a, b, op, answer, key: `${a}${op}${b}` };
}

const SIGN: Record<Op, string> = { '+': '+', '-': '−', '×': '×', '÷': '÷' };

/** The problem as written, without "=": "8 + 5", or "47 = 40 + _" for a missing number. */
export function factText(f: Fact): string {
  if (f.form) return `${f.form.before} _ ${f.form.after}`.trim();
  return `${f.a} ${SIGN[f.op]} ${f.b}`;
}

/** The finished sentence: "8 + 5 = 13", or "47 = 40 + 7". */
export function factSolved(f: Fact): string {
  if (f.form) return `${f.form.before} ${f.answer} ${f.form.after}`.trim();
  return `${factText(f)} = ${f.answer}`;
}

/** How to say it out loud: "13 minus 5", "47 equals 40 plus what?", or the whole story. */
export function factSpeech(f: Fact): string {
  if (f.story) return f.story;
  const words: Record<string, string> = { '+': 'plus', '−': 'minus', '×': 'times', '÷': 'divided by', '=': 'equals', _: 'what' };
  if (f.form) return `${factText(f).replace(/[+−×÷=_]/g, (c) => ` ${words[c]} `).replace(/\s+/g, ' ').trim()}?`;
  return `${f.a} ${words[SIGN[f.op]]} ${f.b}`;
}

const nums = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const tens = (lo: number, hi: number) => nums(lo / 10, hi / 10).map((n) => n * 10);
const ones = (n: number) => n % 10;

/** Every a op b for a in as and b in bs. */
function pairs(as: number[], bs: number[], op: Op): Fact[] {
  return as.flatMap((a) => bs.map((b) => makeFact(a, op, b)));
}

/** Addition facts with both numbers 0–10. */
function additions(keep: (a: number, b: number) => boolean): Fact[] {
  return pairs(nums(0, 10), nums(0, 10), '+').filter((f) => keep(f.a, f.b));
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

/** Missing part of a two-digit number: "47 = 40 + _" (answer 7) or "47 = _ + 7" (answer 40). */
function missingPart(whole: number, known: number, knownFirst: boolean): Fact {
  const base = makeFact(whole, '-', known);
  return knownFirst
    ? { ...base, key: `${whole}=${known}+_`, form: { before: `${whole} = ${known} +`, after: '' } }
    : { ...base, key: `${whole}=_+${known}`, form: { before: `${whole} =`, after: `+ ${known}` } };
}

/** Times facts with both factors 0–10. */
function times(keep: (a: number, b: number) => boolean): Fact[] {
  return pairs(nums(0, 10), nums(0, 10), '×').filter((f) => keep(f.a, f.b));
}

// ---------- missing numbers within 20 ----------

/** "a + _ = c": the math is c − a. */
const missingSecond = (a: number, c: number): Fact => ({
  ...makeFact(c, '-', a),
  key: `${a}+_=${c}`,
  form: { before: `${a} +`, after: `= ${c}` },
});
/** "_ + b = c": the math is c − b. */
const missingFirst = (b: number, c: number): Fact => ({
  ...makeFact(c, '-', b),
  key: `_+${b}=${c}`,
  form: { before: '', after: `+ ${b} = ${c}` },
});
/** "w − _ = r": the math is w − r. */
const missingTakeAway = (w: number, r: number): Fact => ({
  ...makeFact(w, '-', r),
  key: `${w}-_=${r}`,
  form: { before: `${w} −`, after: `= ${r}` },
});
/** All a + b = c with both parts 0–10, built by make(a, b, c). */
const families = (keep: (a: number, b: number, c: number) => boolean, make: (a: number, b: number, c: number) => Fact) =>
  pairs(nums(0, 10), nums(0, 10), '+')
    .filter((f) => keep(f.a, f.b, f.answer))
    .map((f) => make(f.a, f.b, f.answer));

// ---------- school-style subtraction families ----------

/**
 * A "−(9 to 11) Families" sheet like the ones from school: every take-away that starts with
 * lo, lo + 1 or lo + 2 (parts and answers 0–10). Each sheet moves up by one starting number,
 * so they are stepping stones from Subtract within 10 to the Subtraction mix.
 */
function familySheet(lo: number): Level {
  const hi = lo + 2;
  const part = Math.ceil(hi / 2);
  return level(
    `f-${String(lo).padStart(2, '0')}`,
    'Subtraction',
    `−(${lo} to ${hi}) Families`,
    `Every take-away that starts with ${lo}, ${lo + 1} or ${hi}. Think addition: ${hi} − ${part} is "${part} plus what makes ${hi}?"`,
    subtractions((w) => w >= lo && w <= hi),
  );
}

// ---------- school-style addition families ----------

/** Ids of the addition family sheets start with this. */
const ADD_SHEET = 'fa-';
/** The addition family sheets joined the path later: see the version 4 upgrade in store.ts. */
export const isAddSheet = (levelId: string): boolean => levelId.startsWith(ADD_SHEET);

/**
 * A "+(8 to 11) Families" sheet like the ones from school: every pair of numbers that adds up
 * to lo … hi. A family is all the ways to make one sum, so the parts can be bigger than 10 here
 * (her paper sheet has 11 + 0 and 10 + 1), which the other addition levels never ask.
 */
function addFamilySheet(lo: number, hi: number): Level {
  const sums = nums(lo, hi);
  const list = `${sums.slice(0, -1).join(', ')} or ${hi}`;
  return level(
    `${ADD_SHEET}${String(lo).padStart(2, '0')}`,
    'Addition',
    `+(${lo} to ${hi}) Families`,
    `Every way to make ${list}. These are all plus: start at the bigger number and count on.`,
    sums.flatMap((sum) => nums(0, sum).map((a) => makeFact(a, '+', sum - a))),
  );
}

// ---------- word problems within 20 ----------

const NAMES = ['Leo', 'Ava', 'Sam', 'Maya', 'Noah', 'Zoe', 'Eli', 'Nora', 'Max', 'Ivy'];
type Noun = [one: string, many: string];
const count = (n: number, [one, many]: Noun) => `${n} ${n === 1 ? one : many}`;
/** Pick a story deterministically from the numbers, so a fact always shows the same story. */
const pick = <T,>(list: T[], a: number, b: number): T => list[(a * 7 + b * 3) % list.length];

const JOIN: ((a: number, b: number, who: string) => string)[] = [
  (a, b, who) => `${who} has ${count(a, ['shell', 'shells'])}. ${who} finds ${b} more. How many shells does ${who} have now?`,
  (a, b) => `There are ${count(a, ['duck', 'ducks'])} in the pond. ${b} more swim over. How many ducks are in the pond now?`,
  (a, b) => `You have ${count(a, ['sticker', 'stickers'])}. A friend gives you ${b} more. How many stickers do you have now?`,
  (a, b) => `${count(a, ['kid is', 'kids are'])} on the bus. ${b} more get on. How many kids are on the bus now?`,
];
const SEPARATE: ((a: number, b: number, who: string) => string)[] = [
  (a, b) => `There are ${count(a, ['bird', 'birds'])} on a fence. ${b} fly away. How many birds are left?`,
  (a, b, who) => `${who} has ${count(a, ['crayon', 'crayons'])} and gives ${b} to a friend. How many crayons does ${who} have left?`,
  (a, b) => `You baked ${count(a, ['cookie', 'cookies'])} and ate ${b}. How many cookies are left?`,
  (a, b) => `There are ${count(a, ['balloon', 'balloons'])}. ${b} pop. How many balloons are left?`,
];
const TOGETHER: ((a: number, b: number, who: string) => string)[] = [
  (a, b) => `A basket has ${a} red apples and ${b} green apples. How many apples are in the basket?`,
  (a, b) => `A garden has ${a} tulips and ${b} daisies. How many flowers are in the garden?`,
  (a, b, who) => `${who} read ${count(a, ['book', 'books'])} last week and ${count(b, ['book', 'books'])} this week. How many books is that in all?`,
  (a, b) => `There are ${a} cats and ${b} dogs at the pet shop. How many pets are there?`,
];
const COMPARE: ((a: number, b: number, who: string, other: string) => string)[] = [
  (a, b, who, other) => `${who} has ${count(a, ['sticker', 'stickers'])}. ${other} has ${count(b, ['sticker', 'stickers'])}. How many more stickers does ${who} have?`,
  (a, b) => `A red train has ${a} cars. A blue train has ${b} cars. How many more cars does the red train have?`,
  (a, b, who, other) => `${who} is ${a} years old. ${other} is ${b}. How many years older is ${who}?`,
];
const PART: ((a: number, b: number, who: string) => string)[] = [
  (a, b) => `There are ${a} fish in a tank. ${b} are orange and the rest are blue. How many fish are blue?`,
  (a, b, who) => `${who} needs ${a} beads to make a bracelet and has ${b}. How many more beads does ${who} need?`,
  (a, b) => `There are ${a} kids in the class. ${b} are girls. How many are boys?`,
];

function story(kind: string, a: number, op: '+' | '-', b: number, templates: ((a: number, b: number, who: string, other: string) => string)[]): Fact {
  const who = pick(NAMES, a, b);
  const other = NAMES[(NAMES.indexOf(who) + 3) % NAMES.length];
  return { ...makeFact(a, op, b), key: `w:${kind}:${a}${op}${b}`, story: pick(templates, a, b)(a, b, who, other) };
}

// ---------- division ----------

/** Division from the times tables: (d × q) ÷ d = q, with d 1–10 and q 1–10. */
function divisions(keep: (d: number, q: number) => boolean): Fact[] {
  return pairs(nums(1, 10), nums(1, 10), '×')
    .filter((f) => keep(f.b, f.a))
    .map((f) => makeFact(f.answer, '÷', f.b));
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
    short: 'Within 20',
    levels: [
      level('add-01', 'Addition', 'Plus 0 and 1', 'Plus 1 is the next counting number. Plus 0 changes nothing.', additions((a, b) => a <= 1 || b <= 1)),
      level('add-02', 'Addition', 'Plus 2', 'Start at the bigger number and hop two more.', additions((a, b) => a === 2 || b === 2)),
      level('add-03', 'Addition', 'Doubles', 'The same number twice, like 4 + 4.', additions((a, b) => a === b)),
      level('add-04', 'Addition', 'Make 10', 'Two numbers that fit together to make 10.', additions((a, b) => a + b === 10)),
      level('add-05', 'Addition', 'Plus 10', 'Adding 10 to a small number makes a teen number.', additions((a, b) => a === 10 || b === 10)),
      level('add-06', 'Addition', 'Doubles plus 1', 'Use a double you know, then add 1. 6 + 7 is 6 + 6 + 1.', additions((a, b) => Math.abs(a - b) === 1)),
      level('add-07', 'Addition', 'Plus 9', 'Add 10, then take 1 away. 9 + 6 is 16 − 1.', additions((a, b) => a === 9 || b === 9)),
      // The school's addition family sheets, +(0 to 3) up to +(16 to 18), each before the level that sums them up.
      addFamilySheet(0, 3),
      addFamilySheet(4, 7),
      addFamilySheet(8, 11),
      level('add-08', 'Addition', 'Sums to 10', 'All the facts that make 10 or less.', additions((a, b) => a + b <= 10)),
      addFamilySheet(12, 15),
      addFamilySheet(16, 18),
      level('add-09', 'Addition', 'Sums to 20', 'Make a 10 first, then add what is left.', additions((a, b) => a + b > 10)),
      level('add-10', 'Addition', 'Addition mix', 'Every addition fact up to 10 + 10.', additions(() => true)),
      level('sub-01', 'Subtraction', 'Minus 0 and 1', 'Minus 1 is the number before. Minus 0 changes nothing.', subtractions((_, p) => p <= 1)),
      level('sub-02', 'Subtraction', 'Minus 2', 'Count back two: hop, hop.', subtractions((_, p) => p === 2)),
      level('sub-03', 'Subtraction', 'Half of doubles', 'If 6 + 6 = 12, then 12 − 6 = 6.', subtractions((w, p) => w === 2 * p)),
      level('sub-04', 'Subtraction', 'Take from 10', 'Use your make-10 partners. 10 − 3 = 7 because 3 + 7 = 10.', subtractions((w) => w === 10)),
      level('sub-05', 'Subtraction', 'Minus 10', 'Take 10 away from a teen number and the ones are left.', subtractions((_, p) => p === 10)),
      level('sub-06', 'Subtraction', 'Minus 9', 'Take 10 away, then add 1 back. 15 − 9 is 5 + 1.', subtractions((_, p) => p === 9)),
      level('sub-07', 'Subtraction', 'Subtract within 10', 'Think addition: 8 − 3 is "3 plus what makes 8?"', subtractions((w) => w <= 10)),
      // The school's family sheets, −(9 to 11) up to −(18 to 20), cover every take-away within 20.
      ...nums(9, 18).map(familySheet),
      level('sub-09', 'Subtraction', 'Subtraction mix', 'Every subtraction fact within 20.', subtractions(() => true)),
      level('mix-01', 'Mixed', 'Add and subtract mix', 'Watch the sign! Plus or minus?', [...additions(() => true), ...subtractions(() => true)]),
    ],
  },
  {
    id: 'missing',
    name: 'Missing numbers within 20',
    short: 'Missing numbers',
    levels: [
      level('m-01', 'Missing numbers', 'Make 10', 'What goes with 3 to make 10? Think of your 10 partners.', families((_, __, c) => c === 10, (a, _, c) => missingSecond(a, c))),
      level('m-02', 'Missing numbers', 'Missing part to 10', 'Count up from the first number. 4 + _ = 7: 5, 6, 7. That is 3.', families((_, __, c) => c <= 10, (a, _, c) => missingSecond(a, c))),
      level('m-03', 'Missing numbers', 'Missing part to 20', 'Count up to 10, then on. 8 + _ = 13: 2 to make 10, 3 more. 5.', families((_, __, c) => c > 10, (a, _, c) => missingSecond(a, c))),
      level('m-04', 'Missing numbers', 'Missing first number', '_ + 4 = 9 is the same as 4 + _ = 9.', families(() => true, (_, b, c) => missingFirst(b, c))),
      level('m-05', 'Missing numbers', 'Missing take-away', '12 − _ = 5: how far is it from 5 up to 12?', families((_, b) => b > 0, (_, b, c) => missingTakeAway(c, b))),
      level('m-06', 'Missing numbers', 'Missing number mix', 'Read it carefully. Which number is hiding?', [
        ...families(() => true, (a, _, c) => missingSecond(a, c)),
        ...families(() => true, (_, b, c) => missingFirst(b, c)),
        ...families((_, b) => b > 0, (_, b, c) => missingTakeAway(c, b)),
      ]),
    ],
  },
  {
    id: 'words',
    name: 'Word problems within 20',
    short: 'Word problems',
    levels: [
      level('w-01', 'Word problems', 'Adding to', 'Something is added. The number gets bigger: add.',
        pairs(nums(2, 8), nums(2, 8), '+').filter((f) => f.answer <= 10).map((f) => story('join', f.a, '+', f.b, JOIN))),
      level('w-02', 'Word problems', 'Taking away', 'Some go away. The number gets smaller: take away.',
        pairs(nums(3, 10), nums(2, 8), '-').filter((f) => f.answer >= 1).map((f) => story('sep', f.a, '-', f.b, SEPARATE))),
      level('w-03', 'Word problems', 'Putting together', 'Two groups together: add them up.',
        pairs(nums(2, 10), nums(2, 10), '+').map((f) => story('tog', f.a, '+', f.b, TOGETHER))),
      level('w-04', 'Word problems', 'How many more?', 'Compare: take the smaller number from the bigger one.',
        pairs(nums(4, 20), nums(2, 18), '-').filter((f) => f.answer >= 1 && f.answer <= 10).map((f) => story('cmp', f.a, '-', f.b, COMPARE))),
      level('w-05', 'Word problems', 'Missing part', 'You know the total and one part. Take away to find the other part.',
        pairs(nums(6, 20), nums(2, 18), '-').filter((f) => f.answer >= 2 && f.answer <= 10).map((f) => story('part', f.a, '-', f.b, PART))),
      level('w-06', 'Word problems', 'Word problem mix', 'Picture the story. Is it getting bigger or smaller?', [
        ...pairs(nums(2, 10), nums(2, 10), '+').map((f) => story('join', f.a, '+', f.b, JOIN)),
        ...pairs(nums(4, 20), nums(2, 10), '-').filter((f) => f.answer >= 2 && f.answer <= 10).map((f) => story('sep', f.a, '-', f.b, SEPARATE)),
        ...pairs(nums(4, 20), nums(2, 18), '-').filter((f) => f.answer >= 1 && f.answer <= 10).map((f) => story('cmp', f.a, '-', f.b, COMPARE)),
      ]),
    ],
  },
  {
    id: 'to-100',
    name: 'Place value and adding to 100',
    short: 'To 100',
    levels: [
      level('pv-01', 'Place value', 'Tens and ones', '40 + 7 is 4 tens and 7 ones: 47.', pairs(tens(10, 90), nums(0, 9), '+')),
      level(
        'pv-02',
        'Place value',
        'Missing tens or ones',
        '47 is 40 and 7. Which part is missing?',
        nums(11, 99)
          .filter((n) => ones(n) !== 0)
          .flatMap((n) => [missingPart(n, n - ones(n), true), missingPart(n, ones(n), false)]),
      ),
      level('pv-03', 'Place value', '10 more, 10 less', 'Only the tens change. 10 more than 34 is 44.', [
        ...nums(10, 89).map((n) => makeFact(n, '+', 10)),
        ...nums(20, 99).map((n) => makeFact(n, '-', 10)),
      ]),
      level('pv-04', 'Place value', 'Add and subtract tens', '3 tens + 4 tens = 7 tens. So 30 + 40 = 70.', [
        ...pairs(tens(10, 90), tens(10, 90), '+').filter((f) => f.answer <= 100),
        ...pairs(tens(20, 100), tens(10, 90), '-').filter((f) => f.answer > 0),
      ]),
      level(
        'to100-01',
        'Adding to 100',
        'Add ones',
        'Add the ones. The tens stay the same. 34 + 5 = 39.',
        pairs(nums(11, 98), nums(1, 9), '+').filter((f) => ones(f.a) !== 0 && ones(f.a) + f.b <= 9),
      ),
      level('to100-02', 'Adding to 100', 'Add tens to a number', 'Add the tens. The ones stay the same. 34 + 20 = 54.', [
        ...pairs(nums(11, 89), tens(10, 80), '+').filter((f) => ones(f.a) !== 0 && f.answer < 100),
        ...pairs(nums(21, 99), tens(10, 80), '-').filter((f) => ones(f.a) !== 0 && f.answer >= 10),
      ]),
      level(
        'to100-03',
        'Adding to 100',
        'Add two-digit numbers',
        'Tens plus tens, then ones plus ones. 34 + 25 = 59.',
        pairs(nums(11, 88), nums(11, 88), '+').filter(
          (f) => ones(f.a) !== 0 && ones(f.b) !== 0 && ones(f.a) + ones(f.b) <= 9 && f.answer <= 99,
        ),
      ),
      level(
        'to100-04',
        'Adding to 100',
        'Make a new ten',
        'Fill up the ten first. 38 + 5 is 38 + 2 + 3 = 43.',
        pairs(nums(11, 98), nums(2, 89), '+').filter(
          (f) => ones(f.a) !== 0 && ones(f.b) !== 0 && ones(f.a) + ones(f.b) >= 10 && f.answer <= 100,
        ),
      ),
      level(
        'to100-05',
        'Adding to 100',
        'Subtract two-digit numbers',
        'Take away the tens, then the ones. 58 − 23 = 35.',
        pairs(nums(21, 99), nums(11, 89), '-').filter((f) => ones(f.b) !== 0 && ones(f.a) >= ones(f.b) && f.answer >= 10),
      ),
      level(
        'to100-06',
        'Adding to 100',
        'Break a ten',
        'Not enough ones? Break a ten into 10 ones. 52 − 17 = 35.',
        pairs(nums(21, 99), nums(2, 89), '-').filter((f) => ones(f.a) < ones(f.b) && f.answer > 0),
      ),
      level('to100-07', 'Adding to 100', 'Adding to 100 mix', 'Look at the ones first. Do you need a new ten?', [
        ...pairs(nums(11, 89), nums(2, 89), '+').filter((f) => ones(f.a) !== 0 && ones(f.b) !== 0 && f.answer <= 100),
        ...pairs(nums(21, 99), nums(2, 89), '-').filter((f) => ones(f.b) !== 0 && f.answer > 0),
      ]),
    ],
  },
  {
    id: 'times',
    name: 'Times tables',
    short: 'Times tables',
    levels: [
      level('x-01', 'Times tables', '×0 and ×1', 'Times 1 stays the same. Times 0 is always 0.', times((a, b) => a <= 1 || b <= 1)),
      level('x-02', 'Times tables', '×2', 'Times 2 is a double. 2 × 7 = 7 + 7.', times((a, b) => a === 2 || b === 2)),
      level('x-03', 'Times tables', '×10', 'Times 10: put a 0 on the end. 10 × 6 = 60.', times((a, b) => a === 10 || b === 10)),
      level('x-04', 'Times tables', '×5', 'Count by 5s. It always ends in 0 or 5.', times((a, b) => a === 5 || b === 5)),
      level('x-05', 'Times tables', '×3', 'Count by 3s: 3, 6, 9, 12…', times((a, b) => a === 3 || b === 3)),
      level('x-06', 'Times tables', '×4', 'Double it, then double again. 4 × 6 is 12 + 12.', times((a, b) => a === 4 || b === 4)),
      level('x-07', 'Times tables', 'Squares', 'The same number twice, like 7 × 7.', times((a, b) => a === b)),
      level('x-08', 'Times tables', '×6', '5 groups, then 1 more group. 6 × 7 = 35 + 7.', times((a, b) => a === 6 || b === 6)),
      level('x-09', 'Times tables', '×7', 'Use facts you know. 7 × 8 = 5 × 8 + 2 × 8.', times((a, b) => a === 7 || b === 7)),
      level('x-10', 'Times tables', '×8', 'Double, double, double. 8 × 3: 6, 12, 24.', times((a, b) => a === 8 || b === 8)),
      level('x-11', 'Times tables', '×9', '10 groups, take 1 group away. 9 × 6 = 60 − 6.', times((a, b) => a === 9 || b === 9)),
      level('x-12', 'Times tables', 'Times tables mix', 'Every times fact up to 10 × 10.', times(() => true)),
    ],
  },
  {
    id: 'divide',
    name: 'Division',
    short: 'Division',
    levels: [
      level('d-01', 'Division', '÷1 and ÷ itself', 'A number ÷ 1 stays the same. A number ÷ itself is 1.', divisions((d, q) => d === 1 || q === 1)),
      level('d-02', 'Division', '÷2', 'Split into 2 equal groups: half. 14 ÷ 2 = 7.', divisions((d) => d === 2)),
      level('d-03', 'Division', '÷10', 'Take the 0 off the end. 60 ÷ 10 = 6.', divisions((d) => d === 10)),
      level('d-04', 'Division', '÷5', 'Count by 5s until you reach the number. How many 5s?', divisions((d) => d === 5)),
      level('d-05', 'Division', '÷3', 'Think times: 3 × what = 18? So 18 ÷ 3 = 6.', divisions((d) => d === 3)),
      level('d-06', 'Division', '÷4', 'Half, then half again. 24 ÷ 4: 12, then 6.', divisions((d) => d === 4)),
      level('d-07', 'Division', '÷6', 'Think times: 6 × what = 42?', divisions((d) => d === 6)),
      level('d-08', 'Division', '÷7', 'Think times: 7 × what = 56?', divisions((d) => d === 7)),
      level('d-09', 'Division', '÷8', 'Half, half, half. 64 ÷ 8: 32, 16, 8.', divisions((d) => d === 8)),
      level('d-10', 'Division', '÷9', 'Think times: 9 × what = 54?', divisions((d) => d === 9)),
      level('d-11', 'Division', 'Division mix', 'Every division fact up to 100 ÷ 10.', divisions(() => true)),
    ],
  },
];

export const DEFAULT_TRACK = TRACKS[0].id;

export function getTrack(id: string): Track {
  return TRACKS.find((t) => t.id === id) ?? TRACKS[0];
}
