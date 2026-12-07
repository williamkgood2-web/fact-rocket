/**
 * The foes: silly-not-scary demons (Demon Hunter look) and space blobs (Rocket look).
 * Each species is a mix of parts (a body, horns, eyes, a mouth and extras) drawn as inline SVG,
 * so there is a whole cast to meet without downloading any pictures. Colors come from CSS
 * variables on the wrapper (--d-body, --d-horn, --d-glow), used by the .d-* rules in game.css.
 */

type Body = 'blob' | 'ghost' | 'round' | 'drop' | 'chonk' | 'tri' | 'spiky';
type Horns = 'curved' | 'stub' | 'ram' | 'uni' | 'antenna' | 'ears' | 'none';
type Eyes = 'two' | 'one' | 'three' | 'sleepy' | 'angry' | 'dot';
type Mouth = 'fangs' | 'open' | 'zig' | 'o' | 'tooth' | 'wavy';
type Extra = 'cheeks' | 'spots' | 'stripes' | 'wings' | 'tail' | 'crown' | 'feet';

export interface Species {
  id: string;
  name: string;
  body: Body;
  horns: Horns;
  eyes: Eyes;
  mouth: Mouth;
  extras?: Extra[];
  /** Body, horn (accent) and glow colors. */
  colors: [body: string, horn: string, glow: string];
  boss?: boolean;
}

// ---------- parts (all drawn in a 100 × 100 box) ----------

/** A bumpy ball: n soft spikes around a circle. */
function spikyPath(n: number, cx: number, cy: number, outer: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI * i) / n - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
}

const BODY: Record<Body, string> = {
  blob: '<path class="d-body" d="M50 22 C73 22 87 39 87 60 C87 68 90 75 95 81 C87 84 81 83 76 80 C70 89 60 93 50 93 C40 93 30 89 24 80 C19 83 13 84 5 81 C10 75 13 68 13 60 C13 39 27 22 50 22 Z"/>',
  ghost:
    '<path class="d-body" d="M50 20 C72 20 84 36 84 57 L84 91 C79 85 74 85 70 91 C66 96 60 96 56 91 C53 86 47 86 44 91 C40 96 34 96 30 91 C26 85 21 85 16 91 L16 57 C16 36 28 20 50 20 Z"/>',
  round: '<path class="d-body" d="M50 24 C74 24 90 40 90 60 C90 80 74 92 50 92 C26 92 10 80 10 60 C10 40 26 24 50 24 Z"/>',
  drop: '<path class="d-body" d="M50 12 C54 28 86 40 86 64 C86 82 70 93 50 93 C30 93 14 82 14 64 C14 40 46 28 50 12 Z"/>',
  chonk: '<rect class="d-body" x="13" y="27" width="74" height="66" rx="22"/>',
  tri: '<path class="d-body" d="M50 21 C58 21 64 29 70 41 L88 77 C92 87 86 93 76 93 L24 93 C14 93 8 87 12 77 L30 41 C36 29 42 21 50 21 Z"/>',
  spiky: `<path class="d-body" stroke-linejoin="round" d="${spikyPath(11, 50, 59, 41, 31)}"/>`,
};

const HORNS: Record<Horns, string> = {
  curved:
    '<path class="d-horn" d="M31 36 C24 25 22 14 27 5 C31 15 38 23 45 29 Z"/><path class="d-horn" d="M69 36 C76 25 78 14 73 5 C69 15 62 23 55 29 Z"/>',
  stub: '<path class="d-horn" d="M28 34 L24 13 L44 26 Z"/><path class="d-horn" d="M72 34 L76 13 L56 26 Z"/>',
  ram: '<path class="d-horn" d="M33 34 C15 36 8 20 19 11 C28 4 40 12 35 22 C32 16 25 17 24 22 C23 28 30 30 37 28 Z"/><path class="d-horn" d="M67 34 C85 36 92 20 81 11 C72 4 60 12 65 22 C68 16 75 17 76 22 C77 28 70 30 63 28 Z"/>',
  uni: '<path class="d-horn" d="M42 28 L50 2 L58 28 Z"/><path class="d-line" d="M46.5 16 L54.5 19 M44.5 22 L56.5 25"/>',
  antenna:
    '<path class="d-stalk" d="M39 28 Q36 16 30 9 M61 28 Q64 16 70 9"/><circle class="d-horn" cx="29" cy="8" r="5.5"/><circle class="d-horn" cx="71" cy="8" r="5.5"/>',
  ears: '<path class="d-body" d="M22 44 L17 12 L45 27 Z"/><path class="d-body" d="M78 44 L83 12 L55 27 Z"/><path class="d-horn" d="M24 34 L22 19 L36 27 Z"/><path class="d-horn" d="M76 34 L78 19 L64 27 Z"/>',
  none: '',
};

