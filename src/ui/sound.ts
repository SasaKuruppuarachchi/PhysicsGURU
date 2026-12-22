/**
 * Optional UI sounds (Settings → Sounds; OFF by default). Synthesised with WebAudio, so there are
 * no audio files to download or precache. The AudioContext is created on the first cue after the
 * student turned sounds on (a user gesture has happened by then).
 */
import { useSettings } from '../app/settings';
import type {} from '../sound/player'; // window.__sounds

export type Cue = 'tap' | 'ok' | 'warn' | 'stage' | 'star' | 'done';

type Note = [freq: number, start: number, dur: number, type?: OscillatorType];

/** exported for scripts/sound-video.mjs */
export const CUES: Record<Cue, Note[]> = {
  tap: [[880, 0, 0.04, 'triangle']],
  ok: [
    [660, 0, 0.09],
    [990, 0.08, 0.14],
  ],
  warn: [
    [330, 0, 0.12, 'triangle'],
    [247, 0.11, 0.18, 'triangle'],
  ],
  stage: [
    [523, 0, 0.1],
    [784, 0.09, 0.18],
  ],
  star: [
    [1175, 0, 0.08],
    [1568, 0.06, 0.16],
  ],
  done: [
    [523, 0, 0.12],
    [659, 0.11, 0.12],
    [784, 0.22, 0.12],
    [1047, 0.33, 0.3],
  ],
};

let ctx: AudioContext | null = null;

export function play(cue: Cue): void {
  if (!useSettings.getState().sound) return;
  window.__sounds?.push({ ms: performance.now(), cue, level: 1 });
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime + 0.01;
    for (const [f, start, dur, type = 'sine'] of CUES[cue]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + start);
      g.gain.exponentialRampToValueAtTime(0.08, t0 + start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + start);
      o.stop(t0 + start + dur + 0.02);
    }
  } catch {
    // no audio on this device: stay silent
  }
}
