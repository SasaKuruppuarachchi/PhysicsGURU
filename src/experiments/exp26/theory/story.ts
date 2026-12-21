/**
 * Sheet 26's theory in 17 seconds (D72). The story of the intro as pure functions of ONE time value (seconds): what the apparatus shows,
 * where the camera is, how hot things are. Nothing here keeps state, so it can be scrubbed.
 */
import * as THREE from 'three';
import type { Shot } from '../../../engine/theory';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import { insetFor, presetPose, type CameraPreset } from '../../../apparatus/cameraPresets';
import { LAYOUT, SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { CAL } from '../../../apparatus/Calorimeter';

export const DURATION = 17.5;
/** the film waits here for the student's guess */
export const GUESS_AT = 4.5;

/** Beats: start times (the segments of the progress line) and the still shown with reduced motion. */
export const BEATS = [
  { at: 0, still: 2.1 },
  { at: 2.6, still: GUESS_AT },
  { at: GUESS_AT, still: 5.8 },
  { at: 7.4, still: 8.4 },
  { at: 9.2, still: 12.4 },
  { at: 13.2, still: 14.1 },
  { at: 15.9, still: DURATION },
] as const;

/** 0 → 1 between a and b, eased at both ends. */
export const ramp = (t: number, a: number, b: number) => THREE.MathUtils.smootherstep(t, a, b);
const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  ramp(t, a, b) - ramp(t, c, d);

// ---------- physics (energy is conserved at every instant) ----------
export const P = { Ts: 100, Tr: 28, m: 0.2, c: 386, mw: 0.165, cw: 4200, mc: 0.065, cc: 385 };
const C_METAL = P.m * P.c;
const C_COOL = P.mw * P.cw + P.mc * P.cc;
export const T_END = (C_METAL * P.Ts + C_COOL * P.Tr) / (C_METAL + C_COOL); // 35.0 °C

const FALL = { from: 2.65, to: 4.4 };
const MIX = { from: 4.5, len: 2.9, k: 1.25 };
/** temperature difference sample − water: Newton-like decay, time compressed to reach 0 at the end */
export function deltaT(t: number): number {
  const u = Math.min(1, Math.max(0, (t - MIX.from) / MIX.len));
  const e = Math.exp(-MIX.k * MIX.len);
  return ((P.Ts - P.Tr) * (Math.exp(-MIX.k * MIX.len * u) - e)) / (1 - e);
}
export function temps(t: number) {
  const d = deltaT(t);
  return {
    sample: T_END + (d * C_COOL) / (C_METAL + C_COOL),
    water: T_END - (d * C_METAL) / (C_METAL + C_COOL),
    /** heat flow now, 0..1 of its largest value (it is proportional to the difference) */
    flow: t < MIX.from + 0.1 ? 0 : d / (P.Ts - P.Tr),
  };
}

// ---------- apparatus ----------
const LEVEL0 = P.mw / 1000 / (Math.PI * CAL.innerRadius ** 2);
const RISE = P.m / 8900 / (Math.PI * CAL.innerRadius ** 2);
export const WATER_TOP = LAYOUT.calorimeterStand.y + CAL.bottom + LEVEL0 + RISE;

/** Cut faces close here; behind them the set is put back to "not started" without being seen. */
const CLOSE = { from: 15.35, to: 15.9 };

export function rig(t: number) {
  const reset = t >= CLOSE.to;
  const p = Math.min(1, Math.max(0, (t - FALL.from) / (FALL.to - FALL.from)));
  const T = temps(t);
  return {
    heaterCut: pulse(t, 0.7, 1.5, CLOSE.from, CLOSE.to),
    calCut: pulse(t, 2.9, 3.8, CLOSE.from, CLOSE.to),
    lit: t < CLOSE.to,
    steam: 1 - ramp(t, CLOSE.from, CLOSE.to),
    stopper: pulse(t, 2.2, 2.7, 4.5, 5.1),
    where: (reset || t < FALL.from ? 'heater' : p < 1 ? 'falling' : 'calorimeter') as
      'heater' | 'falling' | 'calorimeter',
    progress: p,
    waterLevel: reset ? 0 : LEVEL0 + RISE * ramp(t, 3.8, 4.4),
    lidAside: 1 - ramp(t, CLOSE.from, CLOSE.to),
    stir: pulse(t, 4.8, 5.2, 6.8, 7.3) * 0.012 * (0.5 - 0.5 * Math.cos((t - 4.8) * 5)),
    steamT: reset ? 29 : P.Ts,
    calT: reset ? 28.6 : T.water,
    /** the thermometer is lifted out while the equation stands in front of it, m */
    lift: 0.2 * pulse(t, 8.7, 9.3, 15.3, 16),
    /** 1 = theory light (room dark), 0 = the lab as the practical shows it */
    dark: pulse(t, 0.15, 1.3, 15.7, 17),
    shadow: ramp(t, 17.05, 17.45),
  };
}

const LEAVE: Record<SetupItem, number> = {
  calorimeter: 0,
  screen: 0.12,
  heater: 0.08,
  burner: 0.3,
  calTripod: 0.36,
  heaterTripod: 0.42,
};
/** 0 = built up on the bench, 1 = waiting in the tray, as the practical starts */
export const away = (item: SetupItem, t: number) =>
  ramp(t, 15.9 + LEAVE[item], 16.75 + LEAVE[item]);
export { SETUP_ITEMS };

// ---------- camera: one unbroken flight through these keys ----------
interface Key extends CameraPreset {
  t: number;
  /** landscape: the subject fits by height, and the right side is kept free for words */
  l?: Partial<CameraPreset>;
}
const KEYS: Key[] = [
  { t: 0, target: [-0.13, 0.235, 0], dir: [0.1, 0.2, 1], fit: { w: 0.5, h: 0.56 } },
  {
    t: 1.3,
    target: [-0.262, 0.285, 0],
    dir: [0.3, 0.12, 1],
    fit: { w: 0.17, h: 0.3 },
    l: { target: [-0.262, 0.26, 0], fit: { w: 0.17, h: 0.32 } },
  },
  {
    t: 2.5,
    target: [-0.255, 0.28, 0],
    dir: [0.18, 0.14, 1],
    fit: { w: 0.15, h: 0.27 },
    l: { target: [-0.255, 0.26, 0], fit: { w: 0.15, h: 0.31 } },
  },
  { t: 3.3, target: [-0.075, 0.17, 0], dir: [0.0, 0.2, 1], fit: { w: 0.24, h: 0.3 } },
  { t: 4.25, target: [0, 0.105, 0], dir: [0.02, 0.26, 1], fit: { w: 0.115, h: 0.2 } },
  { t: 6, target: [0, 0.1, 0], dir: [0.1, 0.24, 1], fit: { w: 0.1, h: 0.19 } },
  { t: 7.5, target: [0, 0.1, 0], dir: [0.16, 0.22, 1], fit: { w: 0.1, h: 0.19 } },
  { t: 9.3, target: [0, 0.137, 0], dir: [0.12, 0.18, 1], fit: { w: 0.12, h: 0.2 } },
  { t: 13.2, target: [0, 0.137, 0], dir: [0.04, 0.18, 1], fit: { w: 0.12, h: 0.2 } },
  { t: 15.5, target: [0, 0.137, 0], dir: [0, 0.22, 1], fit: { w: 0.125, h: 0.2 } },
  { t: 17.25, ...CAMERA_PRESETS.setup },
  { t: DURATION, ...CAMERA_PRESETS.setup },
];

/** target xyz, yaw, pitch, log distance, inset bottom, inset right */
function params(k: Key, w: number, h: number): number[] {
  const land = w > h * 1.15;
  const last = k.t >= 17.2;
  const end = insetFor(w, h);
  const inset = last ? end : { bottom: 0, right: land ? 0.4 : 0 };
  const pose = { position: new THREE.Vector3(), target: new THREE.Vector3() };
  presetPose({ ...k, ...(land ? k.l : {}) }, w / h, pose, inset, FOV);
  const s = new THREE.Spherical().setFromVector3(pose.position.clone().sub(pose.target));
  return [...pose.target.toArray(), s.theta, s.phi, Math.log(s.radius), inset.bottom, inset.right];
}

export function shotAt(t: number, w: number, h: number): Shot {
  const n = KEYS.length;
  let i = 0;
  while (i < n - 2 && t > KEYS[i + 1]!.t) i++;
  const v = KEYS.map((k) => params(k, w, h));
  const slope = (j: number, c: number): number => {
    if (j === 0 || j >= n - 2) return 0;
    const a = (v[j]![c]! - v[j - 1]![c]!) / (KEYS[j]!.t - KEYS[j - 1]!.t);
    const b = (v[j + 1]![c]! - v[j]![c]!) / (KEYS[j + 1]!.t - KEYS[j]!.t);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b); // monotone: never swings past a key
  };
  const dt = KEYS[i + 1]!.t - KEYS[i]!.t;
  const u = Math.min(1, Math.max(0, (t - KEYS[i]!.t) / dt));
  const u2 = u * u;
  const u3 = u2 * u;
  const q = v[0]!.map(
    (_, c) =>
      (2 * u3 - 3 * u2 + 1) * v[i]![c]! +
      (u3 - 2 * u2 + u) * dt * slope(i, c) +
      (-2 * u3 + 3 * u2) * v[i + 1]![c]! +
      (u3 - u2) * dt * slope(i + 1, c),
  );
  const target = new THREE.Vector3(q[0], q[1], q[2]);
  const dist = Math.exp(q[5]!);
  const position = new THREE.Vector3()
    .setFromSpherical(new THREE.Spherical(dist, q[4], q[3]))
    .add(target);
  return { position, target, dist, offX: (q[7]! * w) / 2, offY: (q[6]! * h) / 2 };
}