const eye = (cx: number, cy: number, rx: number, ry: number) =>
  `<ellipse class="d-eye" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/><circle class="d-pupil" cx="${cx + rx * 0.2}" cy="${cy + ry * 0.2}" r="${(rx * 0.5).toFixed(1)}"/><circle cx="${cx + rx * 0.45}" cy="${cy - ry * 0.2}" r="${(rx * 0.19).toFixed(1)}" fill="#fff"/>`;

const EYES: Record<Eyes, string> = {
  two: eye(38, 57, 8.5, 10) + eye(62, 57, 8.5, 10),
  one: eye(50, 54, 14, 15),
  three: eye(33, 58, 6.5, 7.5) + eye(50, 49, 7.5, 8.5) + eye(67, 58, 6.5, 7.5),
  sleepy:
    eye(38, 58, 8.5, 9) + eye(62, 58, 8.5, 9) + '<path class="d-lid" d="M28 57 Q38 44 48 57 Z M52 57 Q62 44 72 57 Z"/><path class="d-line" d="M28.5 57.5 L47.5 57.5 M52.5 57.5 L71.5 57.5"/>',
  angry: eye(38, 59, 8, 9) + eye(62, 59, 8, 9) + '<path class="d-line thick" d="M27 46 L46 52 M73 46 L54 52"/>',
  dot: '<circle class="d-pupil" cx="38" cy="57" r="4.6"/><circle class="d-pupil" cx="62" cy="57" r="4.6"/><circle cx="39.6" cy="55.4" r="1.5" fill="#fff"/><circle cx="63.6" cy="55.4" r="1.5" fill="#fff"/>',
};

const MOUTH: Record<Mouth, string> = {
  fangs: '<path class="d-mouth" d="M39 75 q11 9 22 0"/><path class="d-fang" d="M44 77.5 l3 6 3 -4.5z"/><path class="d-fang" d="M56 77.5 l-3 6 -3 -4.5z"/>',
  open: '<path class="d-maw" d="M38 73 Q50 70 62 73 Q61 88 50 88 Q39 88 38 73 Z"/><path class="d-tongue" d="M44 84 Q50 78 56 84 Q53 88 50 88 Q47 88 44 84 Z"/>',
  zig: '<path class="d-maw" d="M36 74 L64 74 Q62 86 50 86 Q38 86 36 74 Z"/><path class="d-fang" d="M38 74.5 l3.2 5 3.2 -5 3.2 5 3.2 -5 3.2 5 3.2 -5 3.2 5 3.2 -5z"/>',
  o: '<ellipse class="d-maw" cx="50" cy="78" rx="5" ry="6"/>',
  tooth: '<path class="d-mouth" d="M38 76 q12 7 24 0"/><path class="d-fang" d="M53 78.4 l1 -7 5.5 0 .4 5.2z"/>',
  wavy: '<path class="d-mouth" d="M37 78 q4.5 -5 9 0 t9 0 t9 0"/>',
};

