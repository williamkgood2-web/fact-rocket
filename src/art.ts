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

/** The hunter buddy: an original chibi hunter with long dark-to-pink hair and a glowing glaive. */
const HERO = `
<svg class="hero-girl POSE" viewBox="0 0 140 180" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="hg-hair" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#24123a"/><stop offset=".5" stop-color="#3a1858"/><stop offset=".8" stop-color="#b81f78"/><stop offset="1" stop-color="#ff5cb4"/>
    </linearGradient>
    <linearGradient id="hg-blade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#bdf6ff"/><stop offset="1" stop-color="#ff8fd8"/>
    </linearGradient>
    <linearGradient id="hg-iris" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2a0c3c"/><stop offset=".6" stop-color="#6a1f7a"/><stop offset="1" stop-color="#ff5cb4"/>
    </linearGradient>
    <clipPath id="hg-eye-l"><path d="M44 61 C46 52 61 50 67 57 C67 66 52 71 44 61 Z"/></clipPath>
    <clipPath id="hg-eye-r"><path d="M96 61 C94 52 79 50 73 57 C73 66 88 71 96 61 Z"/></clipPath>
  </defs>

  <!-- long hair, behind everything -->
  <path class="hg-hair-back" fill="url(#hg-hair)" d="M70 14 C38 14 25 38 27 64 C29 92 22 120 28 150 C42 158 56 152 70 154 C84 152 98 158 112 150 C118 120 111 92 113 64 C115 38 102 14 70 14 Z"/>

  <!-- right arm holding the glaive -->
  <g class="hg-arm-r">
    <rect x="106" y="26" width="5" height="148" rx="2.5" fill="#3b2418" stroke="#140820" stroke-width="1.5"/>
    <rect x="105" y="58" width="7" height="4" rx="1.5" fill="#ffd23f"/>
    <rect x="105" y="150" width="7" height="4" rx="1.5" fill="#ffd23f"/>
    <path class="hg-blade" d="M109 34 C104 22 107 8 121 1 C119 13 122 24 115 35 Z" fill="url(#hg-blade)" stroke="#140820" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M104 33 L115 33 L113 39 L106 39 Z" fill="#ffd23f" stroke="#140820" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M108 39 C104 46 102 52 103 58 M110 39 C110 47 108 52 109 57" stroke="#ff4fae" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M86 97 C94 100 101 106 106 113" stroke="#1d1030" stroke-width="9" stroke-linecap="round" fill="none"/>
    <path d="M100 108 L104 111" stroke="#ff4fae" stroke-width="9" stroke-linecap="butt" fill="none"/>
    <circle cx="108.5" cy="114" r="5.2" fill="#ffe1d0" stroke="#140820" stroke-width="1.5"/>
  </g>

  <!-- legs and boots -->
  <rect x="58" y="134" width="9" height="28" rx="3" fill="#1d1030"/>
  <rect x="73" y="134" width="9" height="28" rx="3" fill="#1d1030"/>
  <path d="M55 158 h14 v8 a3 3 0 0 1 -3 3 h-11 z" fill="#2c1748" stroke="#140820" stroke-width="1.5"/>
  <path d="M71 158 h14 v11 h-11 a3 3 0 0 1 -3 -3 z" fill="#2c1748" stroke="#140820" stroke-width="1.5"/>
  <path d="M55 166 h14 M71 166 h14" stroke="#ff4fae" stroke-width="2.5"/>

  <!-- skirt -->
  <path d="M54 122 L86 122 L92 140 L48 140 Z" fill="#1d1030" stroke="#140820" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M60 124 L57 140 M70 124 L70 140 M80 124 L83 140" stroke="#3a2466" stroke-width="1.5"/>

  <!-- top and jacket -->
  <path d="M60 90 L80 90 L84 122 L56 122 Z" fill="#f0288f"/>
  <path d="M63 98 L77 98" stroke="#ffd23f" stroke-width="2" stroke-linecap="round"/>
  <path class="hg-jacket" d="M58 88 C50 90 46 96 47 104 L52 124 L62 124 L62 92 Z M82 88 C90 90 94 96 93 104 L88 124 L78 124 L78 92 Z" fill="#1d1030" stroke="#140820" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M62 92 L62 124 M78 92 L78 124" stroke="#ff4fae" stroke-width="2"/>
  <rect x="54" y="120" width="32" height="5" rx="2" fill="#ffd23f" stroke="#140820" stroke-width="1.2"/>
  <rect x="67" y="119" width="6" height="7" rx="1.5" fill="#fff1a8" stroke="#140820" stroke-width="1.2"/>

  <!-- left arm: hand on hip (swapped for the fist pump below in the cheer pose) -->
  <g class="hg-arm-l">
    <path d="M54 97 C46 102 42 110 46 118" stroke="#1d1030" stroke-width="9" stroke-linecap="round" fill="none"/>
    <circle cx="48" cy="120" r="5.2" fill="#ffe1d0" stroke="#140820" stroke-width="1.5"/>
  </g>

  <!-- neck and head -->
  <rect x="64" y="80" width="12" height="12" rx="4" fill="#f5c3ad"/>
  <path d="M40 55 C40 31 54 21 70 21 C86 21 100 31 100 55 C100 75 88 89 70 89 C52 89 40 75 40 55 Z" fill="#ffe1d0" stroke="#140820" stroke-width="1.6"/>
  <circle cx="41.5" cy="70" r="3.4" fill="none" stroke="#ffd23f" stroke-width="2"/>
  <circle cx="98.5" cy="70" r="3.4" fill="none" stroke="#ffd23f" stroke-width="2"/>

  <!-- blush -->
  <ellipse cx="51" cy="72" rx="5" ry="2.6" fill="#ff7fb0" opacity=".45"/>
  <ellipse cx="89" cy="72" rx="5" ry="2.6" fill="#ff7fb0" opacity=".45"/>

  <!-- eyes: cool (default) -->
  <g class="hg-eyes-cool">
    <path d="M44 61 C46 52 61 50 67 57 C67 66 52 71 44 61 Z" fill="#fff"/>
    <g clip-path="url(#hg-eye-l)">
      <ellipse cx="56.5" cy="61" rx="7" ry="8.4" fill="url(#hg-iris)"/>
      <circle cx="57" cy="61" r="2.8" fill="#14061f"/>
      <circle cx="59.5" cy="57.8" r="2.1" fill="#fff"/>
      <circle cx="54.6" cy="64.4" r="1" fill="#fff" opacity=".8"/>
    </g>
    <path d="M96 61 C94 52 79 50 73 57 C73 66 88 71 96 61 Z" fill="#fff"/>
    <g clip-path="url(#hg-eye-r)">
      <ellipse cx="83.5" cy="61" rx="7" ry="8.4" fill="url(#hg-iris)"/>
      <circle cx="83" cy="61" r="2.8" fill="#14061f"/>
      <circle cx="85.5" cy="57.8" r="2.1" fill="#fff"/>
      <circle cx="80.6" cy="64.4" r="1" fill="#fff" opacity=".8"/>
    </g>
    <!-- lash lines with a little flick at the outer corners -->
    <path d="M42 60 C44 51 60 48 68 56" stroke="#14061f" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M43 59 L38.5 56.5" stroke="#14061f" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M98 60 C96 51 80 48 72 56" stroke="#14061f" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M97 59 L101.5 56.5" stroke="#14061f" stroke-width="2.4" stroke-linecap="round"/>
  </g>
  <!-- eyes: happy (cheer) -->
  <g class="hg-eyes-happy">
    <path d="M47 62 C51 55 60 55 64 62" stroke="#14061f" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M76 62 C80 55 89 55 93 62" stroke="#14061f" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  </g>


  <!-- mouths -->
  <path class="hg-mouth-cool" d="M65 77 Q70.5 79.5 76 75" stroke="#8a1a44" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path class="hg-mouth-happy" d="M63 75 Q70 85 77 75 Z" fill="#b0204f" stroke="#140820" stroke-width="1.4" stroke-linejoin="round"/>

  <!-- bangs, side-swept, with a pink streak -->
  <path fill="url(#hg-hair)" d="M37 57 C33 30 50 13 72 13 C93 13 106 28 103 55 C101 48 98 43 93 40 C93 43 92 45 89 46 C87 40 82 37 76 36 C75 40 72 42 68 43 C66 38 62 35 57 35 C54 40 47 46 37 57 Z" stroke="#140820" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M47 25 C55 20 62 23 63 34" stroke="#ff4fae" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>
  <path d="M80 18 C88 20 92 26 94 33" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".35"/>
  <!-- side locks framing the face -->
  <path fill="url(#hg-hair)" d="M38 50 C32 66 33 84 40 100 C44 88 45 72 44 56 Z" stroke="#140820" stroke-width="1.2"/>
  <path fill="url(#hg-hair)" d="M102 50 C108 66 107 84 100 100 C96 88 95 72 96 56 Z" stroke="#140820" stroke-width="1.2"/>
  <path d="M48 47.5 Q54.5 44 61 45.5" stroke="#24123a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M92 47.5 Q85.5 44 79 45.5" stroke="#24123a" stroke-width="2.2" fill="none" stroke-linecap="round"/>

  <!-- cheer pose: a fist pump, drawn in front of the hair -->
  <g class="hg-arm-up">
    <path d="M54 97 C42 94 33 84 30 68" stroke="#1d1030" stroke-width="9" stroke-linecap="round" fill="none"/>
    <path d="M31 73 L30 69" stroke="#ff4fae" stroke-width="9" fill="none"/>
    <circle cx="29.5" cy="62" r="5.6" fill="#ffe1d0" stroke="#140820" stroke-width="1.5"/>
    <path d="M18 50 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="#ffd23f"/>
  </g>
</svg>`;

function fromString(markup: string): SVGElement {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild as SVGElement;
}

/** The hunters' badge: a golden shield ring with a glowing sword. */
export const emblem = (): SVGElement => fromString(EMBLEM);

/** The hunter buddy. "cool" stands ready with a little smile; "cheer" is eyes closed, fist up. */
export const heroGirl = (pose: 'cool' | 'cheer' = 'cool'): SVGElement => fromString(HERO.replace('POSE', `pose-${pose}`));

/** A small, more silly-than-scary demon. */
export const demon = (): SVGElement => fromString(DEMON);

/** How many demon color sets theme-hunter.css defines (.v0 … .v3). */
export const DEMON_VARIANTS = 4;
