/**
 * The hunter: an original chibi character, drawn from parts as inline SVG so every player can
 * make her their own (skin, eyes, hair, outfit, weapon, headwear, wings). Nothing to download.
 * The shop (shop.ts) decides which parts a player owns; this file only knows how to draw them.
 */

const INK = '#140820';

export const SKINS = {
  rose: { face: '#ffe1d0', shade: '#f5c3ad', blush: '#ff7fb0', lip: '#8a1a44', mouth: '#b0204f' },
  peach: { face: '#f9d2a8', shade: '#e8b584', blush: '#ff7a8f', lip: '#8a1a44', mouth: '#b0204f' },
  honey: { face: '#e3b07c', shade: '#cc9460', blush: '#f0607a', lip: '#7a1638', mouth: '#a11c47' },
  bronze: { face: '#b97b4d', shade: '#9f6238', blush: '#e2566f', lip: '#5e1029', mouth: '#8e1a3f' },
  cocoa: { face: '#84502f', shade: '#6c3d20', blush: '#d34a68', lip: '#3d0a1c', mouth: '#7a1535' },
} as const;

/** Iris colors, top to bottom. */
export const EYES = {
  berry: ['#2a0c3c', '#6a1f7a', '#ff5cb4'],
  brown: ['#24100a', '#6b3a1a', '#d39a55'],
  ocean: ['#0b2545', '#1f5fa8', '#6fd3ff'],
  forest: ['#0c3320', '#1f8a54', '#9df0b8'],
  amber: ['#3b1f02', '#b06a08', '#ffd66b'],
  storm: ['#1c2230', '#56627a', '#c9d4e8'],
} as const;

/** Hair colors run from the roots (first) to the tips (last); streak is the highlight in the fringe. */
export const HAIR = {
  midnight: { stops: ['#24123a', '#3a1858', '#b81f78', '#ff5cb4'], streak: '#ff4fae', brow: '#24123a' },
  black: { stops: ['#15131c', '#1c1926', '#262233', '#343048'], streak: '#6b6790', brow: '#15131c' },
  brown: { stops: ['#3b2114', '#4d2c19', '#673d22', '#85532e'], streak: '#b9834f', brow: '#3b2114' },
  blonde: { stops: ['#c98f2b', '#e0ab45', '#f1c966', '#ffe7a0'], streak: '#fff3c9', brow: '#a8741d' },
  ginger: { stops: ['#8a2e0c', '#ad4218', '#d05f26', '#ee8a3c'], streak: '#ffb36b', brow: '#8a2e0c' },
  ocean: { stops: ['#0d1b4d', '#1b3fa0', '#2f8fe8', '#7fe4ff'], streak: '#8ff0ff', brow: '#0d1b4d' },
  mint: { stops: ['#0c3d3a', '#147a6b', '#2fc79a', '#b4ffd9'], streak: '#d6ffe9', brow: '#0c3d3a' },
  sunset: { stops: ['#4a1259', '#b81f78', '#ff7a45', '#ffd166'], streak: '#ffe27a', brow: '#4a1259' },
  lavender: { stops: ['#3a2a7a', '#6a4fd0', '#a78bfa', '#e3d5ff'], streak: '#ffffff', brow: '#3a2a7a' },
  cherry: { stops: ['#4d0a1c', '#a0122f', '#e02b4f', '#ff8fa3'], streak: '#ffd0d8', brow: '#4d0a1c' },
  silver: { stops: ['#6f7890', '#aeb7cc', '#dbe2f0', '#ffffff'], streak: '#ffffff', brow: '#59617a' },
  gold: { stops: ['#a86a00', '#e8a317', '#ffd23f', '#fff3b0'], streak: '#ffffff', brow: '#8a5700' },
  galaxy: { stops: ['#0b0630', '#3a1c8f', '#c13fd6', '#4fe3ff'], streak: '#ffe27a', brow: '#0b0630' },
  rainbow: { stops: ['#ff5cb4', '#ffb03f', '#46e39a', '#4fb8ff'], streak: '#ffffff', brow: '#b81f78' },
} as const;

export const OUTFITS = {
  stage: { jacket: '#1d1030', top: '#f0288f', skirt: '#1d1030', pleat: '#3a2466', legs: '#1d1030', boots: '#2c1748', trim: '#ff4fae', gold: '#ffd23f' },
  ocean: { jacket: '#12305e', top: '#35d6f6', skirt: '#12305e', pleat: '#2a5596', legs: '#0e2447', boots: '#1b3f7a', trim: '#8ff0ff', gold: '#ffe27a' },
  mint: { jacket: '#0f4d43', top: '#46e39a', skirt: '#0f4d43', pleat: '#1f7d6c', legs: '#0b3832', boots: '#17665a', trim: '#b6ffdd', gold: '#ffe27a' },
  sunshine: { jacket: '#fff1b8', top: '#ff9f1a', skirt: '#ffb03f', pleat: '#e88a12', legs: '#fff8de', boots: '#ff9f1a', trim: '#ff6b3d', gold: '#ffffff' },
  starlight: { jacket: '#f4f0ff', top: '#b47cff', skirt: '#f4f0ff', pleat: '#cdc2f2', legs: '#f4f0ff', boots: '#d9d0ff', trim: '#b47cff', gold: '#ffd23f' },
  shadow: { jacket: '#0e0e14', top: '#7b2fe0', skirt: '#0e0e14', pleat: '#2b2b3a', legs: '#0e0e14', boots: '#1b1b26', trim: '#b47cff', gold: '#c9cfe0' },
  cherry: { jacket: '#8a1030', top: '#ffffff', skirt: '#a3123c', pleat: '#6e0b24', legs: '#2a0812', boots: '#5c0b22', trim: '#ffd0dd', gold: '#ffd23f' },
  candy: { jacket: '#ff8fd0', top: '#fff3b0', skirt: '#4fe3ff', pleat: '#2fb8d6', legs: '#ffffff', boots: '#b47cff', trim: '#ffffff', gold: '#ffd23f' },
  royal: { jacket: '#3a1c8f', top: '#ffd23f', skirt: '#3a1c8f', pleat: '#5a3fc0', legs: '#24104f', boots: '#2a1470', trim: '#ffd23f', gold: '#fff3b0' },
} as const;

