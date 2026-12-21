/**
 * Sheet 29's theory as pure functions of ONE time value (seconds): steam at 100 °C comes from the
 * jet into cool water, condenses to water at 100 °C and gives out much heat; then that water cools
 * to the final temperature and gives out a little more. The two steps are shown one after the
 * other, so that their heats can be compared; the heat balances at every instant.
 */
import * as THREE from 'three';
import { flight, linear, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { CAL } from '../../../apparatus/Calorimeter';
import { GEN } from '../../../apparatus/SteamGenerator';
import { TRAP } from '../../../apparatus/SteamTrap';
import { STEAM_PARAMS } from '../../../sim/steamParams';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import {
  CAL_IN_JACKET,
  CAL_ON_BENCH,
  CAL_SCALE,
  JET_XZ,
  surfaceInJacket,
  TUBE_POINTS,
  type SetupItem,
} from '../scene/layout';

export const DURATION = 19.6;
/** the film waits here for the student's guess */
export const GUESS_AT = 4.5;

/** Start of each beat (the progress line) and the still that stands for it with reduced motion. */
export const BEATS = [
  { at: 0, still: 1.3 },
  { at: 2.4, still: 4 },
  { at: GUESS_AT, still: 6 },
  { at: 7.15, still: 8.3 },
  { at: 9.5, still: 10.4 },
  { at: 11.05, still: 14 },
  { at: 15.2, still: 16.6 },
  { at: 18, still: DURATION },
] as const;

// ---------- physics ----------
/** a worked example: 1.56 g of steam, 90 g of water, a 45 g copper calorimeter (SI units) */
export const P = {
  ts: 100,
  t1: 24,
  mw: 0.09,
  sw: 4200,
  mc: 0.045,
  sc: 385,
  steam: 0.00156,
  L: 2.26e6,
} as const;
const C = P.mw * P.sw + P.mc * P.sc;
/** final temperature θ₂: m L + m Sw (100 − θ₂) = C (θ₂ − θ₁) */
export const T_END = (C * P.t1 + P.steam * (P.L + P.sw * P.ts)) / (C + P.steam * P.sw); // 34.0 °C

export const CONDENSE = { from: GUESS_AT, to: 7.05 };
export const COOL = { from: 7.2, to: 9.1 };

/** share of the steam that has condensed */
export const condensed = (t: number) => linear(t, CONDENSE.from, CONDENSE.to);

/** The condensed water: 100 °C until all the steam is in, then down to θ₂. */
function dropTemp(t: number): number {
  const k = 2.2;
  const u = linear(t, COOL.from, COOL.to);
  const left = (Math.exp(-k * u) - Math.exp(-k)) / (1 - Math.exp(-k));
  return T_END + (P.ts - T_END) * left;
}

export function temps(t: number) {
  const m = P.steam * condensed(t);
  const drops = dropTemp(t);
  /** heat given out by the steam and its water up to now, J */
  const q = m * P.L + m * P.sw * (P.ts - drops);
  return { steam: P.ts, drops, water: P.t1 + q / C, q };
}
/** the water when all the steam has condensed, before its water cools */
export const T_MID = temps(CONDENSE.to).water; // 32.9 °C
const Q_ALL = temps(DURATION).q;

/** Every arrow carries the same amount of heat, so their number is the heat. */
export const ARROWS = 36;
/** when arrow i sets off: the i-th portion of heat has been given out */
export const LEAVE: readonly number[] = Array.from({ length: ARROWS }, (_, i) => {
  const want = ((i + 0.5) / ARROWS) * Q_ALL;
  let [a, b] = [CONDENSE.from, COOL.to] as [number, number];
  for (let k = 0; k < 30; k++) {
    const m = (a + b) / 2;
    if (temps(m).q < want) a = m;
    else b = m;
  }
  return b;
});
/** seconds an arrow is on its way */
export const TRAVEL = 0.85;

// ---------- the water, the jet, the drops ----------
const AREA = Math.PI * (CAL.innerRadius * CAL_SCALE) ** 2;
/** the cut calorimeter closes here; behind its wall it is emptied unseen */
export const CLOSE = { from: 17, to: 17.6 };
export const waterLevel = (t: number) =>
  t >= CLOSE.to ? 0 : (P.mw + P.steam * condensed(t)) / 1000 / AREA;
export const FLOOR = surfaceInJacket(0);
export const waterTop = (t: number) => FLOOR + waterLevel(t);
export const TOP = waterTop(GUESS_AT);

/** The jet's tip, world y: high at first, then just over the water; lifted away when the steam is
 * in; at the end where the practical has it. */
const TIP = { start: TOP + 0.045, on: TOP + 0.0035, up: 0.17, home: FLOOR + STEAM_PARAMS.jetStart };
export const tipY = (t: number) =>
  TIP.start +
  (TIP.on - TIP.start) * ramp(t, 2.9, 4.2) +
  (TIP.up - TIP.on) * ramp(t, 9.6, 11) +
  (TIP.home - TIP.up) * ramp(t, 18.3, 19.2);
/** 0 … 1 steam from the jet */
export const steam = (t: number) => 1 - ramp(t, CONDENSE.to - 0.1, CONDENSE.to + 0.15);

/** The condensed water as drops of its real volume (hot water is light: they stay near the top). */
export const DROPS = 9;
const WHOLE = Math.cbrt((3 * P.steam) / 1000 / DROPS / (4 * Math.PI));
/** radius of drop i now, m: one after another */
export const dropRadius = (i: number, t: number) =>
  WHOLE * Math.cbrt(Math.min(1, Math.max(0, condensed(t) * DROPS - i)));
const PLACES: readonly (readonly [number, number, number])[] = [
  [0, 0.0125, 0.004],
  [-0.0072, 0.0105, 0.001],
  [0.0068, 0.011, 0.003],
  [-0.0035, 0.0185, 0.006],
  [0.0042, 0.0182, 0.005],
  [-0.0105, 0.0175, 0.003],
  [0.0115, 0.0172, -0.002],
  [0.0002, 0.0248, 0.006],
  [-0.0072, 0.0245, 0.004],
];
export function dropAt(i: number, t: number, out: THREE.Vector3): THREE.Vector3 {
  const [x, y, z] = PLACES[i]!;
  // pushed out of the steam's way as it forms, then slowly up and about with the stirring
  const k = Math.min(1, condensed(t) * DROPS - i);
  const drift = 0.0012 * Math.sin(t * 1.7 + i * 2);
  return out.set(
    JET_XZ.x + x * (0.4 + 0.6 * Math.max(0, k)) + drift,
    TOP - y + 0.0008 * Math.sin(t * 2.3 + i),
    JET_XZ.y + z,
  );
}
/** the drop that is forming now */
export const forming = (t: number) => Math.min(DROPS - 1, Math.floor(condensed(t) * DROPS));
/** they part and mix with the rest while they reach its temperature */
export const dropsShown = (t: number) => 1 - ramp(t, 8.7, 9.4);

// ---------- the steam's way from the generator to the jet ----------
/** points of the way when the tip is at `y`; the last one is the tip */
export function way(y: number): THREE.Vector3[] {
  const jet = (dx: number, dy: number, dz: number) =>
    new THREE.Vector3(JET_XZ.x + dx, y + dy, JET_XZ.y + dz);
  const out = TUBE_POINTS[0]!;
  return [
    new THREE.Vector3(out.x, GEN.waterY, out.z),
    ...TUBE_POINTS,
    jet(TRAP.dx, TRAP.inletTop, TRAP.dz),
    jet(TRAP.dx, TRAP.bodyY - TRAP.h / 2, TRAP.dz),
    jet(0, TRAP.jetUp, 0),
    jet(0, 0, 0),
  ];
}

// ---------- the rest of the bench ----------
export function rig(t: number) {
  const reset = t >= CLOSE.to;
  return {
    cut: pulse(t, 2.2, 3.1, CLOSE.from, CLOSE.to),
    lit: !reset,
    genT: reset ? 29 : P.ts,
    // back in the can, out of sight
    head: reset ? -0.05 : 0.05,
    thermo: reset ? 29 : temps(t).water,
    stir: 0.0055 * (1 - Math.cos((t - 4.9) * 5)) * pulse(t, 4.9, 5.3, 9.4, 9.9),
    /** the thermometer is lifted out while the equation stands in front of it, m */
    lift: 0.28 * pulse(t, 10.5, 11.2, 17.2, 18.2),
    /** 1 = theory light (room dark), 0 = the lab as the practical shows it */
    dark: pulse(t, 0.1, 1.3, 17.7, 19),
  };
}

/** The calorimeter: in the jacket; at the end lifted out onto the bench, where the lab starts. */
export function calAt(t: number, out: THREE.Vector3): THREE.Vector3 {
  const u = ramp(t, 17.6, 18.8);
  out.lerpVectors(CAL_IN_JACKET, CAL_ON_BENCH, ramp(u, 0.3, 1));
  // up over the jacket's rim first
  out.y += 0.095 * pulse(u, 0, 0.4, 0.55, 1);
  return out;
}

const HOME: Record<SetupItem, number> = { screen: 0, jacket: 0.35, supports: 0.4 };
/** 0 = built up on the bench, 1 = waiting in the tray, as the practical starts */
export const away = (item: SetupItem, t: number) => ramp(t, 17.9 + HOME[item], 18.75 + HOME[item]);

/** The ice container waits at the back, out of the picture, and comes to its place at the end. */
export const iceBoxAt = (t: number, home: THREE.Vector3, out: THREE.Vector3) =>
  out.set(0.32, 0, -0.25).lerp(home, ramp(t, 17.3, 18.4));

// ---------- camera: it runs with the steam from the flame to the jet, then stays at the water ----
const KEYS: CameraKey[] = [
  { t: 0, target: [-0.3, 0.19, -0.12], dir: [-0.45, 0.05, 1], fit: { w: 0.16, h: 0.3 } },
  { t: 0.85, target: [-0.285, 0.25, -0.12], dir: [-0.55, 0.16, 1], fit: { w: 0.15, h: 0.27 } },
  { t: 1.45, target: [-0.2, 0.325, -0.1], dir: [-0.7, 0.3, 0.85], fit: { w: 0.13, h: 0.22 } },
  { t: 2.05, target: [-0.05, 0.225, 0], dir: [-0.15, 0.16, 1], fit: { w: 0.12, h: 0.2 } },
  { t: 3.2, target: [-0.012, 0.11, 0], dir: [0.16, 0.16, 1], fit: { w: 0.09, h: 0.15 } },
  { t: 4.4, target: [-0.002, 0.056, 0], dir: [0.05, 0.12, 1], fit: { w: 0.064, h: 0.1 } },
  { t: 7, target: [-0.002, 0.052, 0], dir: [-0.12, 0.06, 1], fit: { w: 0.06, h: 0.095 } },
  { t: 9.6, target: [-0.001, 0.052, 0], dir: [-0.05, 0.14, 1], fit: { w: 0.062, h: 0.1 } },
  {
    t: 11.3,
    target: [0, 0.092, 0],
    dir: [0, 0.16, 1],
    fit: { w: 0.1, h: 0.2 },
    l: { fit: { w: 0.1, h: 0.17 } },
  },
  {
    t: 16.9,
    target: [0, 0.092, 0],
    dir: [0.08, 0.2, 1],
    fit: { w: 0.1, h: 0.2 },
    l: { fit: { w: 0.1, h: 0.17 } },
  },
];

export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