const EXTRA: Record<Extra, string> = {
  cheeks: '<path class="d-mark" d="M21 63 q6 -9 13 -3 M79 63 q-6 -9 -13 -3"/>',
  spots: '<circle class="d-spot" cx="24" cy="50" r="4"/><circle class="d-spot" cx="78" cy="46" r="3"/><circle class="d-spot" cx="72" cy="80" r="4.5"/><circle class="d-spot" cx="30" cy="80" r="2.6"/>',
  stripes: '<path class="d-mark" d="M30 32 q20 -9 40 0 M22 42 q8 -5 13 -5 M78 42 q-8 -5 -13 -5"/>',
  wings:
    '<path class="d-horn back" d="M16 52 C2 40 -2 54 2 66 C6 60 9 62 11 68 C13 62 16 62 19 66 Z"/><path class="d-horn back" d="M84 52 C98 40 102 54 98 66 C94 60 91 62 89 68 C87 62 84 62 81 66 Z"/>',
  tail: '<path class="d-tail back" d="M80 82 C94 84 98 72 92 64"/><path class="d-horn back" d="M92 66 L86 58 L98 56 Z"/>',
  crown: '<path class="d-crown" d="M32 25 L29 4 L41 14 L50 0 L59 14 L71 4 L68 25 Z"/><circle cx="50" cy="16" r="3" fill="#ff4fae"/><circle cx="37" cy="18" r="2" fill="#4fe3ff"/><circle cx="63" cy="18" r="2" fill="#4fe3ff"/>',
  feet: '<ellipse class="d-body" cx="36" cy="92" rx="10" ry="5"/><ellipse class="d-body" cx="64" cy="92" rx="10" ry="5"/>',
};

/** A soft highlight on the top left and a shadow under the chin, so a body reads as round and not flat. */
const shine = (x: number, y: number, rx = 9, ry = 5) =>
  `<ellipse class="d-shine" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(-32 ${x} ${y})"/><circle class="d-shine" cx="${x + rx + 3}" cy="${y - ry - 1}" r="1.8"/>`;
const SHINE: Record<Body, string> = {
  blob: shine(33, 37) + '<path class="d-shade" d="M24 80 C30 89 40 93 50 93 C60 93 70 89 76 80 C68 85 60 87 50 87 C40 87 32 85 24 80 Z"/>',
  ghost: shine(33, 35) + '<path class="d-shade" d="M16 78 L16 91 C21 85 26 85 30 91 C34 96 40 96 44 91 C47 86 53 86 56 91 C60 96 66 96 70 91 C74 85 79 85 84 91 L84 78 C70 84 30 84 16 78 Z"/>',
  round: shine(31, 39) + '<path class="d-shade" d="M13 72 C20 86 34 92 50 92 C66 92 80 86 87 72 C78 82 66 86 50 86 C34 86 22 82 13 72 Z"/>',
  drop: shine(34, 50, 7, 4) + '<path class="d-shade" d="M16 74 C21 87 34 93 50 93 C66 93 79 87 84 74 C76 84 64 87 50 87 C36 87 24 84 16 74 Z"/>',
  chonk: shine(30, 38) + '<path class="d-shade" d="M13 74 L13 71 C13 85 22 93 35 93 L65 93 C78 93 87 85 87 71 L87 74 C84 83 76 87 65 87 L35 87 C24 87 16 83 13 74 Z"/>',
  tri: shine(42, 37, 6, 3.5) + '<path class="d-shade" d="M13 80 C10 88 15 93 24 93 L76 93 C85 93 90 88 87 80 C84 85 80 87 74 87 L26 87 C20 87 16 85 13 80 Z"/>',
  spiky: shine(36, 43, 7, 4),
};

/** Dizzy eyes shown for a moment when a foe is zapped. */
const KO = '<g class="d-ko"><path class="d-line thick" d="M31 51 L45 63 M45 51 L31 63 M55 51 L69 63 M69 51 L55 63"/></g>';

function svg(s: Species): string {
  const extras = s.extras ?? [];
  const back = extras.filter((e) => e === 'wings' || e === 'tail').map((e) => EXTRA[e]);
  const front = extras.filter((e) => e !== 'wings' && e !== 'tail' && e !== 'crown').map((e) => EXTRA[e]);
  // A crown sits where horns would be, so a crowned boss wears its horns a little lower and wider.
  const crown = extras.includes('crown') ? EXTRA.crown : '';
  return `<svg class="demon-svg" viewBox="-4 -4 108 104" aria-hidden="true" focusable="false">${back.join('')}${HORNS[s.horns]}${BODY[s.body]}${SHINE[s.body]}${front.join('')}<g class="d-face">${EYES[s.eyes]}</g>${KO}${MOUTH[s.mouth]}${crown}</svg>`;
}

