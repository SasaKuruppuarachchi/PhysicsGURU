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
  /** 1 = heard freely … 0 = behind a closed wall */
  clear?: number;
}
declare global {
  interface Window {
    __sounds?: SoundEvent[];
  }
}

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
const buffers = new Map<string, AudioBuffer>();
interface Voice {
  gain: GainNode;
  wall: BiquadFilterNode;
  source: AudioBufferSourceNode;
}
const running = new Map<Bed, Voice>();
/** what the scene asks for, kept while the sound is off so that it comes back with the switch */
const wanted = new Map<Bed, { level: number; clear: number }>();
const SILENT = { level: 0, clear: 1 };
const lastHit = new Map<Hit, number>();
/** the same sound again sooner than this is one sound, ms */
const SAME = 60;
/**
 * A closed wall (D85): what happens inside a vessel is dull and quieter until the vessel is cut
 * open. `clear` goes from 0 (closed) to 1 (open); the ear hears pitch by ratios, so does the filter.
 */
export const WALL = { from: 380, to: 11000, quiet: 0.45 } as const;
export const cutoffOf = (clear: number) => WALL.from * (WALL.to / WALL.from) ** clear;
export const throughWall = (clear: number) => WALL.quiet + (1 - WALL.quiet) * clear;
function wallOf(c: AudioContext, clear: number): BiquadFilterNode {
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.Q.value = 0.5;
  f.frequency.value = cutoffOf(clear);
  return f;
}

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

const unit = (x: number) => Math.max(0, Math.min(1, x));

export function hit(name: Hit, level = 1, clear = 1): void {
  const c = audio();
  if (!c || !out) return;
  const now = performance.now();
  if (now - (lastHit.get(name) ?? -1e9) < SAME) return;
  lastHit.set(name, now);
  const open = unit(clear);
  window.__sounds?.push({ ms: now, hit: name, level, clear: open });
  const s = c.createBufferSource();
  const g = c.createGain();
  g.gain.value = level * throughWall(open);
  s.buffer = bufferOf(c, name);
  if (open < 1) s.connect(wallOf(c, open)).connect(g).connect(out);
  else s.connect(g).connect(out);
  s.start();
}

/** `clear`: 1 = heard freely, 0 = inside a closed vessel. */
export function bed(name: Bed, level: number, clear = 1): void {
  const next = { level: unit(level), clear: unit(clear) };
  const now = wanted.get(name) ?? SILENT;
  const same = (a: number, b: number) => a === b || (Math.abs(a - b) < 0.02 && b > 0 && b < 1);
  if (same(now.level, next.level) && (next.level === 0 || same(now.clear, next.clear))) return;
  wanted.set(name, next);
  apply(name);
}

function apply(name: Bed): void {
  const w = wanted.get(name) ?? SILENT;
  const v = useSettings.getState().sound ? w.level : 0;
  const now = running.get(name);
  if (!now && v === 0) return;
  const c = audio() ?? ctx;
  if (!c || !out) return;
  window.__sounds?.push({ ms: performance.now(), bed: name, level: v, clear: w.clear });
  const loud = v * throughWall(w.clear);
  if (now) {
    now.gain.gain.setTargetAtTime(loud, c.currentTime, FADE);
    now.wall.frequency.setTargetAtTime(cutoffOf(w.clear), c.currentTime, FADE);
    if (v > 0) return;
    now.source.stop(c.currentTime + FADE * 6);
    running.delete(name);
    return;
  }
  const source = c.createBufferSource();
  const gain = c.createGain();
  const wall = wallOf(c, w.clear);
  source.buffer = bufferOf(c, name);
  source.loop = true;
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(loud, c.currentTime, FADE);
  source.connect(wall).connect(gain).connect(out);
  source.start();
  running.set(name, { gain, wall, source });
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