export const STYLES = ['long', 'bob', 'tails', 'buns', 'pony'] as const;
export const WEAPONS = ['glaive', 'sword', 'wand', 'stick', 'moon', 'mic'] as const;
export const HATS = ['none', 'bow', 'cat', 'bunny', 'stars', 'flower', 'phones', 'shades', 'halo', 'crown'] as const;
export const AURAS = ['none', 'sparkle', 'hearts', 'wings', 'flame', 'rainbow'] as const;

export interface HunterLook {
  skin: keyof typeof SKINS;
  eyes: keyof typeof EYES;
  hair: keyof typeof HAIR;
  style: (typeof STYLES)[number];
  outfit: keyof typeof OUTFITS;
  weapon: (typeof WEAPONS)[number];
  hat: (typeof HATS)[number];
  aura: (typeof AURAS)[number];
}

export const DEFAULT_HUNTER: HunterLook = {
  skin: 'rose',
  eyes: 'berry',
  hair: 'midnight',
  style: 'long',
  outfit: 'stage',
  weapon: 'glaive',
  hat: 'none',
  aura: 'none',
};

/** The color a weapon glows (its blade tip, and its slash in battle). */
export const WEAPON_GLOW: Record<HunterLook['weapon'], string> = {
  glaive: '#ff8fd8',
  sword: '#8ff0ff',
  wand: '#ffd23f',
  stick: '#ff8fd8',
  moon: '#ffe27a',
  mic: '#b47cff',
};

// ---------- small shape helpers ----------

/** A star with n points around (cx, cy). */
export function starPath(cx: number, cy: number, outer: number, inner: number, n = 5): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI * i) / n - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
}

/** A heart about 2·s wide, centered on (cx, cy). */
export function heartPath(cx: number, cy: number, s: number): string {
  const f = (n: number) => n.toFixed(1);
  return `M${f(cx)} ${f(cy + s * 0.9)} C${f(cx - s * 1.5)} ${f(cy - s * 0.1)} ${f(cx - s * 0.75)} ${f(cy - s * 1.25)} ${f(cx)} ${f(cy - s * 0.4)} C${f(cx + s * 0.75)} ${f(cy - s * 1.25)} ${f(cx + s * 1.5)} ${f(cy - s * 0.1)} ${f(cx)} ${f(cy + s * 0.9)} Z`;
}

