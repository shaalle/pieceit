/**
 * Tiny synthesized sound kit (Web Audio) — no files to download.
 * The AudioContext is only created after a user gesture, respecting autoplay rules.
 */
let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

function audio(): AudioContext | null {
  if (!enabled) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, { at = 0, dur = 0.12, type = 'sine' as OscillatorType, gain = 0.12, slideTo = 0 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + at;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  select: () => tone(660, { dur: 0.08, type: 'triangle', gain: 0.08 }),
  move: () => tone(320, { dur: 0.11, type: 'sine', gain: 0.1, slideTo: 520 }),
  correct: () => {
    tone(784, { dur: 0.12, type: 'triangle', gain: 0.09 });
    tone(1175, { at: 0.07, dur: 0.18, type: 'triangle', gain: 0.08 });
  },
  error: () => tone(180, { dur: 0.14, type: 'square', gain: 0.03, slideTo: 140 }),
  hint: () => {
    tone(880, { dur: 0.1, gain: 0.06 });
    tone(990, { at: 0.09, dur: 0.12, gain: 0.06 });
  },
  win: () => {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, { at: i * 0.09, dur: 0.32, type: 'triangle', gain: 0.1 }));
    tone(1568, { at: 0.5, dur: 0.6, type: 'sine', gain: 0.06 });
  },
};