/** A foe ready to put on the page: a .demon box carrying its colors, with the drawing inside. */
export function creature(s: Species, o: { golden?: boolean } = {}): HTMLElement {
  const el = document.createElement('div');
  el.className = `demon b-${s.body}${s.boss ? ' boss' : ''}${o.golden ? ' golden' : ''}`;
  el.dataset.species = s.id;
  const [body, horn, glow] = o.golden ? ['#ffc93a', '#fff3b0', '#ffe27a'] : s.colors;
  el.style.setProperty('--d-body', body);
  el.style.setProperty('--d-horn', horn);
  el.style.setProperty('--d-glow', glow);
  el.innerHTML = svg(s);
  return el;
}

// ---------- the cast ----------

const sp = (id: string, name: string, body: Body, horns: Horns, eyes: Eyes, mouth: Mouth, colors: Species['colors'], extras: Extra[] = [], boss = false): Species => ({
  id,
  name,
  body,
  horns,
  eyes,
  mouth,
  colors,
  extras,
  boss,
});

/** Demon Hunter look. */
export const DEMONS: Species[] = [
  sp('grumble', 'Grumble', 'blob', 'curved', 'two', 'fangs', ['#6b3fe0', '#ff4fae', '#ff8fd8'], ['cheeks']),
  sp('bloop', 'Bloop', 'round', 'stub', 'one', 'tooth', ['#2f62e8', '#4fe3ff', '#8ff0ff'], ['feet']),
  sp('wisp', 'Wisp', 'ghost', 'none', 'dot', 'o', ['#148c7a', '#ffd23f', '#9effd8'], ['cheeks']),
  sp('snaggle', 'Snaggle', 'chonk', 'ram', 'angry', 'zig', ['#a3238f', '#ffb03f', '#ffc2f0']),
  sp('zizz', 'Zizz', 'spiky', 'none', 'two', 'wavy', ['#d9480f', '#ffe066', '#ffc078']),
  sp('mopey', 'Mopey', 'drop', 'none', 'sleepy', 'wavy', ['#3b5bdb', '#b197fc', '#bac8ff'], ['spots']),
  sp('pokey', 'Pokey', 'tri', 'uni', 'two', 'open', ['#0b7285', '#ff8fd8', '#99e9f2'], ['stripes']),
  sp('flit', 'Flit', 'round', 'curved', 'dot', 'fangs', ['#862e9c', '#63e6be', '#e599f7'], ['wings']),
  sp('chomp', 'Chomp', 'chonk', 'stub', 'two', 'zig', ['#c2255c', '#ffd43b', '#ffa8c5'], ['spots']),
  sp('tricky', 'Tricky', 'blob', 'ears', 'three', 'tooth', ['#5f3dc4', '#ff922b', '#d0bfff'], ['tail']),
  sp('fuzzle', 'Fuzzle', 'spiky', 'curved', 'one', 'open', ['#2b8a3e', '#ff6b9d', '#b2f2bb']),
  sp('gloomy', 'Gloomy', 'ghost', 'ram', 'sleepy', 'o', ['#495057', '#74c0fc', '#ced4da'], ['stripes']),
];

export const DEMON_BOSSES: Species[] = [
  sp('big-grumble', 'Big Grumble', 'blob', 'curved', 'angry', 'zig', ['#7b2fe0', '#ff4fae', '#ff8fd8'], ['cheeks', 'crown', 'wings'], true),
  sp('queen-snaggle', 'Queen Snaggle', 'chonk', 'ram', 'three', 'fangs', ['#c2185b', '#ffd23f', '#ffa8c5'], ['crown', 'tail'], true),
  sp('king-chomp', 'King Chomp', 'round', 'stub', 'one', 'zig', ['#1c7ed6', '#ffd43b', '#a5d8ff'], ['crown', 'feet', 'spots'], true),
  sp('great-gloom', 'The Great Gloom', 'ghost', 'curved', 'angry', 'open', ['#343a60', '#b47cff', '#d0bfff'], ['crown', 'wings', 'stripes'], true),
];

