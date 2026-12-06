/**
 * Pictures of the player's own hero (her hunter, or her rocket in the Rocket look), plus the
 * hunters' emblem and the gem. All inline SVG: nothing to download, works offline.
 * main.ts tells this file who is playing on every screen change, so screens just ask for "the hero".
 */
import { DEFAULT_HUNTER, hunterMarkup, petMarkup, type HunterLook, type PetId } from './hero';
import { DEFAULT_ROCKET, rocketMarkup, type RocketLook } from './rocket';

export type Pose = 'cool' | 'cheer';

export interface Looks {
  hunter: HunterLook;
  pet: PetId;
  rocket: RocketLook;
  /** The buddy at the rocket's window. */
  buddy: string;
}

export const DEFAULT_LOOKS: Looks = { hunter: DEFAULT_HUNTER, pet: 'none', rocket: DEFAULT_ROCKET, buddy: '🦊' };

let looks = DEFAULT_LOOKS;

/** Whose hero to draw from now on (null: the starting look, before there is a player). */
export function setLooks(l: Looks | null): void {
  looks = l ?? DEFAULT_LOOKS;
}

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

const GEM = `
<svg class="gem" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path d="M6.5 3 L9 9 H2 Z" fill="#a3f5ff"/><path d="M12 3 L9 9 H15 Z" fill="#eafdff"/><path d="M17.5 3 L15 9 H22 Z" fill="#7de8ff"/>
  <path d="M6.5 3 H12 L9 9 Z" fill="#6fdcf5"/><path d="M12 3 H17.5 L15 9 Z" fill="#55cdea"/>
  <path d="M2 9 H9 L12 22 Z" fill="#1fb6e0"/><path d="M9 9 H15 L12 22 Z" fill="#43d3f5"/><path d="M15 9 H22 L12 22 Z" fill="#0f8fc4"/>
  <path d="M12 22 L2 9 L6.5 3 H17.5 L22 9 Z" fill="none" stroke="#0b3d66" stroke-width="1.5" stroke-linejoin="round"/>
</svg>`;

function fromString(markup: string): SVGElement {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild as SVGElement;
}

/** The hunters' badge: a golden shield ring with a glowing sword. */
export const emblem = (): SVGElement => fromString(EMBLEM);

/** A gem: what she earns for right answers and spends in the shop. */
export const gem = (): SVGElement => fromString(GEM);

/** A pet on its own (the shop's shelf). */
export function petArt(id: PetId): SVGElement | null {
  const markup = petMarkup(id);
  return markup ? fromString(markup) : null;
}

/** Her hunter, with her pet floating beside her. "cool" stands ready; "cheer" is eyes closed, fist up. */
export function hunterFig(pose: Pose = 'cool', l: Looks = looks): HTMLElement {
  const el = document.createElement('div');
  el.className = 'hero-fig hunter-fig';
  el.append(fromString(hunterMarkup(l.hunter, pose)));
  const pet = petMarkup(l.pet);
  if (pet) {
    const spot = document.createElement('span');
    spot.className = 'pet';
    spot.append(fromString(pet));
    el.append(spot);
  }
  return el;
}

/** Her rocket, nose up, or flying to the right with side (the battle stage). */
export function rocketFig(o: { side?: boolean; pose?: Pose } = {}, l: Looks = looks): HTMLElement {
  const el = document.createElement('div');
  el.className = `hero-fig rocket-fig${o.side ? ' side' : ''}${o.pose === 'cheer' ? ' cheer' : ''}`;
  el.append(fromString(rocketMarkup(l.rocket, l.buddy, { side: o.side })));
  return el;
}

/** Changes the pose of a hero already on the page. */
export function setPose(fig: HTMLElement, pose: Pose): void {
  const svg = fig.querySelector('.hero-girl');
  svg?.classList.toggle('pose-cool', pose === 'cool');
  svg?.classList.toggle('pose-cheer', pose === 'cheer');
  if (fig.classList.contains('rocket-fig')) fig.classList.toggle('cheer', pose === 'cheer');
}