const stroke = (w = 1.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;

// ---------- hair ----------

interface HairParts {
  /** Behind the body. */
  back: string;
  /** On top of the head, behind the fringe (buns). */
  top: string;
  /** In front of the fringe (hair ties). */
  front: string;
  /** How far down the side locks hang (y). */
  lock: number;
}

function hairParts(style: HunterLook['style'], fill: string, solid: string, tie: string): HairParts {
  const cap = `<path fill="${fill}" d="M70 14 C38 14 25 38 27 64 C28 76 31 84 38 90 C48 94 58 92 70 92 C82 92 92 94 102 90 C109 84 112 76 113 64 C115 38 102 14 70 14 Z"/>`;
  switch (style) {
    case 'bob':
      return {
        back: `<path fill="${fill}" d="M70 14 C38 14 24 38 25 66 C25 82 28 94 35 101 C46 106 58 102 70 102 C82 102 94 106 105 101 C112 94 115 82 115 66 C116 38 102 14 70 14 Z"/>`,
        top: '',
        front: '',
        lock: 90,
      };
    case 'tails':
      return {
        back: `${cap}
  <path fill="${fill}" ${stroke(1.2)} d="M35 34 C17 38 6 60 9 92 C11 114 17 130 26 142 C31 128 31 112 31 96 C31 78 35 62 43 50 Z"/>
  <path fill="${fill}" ${stroke(1.2)} d="M105 34 C123 38 134 60 131 92 C129 114 123 130 114 142 C109 128 109 112 109 96 C109 78 105 62 97 50 Z"/>`,
        top: '',
        front: `<circle cx="36" cy="40" r="5.5" fill="${tie}" ${stroke()}/><circle cx="104" cy="40" r="5.5" fill="${tie}" ${stroke()}/>`,
        lock: 96,
      };
    case 'buns':
      return {
        back: `<path fill="${fill}" d="M70 14 C38 14 25 38 27 64 C29 92 22 120 28 150 C42 158 56 152 70 154 C84 152 98 158 112 150 C118 120 111 92 113 64 C115 38 102 14 70 14 Z"/>`,
        top: `<circle cx="44" cy="15" r="13" fill="${solid}" ${stroke(1.4)}/><circle cx="96" cy="15" r="13" fill="${solid}" ${stroke(1.4)}/>
  <path d="M36 11 Q41 5 49 6 M88 11 Q93 5 101 6" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none" stroke-linecap="round"/>`,
        front: `<path d="M35 23 Q44 29 55 24 M85 24 Q96 29 105 23" stroke="${tie}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
        lock: 100,
      };
    case 'pony':
      return {
        back: `${cap}
  <path fill="${fill}" ${stroke(1.2)} d="M52 18 C38 2 18 10 13 34 C8 60 11 92 21 124 C28 108 30 90 31 72 C32 54 37 40 48 31 Z"/>`,
        top: '',
        front: `<path d="M41 27 Q47 19 55 19" stroke="${tie}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
        lock: 96,
      };
    default:
      return {
        back: `<path fill="${fill}" d="M70 14 C38 14 25 38 27 64 C29 92 22 120 28 150 C42 158 56 152 70 154 C84 152 98 158 112 150 C118 120 111 92 113 64 C115 38 102 14 70 14 Z"/>`,
        top: '',
        front: '',
        lock: 100,
      };
  }
}

// ---------- weapons (held in the right hand at 108.5, 114) ----------

function weaponArt(w: HunterLook['weapon'], blade: string, trim: string, gold: string): string {
  switch (w) {
    case 'sword':
      return `
    <path d="M108.5 14 L115.5 29 L114 100 L103 100 L101.5 29 Z" fill="${blade}" ${stroke(1.8)}/>
    <path d="M108.5 25 L108.5 96" stroke="#fff" stroke-opacity=".85" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M95 100 Q108.5 93 122 100 L122 106 Q108.5 100 95 106 Z" fill="${gold}" ${stroke()}/>
    <rect x="105.5" y="104" width="6" height="21" rx="2.5" fill="#3b2418" ${stroke()}/>
    <circle cx="108.5" cy="128" r="4.2" fill="${trim}" ${stroke()}/>`;
    case 'wand':
      return `
    <rect x="106.5" y="38" width="4" height="122" rx="2" fill="#ffffff" ${stroke(1.4)}/>
    <path d="M106.5 58 l4 4 M106.5 74 l4 4 M106.5 90 l4 4 M106.5 128 l4 4 M106.5 144 l4 4" stroke="${trim}" stroke-width="2"/>
    <path d="M106 40 C99 47 98 54 100 61 M111 40 C117 47 118 54 116 60" stroke="${trim}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path class="hg-blade" d="${starPath(108.5, 22, 17, 7.5)}" fill="${gold}" ${stroke(1.8)}/>
    <path d="${starPath(108.5, 22, 6.5, 2.8)}" fill="#fff" opacity=".9"/>`;
    case 'stick':
      // Tilted away from her face, so the glowing globe has room.
      return `
    <g transform="rotate(17 108.5 114)">
    <rect x="105" y="96" width="7" height="34" rx="3" fill="#f4f0ff" ${stroke()}/>
    <rect x="105" y="121" width="7" height="4" fill="${trim}"/>
    <path d="M100.5 97 L116.5 97 L114 88 L103 88 Z" fill="${gold}" ${stroke()}/>
    <circle class="hg-blade" cx="108.5" cy="72" r="16" fill="${trim}" fill-opacity=".3" stroke="#fff" stroke-width="2.2"/>
    <path d="${heartPath(108.5, 72.5, 7)}" fill="${trim}" stroke="#fff" stroke-width="1.2"/>
    <circle cx="101.5" cy="64.5" r="2.8" fill="#fff" opacity=".85"/>
    </g>`;
    case 'moon':
      return `
    <rect x="106" y="36" width="5" height="138" rx="2.5" fill="#2b2f6b" ${stroke()}/>
    <rect x="105" y="58" width="7" height="4" rx="1.5" fill="#dfe6ff"/>
    <rect x="105" y="150" width="7" height="4" rx="1.5" fill="#dfe6ff"/>
    <path class="hg-blade" d="M114 3.5 A17 17 0 1 0 124.5 27.8 A13 13 0 1 1 114 3.5 Z" fill="#ffe27a" ${stroke(1.8)}/>
    <path d="${starPath(119.5, 14, 5, 2.1)}" fill="#fff"/>`;
    case 'mic':
      return `
    <rect x="106.5" y="44" width="4" height="130" rx="2" fill="#c9cfe0" ${stroke(1.4)}/>
    <rect x="103.5" y="26" width="10" height="22" rx="3" fill="#2a2140" ${stroke()}/>
    <rect x="103.5" y="39" width="10" height="3.5" fill="${trim}"/>
    <circle class="hg-blade" cx="108.5" cy="19" r="10" fill="#dfe6ff" ${stroke(1.6)}/>
    <path d="M100 16 Q108.5 12.5 117 16 M99 22 Q108.5 18.5 118 22 M104.5 10 Q102.5 19 105 28 M112.5 10 Q114.5 19 112 28" stroke="#8d95b3" stroke-width="1" fill="none"/>
    <path d="${starPath(121, 6, 5, 2)}" fill="${gold}"/>`;
    default:
      return `
    <rect x="106" y="26" width="5" height="148" rx="2.5" fill="#3b2418" ${stroke()}/>
    <rect x="105" y="58" width="7" height="4" rx="1.5" fill="${gold}"/>
    <rect x="105" y="150" width="7" height="4" rx="1.5" fill="${gold}"/>
    <path class="hg-blade" d="M109 34 C104 22 107 8 121 1 C119 13 122 24 115 35 Z" fill="${blade}" ${stroke(1.8)}/>
    <path d="M104 33 L115 33 L113 39 L106 39 Z" fill="${gold}" ${stroke()}/>
    <path d="M108 39 C104 46 102 52 103 58 M110 39 C110 47 108 52 109 57" stroke="${trim}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  }
}

// ---------- headwear ----------

/** Drawn under the fringe (ears grow out of the hair) and over it (things that sit on top). */
function hatArt(hat: HunterLook['hat'], hairColor: string, trim: string): { under: string; over: string } {
  switch (hat) {
    case 'cat':
      return {
        under: `<path d="M37 36 L35 1 L63 18 Z" fill="${hairColor}" ${stroke()}/><path d="M41 27 L40 9 L55 18 Z" fill="#ff8fc7"/>
  <path d="M103 36 L105 1 L77 18 Z" fill="${hairColor}" ${stroke()}/><path d="M99 27 L100 9 L85 18 Z" fill="#ff8fc7"/>`,
        over: '',
      };
    case 'bunny':
      return {
        under: `<path d="M50 24 C39 6 40 -13 50 -13 C60 -13 61 6 59 24 Z" fill="#ffffff" ${stroke()}/><path d="M50.5 17 C45 5 46 -7 50.5 -7 C55 -7 55 5 54.5 17 Z" fill="#ffb3d1"/>
  <g transform="rotate(16 88 22)"><path d="M90 24 C101 6 100 -13 90 -13 C80 -13 79 6 81 24 Z" fill="#ffffff" ${stroke()}/><path d="M89.5 17 C95 5 94 -7 89.5 -7 C85 -7 85 5 85.5 17 Z" fill="#ffb3d1"/></g>`,
        over: '',
      };
    case 'bow':
      return {
        under: '',
        over: `<path d="M92 15 C83 3 71 6 72 16 C73 27 84 26 92 15 Z" fill="#ff4fae" ${stroke()}/><path d="M92 15 C101 3 113 6 112 16 C111 27 100 26 92 15 Z" fill="#ff4fae" ${stroke()}/>
  <path d="M77 13 Q82 15 86 15 M107 13 Q102 15 98 15" stroke="#fff" stroke-opacity=".6" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <circle cx="92" cy="15.5" r="4.4" fill="#ffd23f" ${stroke()}/>`,
      };
    case 'stars':
      return {
        under: '',
        over: `<path d="${starPath(49, 27, 7, 3)}" fill="#ffd23f" ${stroke(1.2)}/><path d="${starPath(60, 17, 5, 2.2)}" fill="#ffffff" ${stroke(1.2)}/><path d="${starPath(95, 25, 6, 2.6)}" fill="#ffd23f" ${stroke(1.2)}/>`,
      };
    case 'flower': {
      const petal = (dx: number, dy: number) => `<circle cx="${48 + dx}" cy="${24 + dy}" r="5.2" fill="#ffffff" ${stroke(1.2)}/>`;
      return {
        under: '',
        over: `${petal(0, -6.5)}${petal(6.2, -2)}${petal(3.8, 5.3)}${petal(-3.8, 5.3)}${petal(-6.2, -2)}<circle cx="48" cy="24" r="4" fill="#ffd23f" ${stroke(1.2)}/>`,
      };
    }
    case 'phones':
      return {
        under: '',
        over: `<path d="M36 56 C33 22 50 5 70 5 C90 5 107 22 104 56" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
  <path d="M36 56 C33 22 50 5 70 5 C90 5 107 22 104 56" fill="none" stroke="#f4f0ff" stroke-width="5" stroke-linecap="round"/>
  <rect x="28" y="46" width="14" height="27" rx="7" fill="#f4f0ff" ${stroke()}/><rect x="98" y="46" width="14" height="27" rx="7" fill="#f4f0ff" ${stroke()}/>
  <rect x="32" y="52" width="6" height="15" rx="3" fill="${trim}"/><rect x="102" y="52" width="6" height="15" rx="3" fill="${trim}"/>`,
      };
    case 'shades':
      return {
        under: '',
        over: `<path d="M66 60 Q70 57 74 60" stroke="#ff4fae" stroke-width="2.4" fill="none"/>
  <path d="${heartPath(55, 61, 9.5)}" fill="#ff4fae" fill-opacity=".5" stroke="#ff4fae" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="${heartPath(85, 61, 9.5)}" fill="#ff4fae" fill-opacity=".5" stroke="#ff4fae" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M48 56 l3 -3 M78 56 l3 -3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
      };
    case 'halo':
      return {
        under: '',
        over: `<ellipse cx="70" cy="1" rx="23" ry="6.5" fill="none" stroke="#ffd23f" stroke-width="4.5"/><ellipse cx="70" cy="1" rx="23" ry="6.5" fill="none" stroke="#fff8d6" stroke-width="1.6"/>`,
      };
    case 'crown':
      return {
        under: '',
        over: `<path d="M51 17 L47 -7 L60 4 L70 -11 L80 4 L93 -7 L89 17 Z" fill="#ffd23f" stroke="#a86a00" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M52.5 13 L87.5 13" stroke="#fff3b0" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="70" cy="4" r="3.4" fill="#ff4fae"/><circle cx="58.5" cy="8" r="2.2" fill="#4fe3ff"/><circle cx="81.5" cy="8" r="2.2" fill="#4fe3ff"/>`,
      };
    default:
      return { under: '', over: '' };
  }
}

