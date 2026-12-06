/**
 * The rocket: the hero of the Rocket look, with the player's own buddy at the window.
 * Drawn from parts as inline SVG so it can be repainted in the workshop (paint, fins, trail, decal).
 */
import { heartPath, starPath } from './hero';

const INK = '#1f1b3a';

export const PAINTS = {
  white: ['#ffffff', '#e4dff7'],
  red: ['#ff5c5c', '#d9363c'],
  blue: ['#5fb2ff', '#2f7fe0'],
  green: ['#5fdc8f', '#1f9a55'],
  yellow: ['#ffe066', '#f5b524'],
  pink: ['#ff9fd0', '#f0288f'],
  purple: ['#b79bff', '#7a52f0'],
  teal: ['#6fe8d8', '#12a594'],
  night: ['#4a4470', '#1f1b3a'],
  gold: ['#fff3b0', '#ffb400'],
} as const;

export const FINS = {
  orange: '#ff8a3d',
  red: '#e5484d',
  blue: '#3ba3f5',
  green: '#22a45d',
  purple: '#5b3fd9',
  pink: '#ff5cb4',
  teal: '#12a594',
  gold: '#ffb400',
  night: '#2a2550',
} as const;

/** Flame colors, outside to inside. */
export const TRAILS = {
  fire: ['#ff8a3d', '#ffc53d', '#fff3b0'],
  plasma: ['#3ba3f5', '#8fe3ff', '#ffffff'],
  slime: ['#22a45d', '#9ff05a', '#f4ffd0'],
  berry: ['#f0288f', '#ff9fd0', '#ffffff'],
  royal: ['#5b3fd9', '#b79bff', '#ffffff'],
  rainbow: ['#ff5c7a', '#ffe066', '#4fb8ff'],
} as const;

export const DECALS = ['none', 'stripe', 'star', 'heart', 'bolt', 'dots', 'flames'] as const;

export interface RocketLook {
  paint: keyof typeof PAINTS;
  fins: keyof typeof FINS;
  trail: keyof typeof TRAILS;
  decal: (typeof DECALS)[number];
}

export const DEFAULT_ROCKET: RocketLook = { paint: 'white', fins: 'orange', trail: 'fire', decal: 'none' };

function decalArt(d: RocketLook['decal'], color: string): string {
  switch (d) {
    case 'stripe':
      return `<path d="M37.3 88 L82.7 88 L83.2 96 L36.8 96 Z" fill="${color}"/><path d="M36.7 100 L83.3 100 L83.4 104 L36.6 104 Z" fill="${color}"/>`;
    case 'star':
      return `<path d="${starPath(60, 98, 11, 4.6)}" fill="${color}"/>`;
    case 'heart':
      return `<path d="${heartPath(60, 98, 8)}" fill="${color}"/>`;
    case 'bolt':
      return `<path d="M64 84 L52 100 L59 100 L56 112 L68 95 L61 95 Z" fill="${color}"/>`;
    case 'dots':
      return `<circle cx="48" cy="92" r="4" fill="${color}"/><circle cx="62" cy="100" r="5" fill="${color}"/><circle cx="73" cy="90" r="3" fill="${color}"/><circle cx="50" cy="107" r="3" fill="${color}"/><circle cx="72" cy="108" r="4" fill="${color}"/>`;
    case 'flames':
      return `<path d="M37 118 C38 104 44 104 46 110 C48 98 56 98 58 108 C60 96 68 98 70 108 C72 100 80 102 83 118 Z" fill="${color}"/>`;
    default:
      return '';
  }
}

let serial = 0;

/**
 * SVG markup for a rocket. Upright by default (nose up); with side, it flies to the right
 * (for the battle stage) and the buddy at the window stays the right way up.
 */
export function rocketMarkup(look: RocketLook, buddy: string, o: { side?: boolean } = {}): string {
  const n = ++serial;
  const [light, dark] = PAINTS[look.paint] ?? PAINTS.white;
  const fin = FINS[look.fins] ?? FINS.orange;
  const [f1, f2, f3] = TRAILS[look.trail] ?? TRAILS.fire;
  const body = 'M60 6 C86 30 90 74 82 118 L38 118 C30 74 34 30 60 6 Z';
  const art = `
  <defs>
    <linearGradient id="rk${n}-body" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
    <clipPath id="rk${n}-clip"><path d="${body}"/></clipPath>
  </defs>
  <g class="rk-flame">
    <path d="M42 116 Q60 176 78 116 Z" fill="${f1}"/>
    <path d="M48 116 Q60 158 72 116 Z" fill="${f2}"/>
    <path d="M54 116 Q60 140 66 116 Z" fill="${f3}"/>
  </g>
  <path d="M40 82 L15 124 L45 114 Z" fill="${fin}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M80 82 L105 124 L75 114 Z" fill="${fin}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${body}" fill="url(#rk${n}-body)"/>
  <g clip-path="url(#rk${n}-clip)">
    <path d="M30 0 L90 0 L90 36 Q60 44 30 36 Z" fill="${fin}"/>
    ${decalArt(look.decal, fin)}
    <path d="M46 20 Q40 60 44 112" stroke="#ffffff" stroke-opacity=".55" stroke-width="5" fill="none" stroke-linecap="round"/>
  </g>
  <path d="${body}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
  <rect x="55" y="104" width="10" height="22" rx="5" fill="${fin}" stroke="${INK}" stroke-width="2.2"/>
  <circle cx="60" cy="64" r="18" fill="${fin}" stroke="${INK}" stroke-width="2.2"/>
  <circle cx="60" cy="64" r="13.5" fill="#cfe4ff" stroke="${INK}" stroke-width="1.6"/>
  <text x="60" y="64" font-size="19" text-anchor="middle" dominant-baseline="central"${o.side ? ' transform="rotate(-90 60 64)"' : ''}>${buddy}</text>
  <path d="M51 55 Q55 50 61 50" stroke="#ffffff" stroke-opacity=".8" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  return o.side
    ? `<svg class="rocket-svg side" viewBox="0 0 170 124" aria-hidden="true" focusable="false"><g transform="translate(170 2) rotate(90)">${art}</g></svg>`
    : `<svg class="rocket-svg" viewBox="0 0 120 170" aria-hidden="true" focusable="false">${art}</svg>`;
}
