/** Small synthesized sound effects (no audio files to download). */

let ctx: AudioContext | null = null;
let enabled = true;
let style: 'rocket' | 'hunter' = 'hunter';

export function setSoundEnabled(on: boolean): void {
  enabled = on;
}

/** The hunter look gets a sword-swish "zap" and a synth fanfare. */
export function setSoundStyle(s: 'rocket' | 'hunter'): void {
  style = s;
}

function audio(): AudioContext | null {
  if (!enabled) return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'triangle', vol = 0.15): void {
  const c = audio();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** A tone that slides from one pitch to another (a swish). */
function sweep(from: number, to: number, start: number, dur: number, type: OscillatorType = 'triangle', vol = 0.12): void {
  const c = audio();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  const t = c.currentTime + start;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

let noiseBuffer: AudioBuffer | null = null;

/** A soft burst of noise through a low-pass filter (a puff, a thud, a boom). */
function noise(start: number, dur: number, cutoff: number, vol = 0.12): void {
  const c = audio();
  if (!c) return;
  if (!noiseBuffer || noiseBuffer.sampleRate !== c.sampleRate) {
    noiseBuffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  const t = c.currentTime + start;
  filter.frequency.setValueAtTime(cutoff, t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, cutoff / 6), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t, Math.random() * 0.5, dur + 0.05);
}

/** A happy five-note scale: each step of a combo climbs one note, so a long run plays a tune. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const step = (base: number, n: number) => base * 2 ** (SCALE[Math.max(0, Math.min(n, SCALE.length - 1))] / 12);

function zap(): void {
  if (style === 'hunter') {
    sweep(1900, 420, 0, 0.13, 'sawtooth', 0.05);
    tone(1568, 0.08, 0.12, 'sine', 0.09);
    tone(2093, 0.15, 0.22, 'sine', 0.08);
    return;
  }
  tone(784, 0, 0.12);
  tone(1047, 0.09, 0.2);
}

export const sfx = {
  tick: () => tone(880, 0, 0.12, 'sine', 0.1),
  go: () => tone(1320, 0, 0.25, 'sine', 0.12),
  good: zap,
  /** A right answer on the battle stage. The pitch climbs with her run of right answers. */
  hit: (run = 1) => {
    if (run < 2) return zap();
    const n = run - 1;
    if (style === 'hunter') {
      sweep(1900, 420, 0, 0.11, 'sawtooth', 0.045);
      tone(step(784, n), 0.06, 0.12, 'sine', 0.09);
      tone(step(1175, n), 0.13, 0.22, 'sine', 0.08);
      return;
    }
    tone(step(523, n), 0, 0.12);
    tone(step(784, n), 0.08, 0.2);
  },
  /** A lightning-fast answer: a sparkle on top. */
  crit: () => {
    [2637, 3136, 3951].forEach((f, i) => tone(f, 0.05 + i * 0.045, 0.14, 'sine', 0.045));
  },
  /** A combo milestone. */
  combo: (run: number) => {
    const n = Math.min(Math.floor(run / 3), 6);
    [0, 4, 7, 12].forEach((semi, i) => tone(step(659, n) * 2 ** (semi / 12), 0.1 + i * 0.06, 0.18, 'triangle', 0.07));
  },
  oops: () => {
    tone(330, 0, 0.16, 'sine', 0.1);
    tone(262, 0.12, 0.22, 'sine', 0.1);
  },
  /** A swing that doesn't say right or wrong (the timed test stays like paper). */
  swing: () => {
    sweep(520, 1040, 0, 0.09, 'sine', 0.05);
    noise(0, 0.08, 2400, 0.03);
  },
  /** The final strike: one hit lands. */
  strike: (n: number) => {
    tone(step(587, Math.floor(n / 3)), 0, 0.09, 'square', 0.04);
    noise(0, 0.06, 3000, 0.04);
  },
  /** The final strike: one misses. */
  fizzle: () => {
    sweep(300, 140, 0, 0.12, 'sine', 0.06);
  },
  /** A boss goes down. */
  boom: () => {
    noise(0, 0.5, 1800, 0.2);
    sweep(220, 50, 0, 0.45, 'sine', 0.2);
    [1319, 1760, 2637].forEach((f, i) => tone(f, 0.12 + i * 0.07, 0.3, 'sine', 0.05));
  },
  /** A foe reaches her in a rush. */
  hurt: () => {
    noise(0, 0.18, 700, 0.14);
    sweep(260, 110, 0, 0.22, 'triangle', 0.14);
  },
  coin: () => {
    tone(1976, 0, 0.08, 'square', 0.04);
    tone(2637, 0.07, 0.22, 'square', 0.04);
  },
  /** Buying something in the shop. */
  buy: () => {
    [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.06, 0.16, 'triangle', 0.08));
    tone(3136, 0.26, 0.5, 'sine', 0.06);
  },
  /** Opening the daily gift. */
  chest: () => {
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.07, 0.2, 'triangle', 0.08));
    [2093, 2637, 3136].forEach((f) => tone(f, 0.46, 0.7, 'sine', 0.04));
  },
  /** A star pops onto a finish card (n: 0, 1, 2). */
  star: (n: number) => {
    tone(step(880, n * 2), 0, 0.25, 'triangle', 0.1);
    tone(step(1760, n * 2), 0.03, 0.3, 'sine', 0.05);
  },
  /** A wave is cleared in a rush. */
  wave: () => {
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.08, 0.2, 'triangle', 0.08));
  },
  fanfare: () => {
    if (style === 'hunter') {
      // A bouncy synth riff, then a sparkly chord.
      [659, 784, 988, 784, 1175].forEach((f, i) => tone(f, i * 0.1, 0.16, 'square', 0.05));
      [988, 1319, 1568].forEach((f) => tone(f, 0.55, 0.7, 'triangle', 0.08));
      sweep(2400, 4800, 0.55, 0.4, 'sine', 0.03);
      return;
    }
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, i === 3 ? 0.5 : 0.22));
  },
};