// ---------- auras (behind everything) ----------

function auraArt(aura: HunterLook['aura']): string {
  const spark = (x: number, y: number, r: number, color: string, cls = '') => `<path class="em-spark ${cls}" d="${starPath(x, y, r, r * 0.36, 4)}" fill="${color}"/>`;
  switch (aura) {
    case 'sparkle':
      return `<g class="hg-aura">${spark(14, 30, 8, '#ffffff')}${spark(128, 52, 6.5, '#8ff3ff', 's2')}${spark(20, 112, 6, '#ffd23f', 's3')}${spark(126, 128, 8, '#ffffff', 's2')}${spark(8, 72, 4.5, '#ff8fd8', 's3')}${spark(132, 92, 4.5, '#ffd23f')}</g>`;
    case 'hearts': {
      const heart = (x: number, y: number, s: number, color: string, cls = '') => `<path class="em-spark ${cls}" d="${heartPath(x, y, s)}" fill="${color}"/>`;
      return `<g class="hg-aura">${heart(15, 34, 6.5, '#ff5cb4')}${heart(128, 56, 5.5, '#ff8fd8', 's2')}${heart(18, 116, 5, '#ffb3d9', 's3')}${heart(126, 126, 6.5, '#ff5cb4', 's2')}${heart(9, 76, 4, '#ffffff', 's3')}</g>`;
    }
    case 'wings':
      return `<g class="hg-aura hg-wings">
    <path d="M56 100 C30 70 6 62 2 84 C0 98 10 106 20 108 C10 114 10 128 22 132 C36 136 50 122 58 108 Z" fill="#c9f6ff" fill-opacity=".75" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M84 100 C110 70 134 62 138 84 C140 98 130 106 120 108 C130 114 130 128 118 132 C104 136 90 122 82 108 Z" fill="#c9f6ff" fill-opacity=".75" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M54 102 C36 86 20 80 10 86 M56 106 C42 112 30 120 24 128 M86 102 C104 86 120 80 130 86 M84 106 C98 112 110 120 116 128" stroke="#ffffff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/>
  </g>`;
    case 'flame':
      return `<g class="hg-aura hg-flame">
    <path d="M70 168 C36 168 12 130 14 88 C15 60 26 40 34 14 C40 26 46 30 52 22 C54 10 62 0 70 -12 C74 2 82 12 90 14 C94 8 96 2 98 -4 C108 22 125 44 126 88 C128 130 104 168 70 168 Z" fill="#ff4d1a" fill-opacity=".9"/>
    <path d="M70 162 C44 162 26 134 28 100 C29 78 38 60 46 40 C50 50 56 52 60 46 C62 34 66 26 70 14 C73 26 78 36 85 38 C88 34 90 30 92 24 C99 44 111 64 112 100 C114 134 96 162 70 162 Z" fill="#ff9f1a"/>
    <path d="M70 156 C50 156 38 136 40 110 C41 94 46 82 52 68 C55 74 59 76 62 72 C64 64 67 58 70 50 C73 58 76 64 80 66 C83 63 85 60 87 56 C92 70 99 86 100 110 C102 136 90 156 70 156 Z" fill="#ffe27a"/>
  </g>`;
    case 'rainbow': {
      const arc = (r: number, color: string) => `<path d="M${70 - r} 96 A${r} ${r} 0 0 1 ${70 + r} 96" fill="none" stroke="${color}" stroke-width="7"/>`;
      return `<g class="hg-aura" opacity=".9">${arc(66, '#ff5c7a')}${arc(59, '#ffb03f')}${arc(52, '#ffe66b')}${arc(45, '#46e39a')}${arc(38, '#4fb8ff')}${arc(31, '#b47cff')}</g>`;
    }
    default:
      return '';
  }
}