/** Rocket look: friendly-looking space blobs. */
export const BLOBS: Species[] = [
  sp('gloop', 'Gloop', 'blob', 'antenna', 'two', 'tooth', ['#22a45d', '#ff8a3d', '#b2f2bb']),
  sp('zib', 'Zib', 'round', 'antenna', 'one', 'o', ['#3ba3f5', '#f5a524', '#a5d8ff'], ['feet']),
  sp('mimo', 'Mimo', 'drop', 'none', 'dot', 'wavy', ['#e5484d', '#ffd43b', '#ffc9c9'], ['spots']),
  sp('wobble', 'Wobble', 'chonk', 'antenna', 'three', 'open', ['#8a3ffc', '#3bd6c6', '#d0bfff']),
  sp('prickle', 'Prickle', 'spiky', 'none', 'two', 'tooth', ['#f08c00', '#5b3fd9', '#ffe066']),
  sp('nib', 'Nib', 'tri', 'antenna', 'dot', 'o', ['#0ca678', '#ff6b9d', '#96f2d7'], ['stripes']),
  sp('boo', 'Boo', 'ghost', 'none', 'sleepy', 'wavy', ['#4263eb', '#ffa94d', '#bac8ff'], ['cheeks']),
  sp('dotty', 'Dotty', 'round', 'ears', 'two', 'open', ['#d6336c', '#ffe066', '#fcc2d7'], ['spots', 'tail']),
];

export const BLOB_BOSSES: Species[] = [
  sp('mega-gloop', 'Mega Gloop', 'blob', 'antenna', 'three', 'zig', ['#1f9a55', '#ff8a3d', '#b2f2bb'], ['crown', 'spots'], true),
  sp('captain-zib', 'Captain Zib', 'round', 'antenna', 'one', 'zig', ['#1c7ed6', '#f5a524', '#a5d8ff'], ['crown', 'feet', 'wings'], true),
  sp('grand-prickle', 'Grand Prickle', 'spiky', 'none', 'angry', 'open', ['#e8590c', '#5b3fd9', '#ffe066'], ['crown'], true),
];

export interface Cast {
  foes: Species[];
  bosses: Species[];
}

export interface LevelCast {
  /** The kinds of foe she meets in practice and the games. */
  foes: Species[];
  /** Who she faces in the timed test: the leader of this level's foes, or a crowned boss on a boss level. */
  boss: Species;
  /** A boss level (the "mix" at the end of a group): its boss wears a crown. */
  bossLevel: boolean;
  /** The crowned bosses who lead the waves in Rush, in the order they turn up on this level. */
  raid: Species[];
}

/**
 * Who lives in a level: three kinds of foe, picked from the cast by the level's place on the path,
 * so each level brings one new kind and keeps two from the level before. The first of the three leads them.
 * Boss levels take the crowned bosses in turn (bossTurn counts boss levels across the whole app), and
 * Rush starts from a different boss on each level, so every boss can be met from anywhere.
 */
export function levelCast(cast: Cast, levelIndex: number, bossTurn: number, bossLevel: boolean): LevelCast {
  const pick = <T>(list: T[], from: number, n: number) => Array.from({ length: n }, (_, k) => list[(from + k) % list.length]);
  const foes = pick(cast.foes, levelIndex, 3);
  return {
    foes,
    boss: bossLevel ? cast.bosses[bossTurn % cast.bosses.length] : foes[0],
    bossLevel,
    raid: pick(cast.bosses, levelIndex, cast.bosses.length),
  };
}

export const speciesById = (id: string): Species | undefined => [...DEMONS, ...DEMON_BOSSES, ...BLOBS, ...BLOB_BOSSES].find((s) => s.id === id);
