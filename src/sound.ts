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

export const sfx = {
  tick: () => tone(880, 0, 0.12, 'sine', 0.1),
  go: () => tone(1320, 0, 0.25, 'sine', 0.12),
  good: () => {
    if (style === 'hunter') {
      sweep(1900, 420, 0, 0.13, 'sawtooth', 0.05);
      tone(1568, 0.08, 0.12, 'sine', 0.09);
      tone(2093, 0.15, 0.22, 'sine', 0.08);
      return;
    }
    tone(784, 0, 0.12);
    tone(1047, 0.09, 0.2);
  },
  oops: () => {
    tone(330, 0, 0.16, 'sine', 0.1);
    tone(262, 0.12, 0.22, 'sine', 0.1);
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