// ---------- the whole hunter ----------

let serial = 0;

/** SVG markup for a hunter. Pose "cool" stands ready with a little smile; "cheer" is eyes closed, fist up. */
export function hunterMarkup(look: HunterLook, pose: 'cool' | 'cheer' = 'cool'): string {
  const n = ++serial;
  const id = (name: string) => `hg${n}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const skin = SKINS[look.skin] ?? SKINS.rose;
  const iris = EYES[look.eyes] ?? EYES.berry;
  const hair = HAIR[look.hair] ?? HAIR.midnight;
  const o = OUTFITS[look.outfit] ?? OUTFITS.stage;
  const hp = hairParts(look.style, url('hair'), hair.stops[1], o.trim);
  const hat = hatArt(look.hat, hair.stops[1], o.trim);
  const glow = WEAPON_GLOW[look.weapon] ?? WEAPON_GLOW.glaive;
  const lockL = `M38 50 C32 ${50 + (hp.lock - 50) * 0.32} 33 ${50 + (hp.lock - 50) * 0.68} 40 ${hp.lock} C44 ${50 + (hp.lock - 50) * 0.76} 45 ${50 + (hp.lock - 50) * 0.44} 44 56 Z`;
  const lockR = `M102 50 C108 ${50 + (hp.lock - 50) * 0.32} 107 ${50 + (hp.lock - 50) * 0.68} 100 ${hp.lock} C96 ${50 + (hp.lock - 50) * 0.76} 95 ${50 + (hp.lock - 50) * 0.44} 96 56 Z`;

  return `
<svg class="hero-girl pose-${pose}" viewBox="0 -14 140 194" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="${id('hair')}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${hair.stops[0]}"/><stop offset=".5" stop-color="${hair.stops[1]}"/><stop offset=".8" stop-color="${hair.stops[2]}"/><stop offset="1" stop-color="${hair.stops[3]}"/>
    </linearGradient>
    <linearGradient id="${id('blade')}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#bdf6ff"/><stop offset="1" stop-color="${glow}"/>
    </linearGradient>
    <linearGradient id="${id('iris')}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${iris[0]}"/><stop offset=".6" stop-color="${iris[1]}"/><stop offset="1" stop-color="${iris[2]}"/>
    </linearGradient>
    <clipPath id="${id('eye-l')}"><path d="M44 61 C46 52 61 50 67 57 C67 66 52 71 44 61 Z"/></clipPath>
    <clipPath id="${id('eye-r')}"><path d="M96 61 C94 52 79 50 73 57 C73 66 88 71 96 61 Z"/></clipPath>
  </defs>
  ${auraArt(look.aura)}
  <g class="hg-hair-back">${hp.back}</g>

  <g class="hg-arm-r">${weaponArt(look.weapon, url('blade'), o.trim, o.gold)}
    <path d="M86 97 C94 100 101 106 106 113" stroke="${o.jacket}" stroke-width="9" stroke-linecap="round" fill="none"/>
    <path d="M100 108 L104 111" stroke="${o.trim}" stroke-width="9" stroke-linecap="butt" fill="none"/>
    <circle cx="108.5" cy="114" r="5.2" fill="${skin.face}" ${stroke()}/>
  </g>

  <rect x="58" y="134" width="9" height="28" rx="3" fill="${o.legs}"/>
  <rect x="73" y="134" width="9" height="28" rx="3" fill="${o.legs}"/>
  <path d="M55 158 h14 v8 a3 3 0 0 1 -3 3 h-11 z" fill="${o.boots}" ${stroke()}/>
  <path d="M71 158 h14 v11 h-11 a3 3 0 0 1 -3 -3 z" fill="${o.boots}" ${stroke()}/>
  <path d="M55 166 h14 M71 166 h14" stroke="${o.trim}" stroke-width="2.5"/>
  <path d="M58 147.5 h9 M73 147.5 h9" stroke="${o.trim}" stroke-width="2" opacity=".85"/>
  <path d="M57.5 160.5 v3 M73.5 160.5 v3" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".4"/>

  <path d="M54 122 L86 122 L92 140 L48 140 Z" fill="${o.skirt}" ${stroke()}/>
  <path d="M60 124 L57 140 M70 124 L70 140 M80 124 L83 140" stroke="${o.pleat}" stroke-width="1.5"/>
  <path d="M49.4 137 L90.6 137" stroke="${o.trim}" stroke-width="1.8" opacity=".9"/>

  <path d="M60 90 L80 90 L84 122 L56 122 Z" fill="${o.top}"/>
  <path d="M63 97 L77 97" stroke="${o.gold}" stroke-width="2" stroke-linecap="round"/>
  <path d="${starPath(70, 109, 5, 2.1)}" fill="${o.gold}" ${stroke(1)}/>
  <path d="M58 88 C50 90 46 96 47 104 L52 124 L62 124 L62 92 Z M82 88 C90 90 94 96 93 104 L88 124 L78 124 L78 92 Z" fill="${o.jacket}" ${stroke()}/>
  <path d="M62 92 L62 124 M78 92 L78 124" stroke="${o.trim}" stroke-width="2"/>
  <path d="M50.5 99 C50 95 52 92.5 55.5 91.2 M89.5 99 C90 95 88 92.5 84.5 91.2" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".28"/>
  <circle cx="57" cy="103" r="1.5" fill="${o.gold}"/><circle cx="57" cy="110" r="1.5" fill="${o.gold}"/><circle cx="83" cy="103" r="1.5" fill="${o.gold}"/><circle cx="83" cy="110" r="1.5" fill="${o.gold}"/>
  <rect x="54" y="120" width="32" height="5" rx="2" fill="${o.gold}" ${stroke(1.2)}/>
  <rect x="67" y="119" width="6" height="7" rx="1.5" fill="#fff8d6" ${stroke(1.2)}/>

  <g class="hg-arm-l">
    <path d="M54 97 C46 102 42 110 46 118" stroke="${o.jacket}" stroke-width="9" stroke-linecap="round" fill="none"/>
    <circle cx="48" cy="120" r="5.2" fill="${skin.face}" ${stroke()}/>
  </g>

  ${hp.top}
  <rect x="64" y="80" width="12" height="12" rx="4" fill="${skin.shade}"/>
  <path d="M40 55 C40 31 54 21 70 21 C86 21 100 31 100 55 C100 75 88 89 70 89 C52 89 40 75 40 55 Z" fill="${skin.face}" ${stroke(1.6)}/>
  <path d="M64.4 85.6 Q70 89.4 75.6 85.6" stroke="${o.trim}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <circle cx="70" cy="88.4" r="1.9" fill="${o.gold}" ${stroke(0.8)}/>
  <path d="M69.6 69.4 q1.3 1.3 0 2.4" stroke="${skin.shade}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <circle cx="41.5" cy="70" r="3.4" fill="none" stroke="${o.gold}" stroke-width="2"/>
  <circle cx="98.5" cy="70" r="3.4" fill="none" stroke="${o.gold}" stroke-width="2"/>
  ${hat.under}

  <ellipse cx="51" cy="72" rx="5" ry="2.6" fill="${skin.blush}" opacity=".45"/>
  <ellipse cx="89" cy="72" rx="5" ry="2.6" fill="${skin.blush}" opacity=".45"/>

  <g class="hg-eyes-cool">
    <path d="M44 61 C46 52 61 50 67 57 C67 66 52 71 44 61 Z" fill="#fff"/>
    <g clip-path="${url('eye-l')}">
      <ellipse cx="56.5" cy="61" rx="7" ry="8.4" fill="${url('iris')}"/>
      <circle cx="57" cy="61" r="2.8" fill="#14061f"/>
      <circle cx="59.5" cy="57.8" r="2.1" fill="#fff"/>
      <circle cx="54.6" cy="64.4" r="1" fill="#fff" opacity=".8"/>
    </g>
    <path d="M96 61 C94 52 79 50 73 57 C73 66 88 71 96 61 Z" fill="#fff"/>
    <g clip-path="${url('eye-r')}">
      <ellipse cx="83.5" cy="61" rx="7" ry="8.4" fill="${url('iris')}"/>
      <circle cx="83" cy="61" r="2.8" fill="#14061f"/>
      <circle cx="85.5" cy="57.8" r="2.1" fill="#fff"/>
      <circle cx="80.6" cy="64.4" r="1" fill="#fff" opacity=".8"/>
    </g>
    <path d="M42 60 C44 51 60 48 68 56" stroke="#14061f" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M43 59 L38.5 56.5" stroke="#14061f" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M98 60 C96 51 80 48 72 56" stroke="#14061f" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M97 59 L101.5 56.5" stroke="#14061f" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M49 66.6 Q55 69.4 62 66.4 M91 66.6 Q85 69.4 78 66.4" stroke="#14061f" stroke-width="1" fill="none" stroke-linecap="round" opacity=".45"/>
  </g>
  <g class="hg-eyes-happy">
    <path d="M47 62 C51 55 60 55 64 62" stroke="#14061f" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M76 62 C80 55 89 55 93 62" stroke="#14061f" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  </g>

  <path class="hg-mouth-cool" d="M65 77 Q70.5 79.5 76 75" stroke="${skin.lip}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path class="hg-mouth-happy" d="M63 75 Q70 85 77 75 Z" fill="${skin.mouth}" ${stroke(1.4)}/>

  <path fill="${url('hair')}" d="M37 57 C33 30 50 13 72 13 C93 13 106 28 103 55 C101 48 98 43 93 40 C93 43 92 45 89 46 C87 40 82 37 76 36 C75 40 72 42 68 43 C66 38 62 35 57 35 C54 40 47 46 37 57 Z" ${stroke(1.4)}/>
  <path d="M47 25 C55 20 62 23 63 34" stroke="${hair.streak}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>
  <path d="M80 18 C88 20 92 26 94 33" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".35"/>
  <path d="M46 34 C56 26.5 70 25 84 27.5" stroke="#ffffff" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".16"/>
  <path fill="${url('hair')}" d="${lockL}" ${stroke(1.2)}/>
  <path fill="${url('hair')}" d="${lockR}" ${stroke(1.2)}/>
  <path d="M48 47.5 Q54.5 44 61 45.5" stroke="${hair.brow}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M92 47.5 Q85.5 44 79 45.5" stroke="${hair.brow}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  ${hp.front}
  ${hat.over}

  <g class="hg-arm-up">
    <path d="M54 97 C42 94 33 84 30 68" stroke="${o.jacket}" stroke-width="9" stroke-linecap="round" fill="none"/>
    <path d="M31 73 L30 69" stroke="${o.trim}" stroke-width="9" fill="none"/>
    <circle cx="29.5" cy="62" r="5.6" fill="${skin.face}" ${stroke()}/>
    <path d="M18 50 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="${o.gold}"/>
  </g>
</svg>`;
}

function fromMarkup(markup: string): SVGElement {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild as SVGElement;
}

/** A hunter drawing, ready for the page. */
export const hunter = (look: HunterLook = DEFAULT_HUNTER, pose: 'cool' | 'cheer' = 'cool'): SVGElement => fromMarkup(hunterMarkup(look, pose));

// ---------- pets ----------

export const PETS = ['none', 'bunny', 'kitty', 'fox', 'dragon'] as const;
export type PetId = (typeof PETS)[number];

const petEye = (x: number, y: number, r = 2.7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#14061f"/><circle cx="${x + 0.9}" cy="${y - 0.9}" r="${(r * 0.36).toFixed(1)}" fill="#fff"/>`;
const blush = (y: number) => `<ellipse cx="19" cy="${y}" rx="3.4" ry="2.1" fill="#ff8fbf" opacity=".65"/><ellipse cx="41" cy="${y}" rx="3.4" ry="2.1" fill="#ff8fbf" opacity=".65"/>`;

const PET_ART: Record<Exclude<PetId, 'none'>, string> = {
  bunny: `
  <path d="M22 28 C15 12 17 2 22.5 2 C28 2 28.5 14 28 28 Z" fill="#fff" ${stroke()}/><path d="M22.8 23 C19.6 13 20.6 7 22.6 7 C24.8 7 25 14 25 23 Z" fill="#ffb3d1"/>
  <path d="M38 28 C45 12 43 2 37.5 2 C32 2 31.5 14 32 28 Z" fill="#fff" ${stroke()}/><path d="M37.2 23 C40.4 13 39.4 7 37.4 7 C35.2 7 35 14 35 23 Z" fill="#ffb3d1"/>
  <ellipse cx="30" cy="41" rx="18" ry="16" fill="#fff" ${stroke()}/>
  ${blush(46)}${petEye(23.5, 40)}${petEye(36.5, 40)}
  <path d="M28 45.5 Q30 48 32 45.5" stroke="${INK}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path d="M31 27.5 A4.2 4.2 0 1 0 34.2 34 A3.2 3.2 0 1 1 31 27.5 Z" fill="#ffd23f"/>`,
  kitty: `
  <path d="M47 51 C58 51 59 40 52 36" stroke="${INK}" stroke-width="7.5" fill="none" stroke-linecap="round"/><path d="M47 51 C58 51 59 40 52 36" stroke="#c9b6ff" stroke-width="4.5" fill="none" stroke-linecap="round"/>
  <path d="M14 31 L12.5 9 L29 22 Z" fill="#c9b6ff" ${stroke()}/><path d="M17 26 L16.3 14.5 L25 21.5 Z" fill="#ff9fc4"/>
  <path d="M46 31 L47.5 9 L31 22 Z" fill="#c9b6ff" ${stroke()}/><path d="M43 26 L43.7 14.5 L35 21.5 Z" fill="#ff9fc4"/>
  <ellipse cx="30" cy="41" rx="18" ry="16" fill="#c9b6ff" ${stroke()}/>
  ${blush(46.5)}${petEye(23.5, 40.5, 2.9)}${petEye(36.5, 40.5, 2.9)}
  <path d="M28.6 44.6 L31.4 44.6 L30 46.3 Z" fill="#ff6b9d"/>
  <path d="M30 46.3 Q27.6 49 25.6 47.2 M30 46.3 Q32.4 49 34.4 47.2" stroke="${INK}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  <path d="${starPath(30, 31, 4.6, 1.9)}" fill="#ffd23f"/>`,
  fox: `
  <path d="M43 53 C59 56 61 38 50 33 C52 42 48 46 41 46 Z" fill="#ff9a3d" ${stroke()}/><path d="M50 33 C55.5 36 57.5 41 56 46 C52.5 43 51 38 50 33 Z" fill="#fff"/>
  <path d="M14 31 L12 8 L29 22 Z" fill="#ff9a3d" ${stroke()}/><path d="M16.5 25 L15.4 13 L24.6 21 Z" fill="#5a2a0a"/>
  <path d="M46 31 L48 8 L31 22 Z" fill="#ff9a3d" ${stroke()}/><path d="M43.5 25 L44.6 13 L35.4 21 Z" fill="#5a2a0a"/>
  <ellipse cx="30" cy="41" rx="18" ry="16" fill="#ff9a3d" ${stroke()}/>
  <path d="M13.5 45 C18 43 24 45 30 50 C36 45 42 43 46.5 45 C44 53 37 56.3 30 56.3 C23 56.3 16 53 13.5 45 Z" fill="#fff"/>
  ${petEye(23.5, 39.5)}${petEye(36.5, 39.5)}
  <path d="M28.3 45.8 L31.7 45.8 L30 48 Z" fill="#14061f"/>`,
  dragon: `
  <path d="M14 39 C1 30 1 45 6 52 C9 47 12 47 15 49 Z" fill="#ff8fd8" ${stroke()}/><path d="M46 39 C59 30 59 45 54 52 C51 47 48 47 45 49 Z" fill="#ff8fd8" ${stroke()}/>
  <path d="M20.5 27 L18 14 L28 22 Z" fill="#ffe27a" ${stroke(1.2)}/><path d="M39.5 27 L42 14 L32 22 Z" fill="#ffe27a" ${stroke(1.2)}/>
  <ellipse cx="30" cy="41" rx="17.5" ry="16" fill="#3fd6c0" ${stroke()}/>
  <ellipse cx="30" cy="50" rx="10" ry="6.5" fill="#c9fff3"/>
  ${blush(43.5)}${petEye(23.5, 37.5)}${petEye(36.5, 37.5)}
  <circle cx="28.3" cy="42.3" r=".9" fill="#14061f"/><circle cx="31.7" cy="42.3" r=".9" fill="#14061f"/>
  <path d="M26.5 45 Q30 47.3 33.5 45" stroke="${INK}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`,
};

/** A little companion who floats beside the hunter. */
export function petMarkup(id: PetId): string {
  if (id === 'none' || !PET_ART[id]) return '';
  return `<svg class="pet-svg" viewBox="-2 -2 64 64" aria-hidden="true" focusable="false">${PET_ART[id]}</svg>`;
}
