/**
 * Drawings for the Demon Hunter look, as inline SVG (nothing to download, works offline).
 * Colors come from CSS classes in theme-hunter.css, so demons can come in several colors.
 */

const EMBLEM = `
<svg class="emblem" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="em-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff6c4"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff9f1a"/>
    </linearGradient>
    <radialGradient id="em-core" cx=".5" cy=".42" r=".6">
      <stop offset="0" stop-color="#ff7cc8"/><stop offset=".55" stop-color="#7b2fe0"/><stop offset="1" stop-color="#26105a"/>
    </radialGradient>
    <linearGradient id="em-blade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#c9f6ff"/><stop offset="1" stop-color="#4fd8f7"/>
    </linearGradient>
  </defs>
  <circle class="em-glow" cx="60" cy="58" r="46"/>
  <circle cx="60" cy="58" r="42" fill="url(#em-core)"/>
  <circle cx="60" cy="58" r="42" fill="none" stroke="url(#em-gold)" stroke-width="6"/>
  <circle cx="60" cy="58" r="34" fill="none" stroke="#ffd23f" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="3 5"/>
  <path d="M60 6 L68 22 L66 80 L54 80 L52 22 Z" fill="url(#em-blade)" stroke="#1a0b3d" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M60 16 L60 76" stroke="#ffffff" stroke-opacity=".8" stroke-width="2"/>
  <rect x="38" y="78" width="44" height="8" rx="4" fill="url(#em-gold)" stroke="#1a0b3d" stroke-width="2.5"/>
  <rect x="55" y="86" width="10" height="20" rx="4" fill="#f0288f" stroke="#1a0b3d" stroke-width="2.5"/>
  <circle cx="60" cy="110" r="6" fill="url(#em-gold)" stroke="#1a0b3d" stroke-width="2.5"/>
  <path class="em-spark" d="M22 26 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="#ffffff"/>
  <path class="em-spark s2" d="M98 74 l2.4 6 6 2.4 -6 2.4 -2.4 6 -2.4 -6 -6 -2.4 6 -2.4z" fill="#8ff3ff"/>
  <path class="em-spark s3" d="M96 20 l1.8 4.5 4.5 1.8 -4.5 1.8 -1.8 4.5 -1.8 -4.5 -4.5 -1.8 4.5 -1.8z" fill="#ffd23f"/>
</svg>`;

const DEMON = `
<svg class="demon-svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
  <path class="d-horn" d="M31 36 C24 25 22 14 27 5 C31 15 38 23 45 29 Z"/>
  <path class="d-horn" d="M69 36 C76 25 78 14 73 5 C69 15 62 23 55 29 Z"/>
  <path class="d-body" d="M50 22 C73 22 87 39 87 60 C87 68 90 75 95 81 C87 84 81 83 76 80 C70 89 60 93 50 93 C40 93 30 89 24 80 C19 83 13 84 5 81 C10 75 13 68 13 60 C13 39 27 22 50 22 Z"/>
  <path class="d-mark" d="M21 63 q6 -9 13 -3 M79 63 q-6 -9 -13 -3 M43 35 q7 6 14 0"/>
  <ellipse class="d-eye" cx="38" cy="57" rx="8.5" ry="10"/>
  <ellipse class="d-eye" cx="62" cy="57" rx="8.5" ry="10"/>
  <circle class="d-pupil" cx="40" cy="59" r="4.2"/>
  <circle class="d-pupil" cx="60" cy="59" r="4.2"/>
  <circle cx="42" cy="55" r="1.6" fill="#fff"/>
  <circle cx="62" cy="55" r="1.6" fill="#fff"/>
  <path class="d-mouth" d="M39 75 q11 9 22 0"/>
  <path class="d-fang" d="M44 77.5 l3 6 3 -4.5z"/>
  <path class="d-fang" d="M56 77.5 l-3 6 -3 -4.5z" />
</svg>`;

function fromString(markup: string): SVGElement {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild as SVGElement;
}

/** The hunters' badge: a golden shield ring with a glowing sword. */
export const emblem = (): SVGElement => fromString(EMBLEM);

/** A small, more silly-than-scary demon. */
export const demon = (): SVGElement => fromString(DEMON);

/** How many demon color sets theme-hunter.css defines (.v0 … .v3). */
export const DEMON_VARIANTS = 4;
