/**
 * Plays the effect sounds (synth.ts) when Settings → Sounds is on (D83). `hit` plays one; `bed`
 * says how loud a sound that goes on should be now (0 = quiet), and may be called every frame.
 * Nothing is told by sound alone: every sound goes with something that is seen.
 */
import { useSettings } from '../app/settings';
import { BEDS, HITS, RATE, samplesOf, type Bed, type Hit } from './synth';

/** For scripts/sound-video.mjs: what was played when (set `window.__sounds = []` first). */
export interface SoundEvent {
  ms: number;
  hit?: Hit;
  bed?: Bed;
  /** one of the older cues (src/ui/sound.ts) */
  cue?: string;
  level: number;
}
declare global {
  interface Window {
    __sounds?: SoundEvent[];
  }
}

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
const buffers = new Map<string, AudioBuffer>();
const running = new Map<Bed, { gain: GainNode; source: AudioBufferSourceNode }>();
/** what the scene asks for, kept while the sound is off so that it comes back with the switch */
const wanted = new Map<Bed, number>();
const lastHit = new Map<Hit, number>();
/** the same sound again sooner than this is one sound, ms */
const SAME = 60;
/** beds fade in and out with this time, s */
const FADE = 0.12;

function audio(): AudioContext | null {
  if (!useSettings.getState().sound) return null;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = 0.9;
      out.connect(ctx.destination);
    }
    // a browser starts sound only after a tap; until then the calls do nothing
    if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
    return ctx;
  } catch {
    return null; // no audio on this device: stay silent
  }
}

function bufferOf(c: AudioContext, name: Hit | Bed): AudioBuffer {
  let b = buffers.get(name);
  if (!b) {
    const x = samplesOf(name);
    b = c.createBuffer(1, x.length, RATE);
    b.getChannelData(0).set(x);
    buffers.set(name, b);
  }
  return b;
}

export function hit(name: Hit, level = 1): void {
  const c = audio();
  if (!c || !out) return;
  const now = performance.now();
  if (now - (lastHit.get(name) ?? -1e9) < SAME) return;
  lastHit.set(name, now);
  window.__sounds?.push({ ms: now, hit: name, level });
  const s = c.createBufferSource();
  const g = c.createGain();
  g.gain.value = level;
  s.buffer = bufferOf(c, name);
  s.connect(g).connect(out);
  s.start();
}

export function bed(name: Bed, level: number): void {
  const v = Math.max(0, Math.min(1, level));
  if (Math.abs((wanted.get(name) ?? 0) - v) < 0.02 && v !== 0) return;
  if ((wanted.get(name) ?? 0) === v) return;
  wanted.set(name, v);
  apply(name);
}

function apply(name: Bed): void {
  const v = useSettings.getState().sound ? (wanted.get(name) ?? 0) : 0;
  const now = running.get(name);
  if (!now && v === 0) return;
  const c = audio() ?? ctx;
  if (!c || !out) return;
  window.__sounds?.push({ ms: performance.now(), bed: name, level: v });
  if (now) {
    now.gain.gain.setTargetAtTime(v, c.currentTime, FADE);
    if (v > 0) return;
    now.source.stop(c.currentTime + FADE * 6);
    running.delete(name);
    return;
  }
  const source = c.createBufferSource();
  const gain = c.createGain();
  source.buffer = bufferOf(c, name);
  source.loop = true;
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(v, c.currentTime, FADE);
  source.connect(gain).connect(out);
  source.start();
  running.set(name, { gain, source });
}

let prepared = false;
/** Calculate the sounds beforehand, one at a time, so that the first of them does not stutter. */
export function prepare(): void {
  if (prepared || !useSettings.getState().sound) return;
  prepared = true;
  [...BEDS, ...HITS].forEach((n, i) => window.setTimeout(() => samplesOf(n), 60 * i));
}

/** Everything that goes on stops (the film or the practical is left). */
export function quiet(): void {
  for (const b of BEDS) bed(b, 0);
}

useSettings.subscribe((s, prev) => {
  if (s.sound !== prev.sound) for (const b of BEDS) apply(b);
});
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else if (useSettings.getState().sound) void ctx.resume();
  });
