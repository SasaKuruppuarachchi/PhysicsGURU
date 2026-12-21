/**
 * Sheet 31's theory (Searle's method) as pure functions of ONE time value (seconds). Steam heats
 * one end of the lagged rod; the readings climb and stop; heat still flows, the same through every
 * section, and the cooling water carries it away.
 */
import { flight, linear, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { SEARLE } from '../../../apparatus/Searle';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';

export const DURATION = 19.8;
/** the readings have stopped: the film waits here for the student's guess */
export const GUESS_AT = 6.3;
export const BEATS = [
  { at: 0, still: 2.3 },
  { at: 2.8, still: 4 },
  { at: GUESS_AT, still: 8.6 },
  { at: 9.4, still: 11.4 },
  { at: 12, still: 14.9 },
  { at: 15.45, still: 16.6 },
  { at: 17.8, still: DURATION },
] as const;

// ---------- physics: one worked rod (not the student's), solved once along its length ----------
/** copper, d = 10 cm, 4 cm thick, 2 g of water a second: 50 W along the rod and into the water */
export const P = { k: 400, D: 0.04, d: 0.1, flow: 0.002, Sw: 4200, theta4: 28, steam: 100 };
const AREA = (Math.PI * P.D * P.D) / 4;
const START = 29;
const N = 41;
const DX = 0.2 / (N - 1);
/** W/K: steam into the rod's end; the last 5 cm of the rod into the coil's water */
const TO_ROD = 20.1;
const TO_WATER = 1.0026;
const COIL = 30;
const STEP = 0.08;
const EVERY = 10;
const LAST = 1200;

interface Snap {
  /** temperature at the nodes, °C */
  T: number[];
  /** heat a second through the section after each node, W */
  q: number[];
  /** the water where it leaves, °C */
  out: number;
}
let snaps: Snap[] | null = null;

/** The rod warms up: heat conducted from node to node, the rest warms the copper. */
function solve(): Snap[] {
  const rows: Snap[] = [];
  const T: number[] = Array.from({ length: N }, () => START);
  const C = 8960 * 385 * AREA * DX;
  const G = (P.k * AREA) / DX;
  const steps = Math.round(LAST / STEP);
  const every = Math.round(EVERY / STEP);
  for (let n = 0; n <= steps; n++) {
    // the water runs from the free end (inlet) towards the coil's start (outlet)
    let w = P.theta4;
    const loss = T.map(() => 0);
    for (let i = N - 1; i >= COIL; i--) {
      loss[i] = (TO_WATER / (N - COIL)) * (T[i]! - w);
      w += loss[i]! / (P.flow * P.Sw);
    }
    const q = T.map((x, i) => (i < N - 1 ? G * (x - T[i + 1]!) : 0));
    if (n % every === 0) rows.push({ T: [...T], q, out: w });
    for (let i = 0; i < N; i++) {
      const into = i ? q[i - 1]! : TO_ROD * (P.steam - T[0]!);
      T[i]! += ((into - q[i]! - loss[i]!) * STEP) / (C * (i === 0 || i === N - 1 ? 0.5 : 1));
    }
  }
  return rows;
}

const STEADY_AT = 4.7;
/** the twenty minutes of warming up pass in under four seconds */
function snapAt(t: number): [Snap, Snap, number] {
  snaps ??= solve();
  const u = linear(t, 0.9, STEADY_AT);
  const x = u * u * u * (snaps.length - 1);
  const i = Math.min(snaps.length - 2, Math.floor(x));
  return [snaps[i]!, snaps[i + 1]!, x - i];
}
const along = (v: number[], x: number) => {
  const s = Math.min(N - 1.001, Math.max(0, (x - SEARLE.rodFrom) / DX));
  const i = Math.floor(s);
  return v[i]! + (v[i + 1]! - v[i]!) * (s - i);
};
/** the rod's temperature at x (the rig's own metres), °C */
export function rodT(x: number, t: number): number {
  const [a, b, f] = snapAt(t);
  return along(a.T, x) * (1 - f) + along(b.T, x) * f;
}
/** heat a second through the section at x, W */
export function heatFlow(x: number, t: number): number {
  const [a, b, f] = snapAt(t);
  const at = Math.min(x, SEARLE.coilFrom - DX);
  return along(a.q, at) * (1 - f) + along(b.q, at) * f;
}
export function outletT(t: number): number {
  const [a, b, f] = snapAt(t);
  return a.out * (1 - f) + b.out * f;
}
/** in the steady state, W: along the rod, and carried off by the water */
export const POWER = (P.k * AREA * 10) / P.d;

// ---------- apparatus ----------
export const BACK = 17.8;

/** 0 = the lagged rod closed, 1 = its front half taken away */
export const open = (t: number) => pulse(t, 0.7, 1.9, BACK - 0.5, BACK + 0.2);
/** the thermometers, the tank and the beaker leave: the student sets them up in step 1 */
export const gone = (t: number) => ramp(t, BACK - 0.2, BACK + 0.5);
/** the beaker comes under the coil's outlet with the hose */
export const catching = (t: number) => pulse(t, 11.5, 12.5, BACK, BACK + 0.8);
/** water in the beaker, 0 … 1 */
export const fill = (t: number) => 0.62 * linear(t, 12.4, 17.6);

/** how much of the heat's arrows is shown: hidden while the student guesses */
export const arrows = (t: number) =>
  pulse(t, 1.6, 2, 5, 5.5) + pulse(t, GUESS_AT + 0.05, GUESS_AT + 0.4, BACK - 0.6, BACK - 0.2);
/** the three sections and the heat through them */
export const sections = (t: number) => pulse(t, 6.9, 7.4, 9.1, 9.5);
export const water = (t: number) => pulse(t, 9.2, 9.8, BACK - 0.6, BACK - 0.2);

export const dark = (t: number) => pulse(t, 0.1, 1.2, BACK - 0.1, BACK + 1.2);

// ---------- camera ----------
/** landscape: the tops of the threads in the picture; the beaker's foot in it */
const TALL: CameraKey['l'] = { target: [-0.05, 0.195, -0.06], fit: { w: 0.25, h: 0.42 } };
const LOW: CameraKey['l'] = { target: [-0.03, 0.09, 0], fit: { w: 0.27, h: 0.38 } };
const KEYS: CameraKey[] = [
  { t: 0, target: [-0.04, 0.17, -0.05], dir: [-0.45, 0.4, 1], fit: { w: 0.34, h: 0.42 } },
  {
    t: 1.9,
    target: [-0.085, 0.125, -0.06],
    dir: [-0.6, 0.34, 1],
    fit: { w: 0.2, h: 0.24 },
  },
  {
    t: 3.6,
    target: [-0.05, 0.165, -0.06],
    dir: [-0.3, 0.3, 1],
    fit: { w: 0.255, h: 0.4 },
    l: TALL,
  },
  {
    t: 6.3,
    target: [-0.05, 0.165, -0.06],
    dir: [-0.22, 0.3, 1],
    fit: { w: 0.25, h: 0.4 },
    l: TALL,
  },
  { t: 7.4, target: [-0.055, 0.105, -0.06], dir: [-0.2, 0.32, 1], fit: { w: 0.19, h: 0.22 } },
  { t: 9.2, target: [-0.05, 0.105, -0.06], dir: [-0.05, 0.34, 1], fit: { w: 0.19, h: 0.22 } },
  { t: 10.4, target: [0.04, 0.11, -0.06], dir: [0.35, 0.4, 1], fit: { w: 0.15, h: 0.2 } },
  { t: 11.6, target: [0.04, 0.11, -0.05], dir: [0.4, 0.42, 1], fit: { w: 0.15, h: 0.2 } },
  { t: 12.8, target: [-0.03, 0.13, 0], dir: [0.12, 0.62, 1], fit: { w: 0.27, h: 0.4 }, l: LOW },
  { t: 17.4, target: [-0.03, 0.13, 0], dir: [0.02, 0.62, 1], fit: { w: 0.27, h: 0.4 }, l: LOW },
];
export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
