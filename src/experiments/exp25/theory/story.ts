/**
 * Sheet 25's theory as pure functions of ONE time value (seconds): how hot the gas is, where the
 * open limb stands, what the mercury does, where the camera is. The gas is ideal and fills the
 * bulb; the mercury moves at once, as in src/sim/gasLab.ts. One worked example of its own: the
 * barometer reads 760 mm, and 25 °C more at the same volume is 70 mm more, twice.
 */
import * as THREE from 'three';
import { flight, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { RULE0, TUBE_X } from '../../../apparatus/Manometer';
import { GAS_PARAMS } from '../../../sim/gasParams';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import { BULB_AT, BULB_LIFT, LAYOUT } from '../scene/layout';

export const DURATION = 20;
/** the film waits here for the student's guess */
export const GUESS_AT = 5.2;
/** the flame is out and everything goes back to the start of step 1 from here on */
export const BACK = 18.5;

export const BEATS = [
  { at: 0, still: 2.6 },
  { at: 3.2, still: GUESS_AT },
  { at: GUESS_AT, still: 8.2 },
  { at: 8.9, still: 11.3 },
  { at: 11.8, still: 14.1 },
  { at: 14.6, still: 16.9 },
  { at: BACK, still: DURATION },
] as const;

// ---------- physics ----------
const K0 = 273.15;
/** the three temperatures, °C, equally far apart */
export const THETA = [27, 52, 77] as const;
/** barometer, M above C at the first temperature (mercury at P), mm; the bulb, cm³ */
const H_ATM = 760;
const H_ROOM = 80;
const BULB_CM3 = 60;
const P_ROOM = H_ATM + H_ROOM;
/** the level difference with the mercury at P (constant volume), mm */
export const hAt = (theta: number) => P_ROOM * ((theta + K0) / (THETA[0] + K0)) - H_ATM;

export function theta(t: number): number {
  const d = THETA[1] - THETA[0];
  return THETA[0] + d * (ramp(t, 5.7, 8.3) + ramp(t, 12, 13.9) - 2 * ramp(t, BACK, 19.4));
}

/** The open limb: moved only by the hand. Up once, then so that the mercury stays at P. */
function limbAbove(t: number): number {
  if (t < 12) return H_ROOM + (hAt(THETA[1]) - H_ROOM) * ramp(t, 9.5, 11);
  return hAt(theta(t));
}

/** The mercury: C is `d` mm below P, M as far above its own place (equal tubes). */
export function manometer(t: number) {
  const P = GAS_PARAMS.pointerMm;
  const a = H_ATM + limbAbove(t);
  const pv = (P_ROOM * BULB_CM3 * (theta(t) + K0)) / (THETA[0] + K0);
  // (a + 2d)(V + A d) = pv, with A in cm³ per mm of tube
  const A = GAS_PARAMS.closedCm2 / 10;
  const b = 2 * BULB_CM3 + A * a;
  const d = (-b + Math.sqrt(b * b - 8 * A * (BULB_CM3 * a - pv))) / (4 * A);
  const limb = P + limbAbove(t);
  return { c: P - d, m: limb + d, limb, h: limb - P + 2 * d };
}

/** Way gone by a molecule of unit speed at θR: the speed goes with the root of T, exactly. */
const STEP = 0.02;
const WAY = (() => {
  const w = [0];
  for (let i = 0; i <= DURATION / STEP + 1; i++)
    w.push(w[i]! + STEP * speed(theta((i + 0.5) * STEP)));
  return w;
})();
export function speed(th: number): number {
  return Math.sqrt((th + K0) / (THETA[0] + K0));
}
export function way(t: number): number {
  const x = Math.min(DURATION, Math.max(0, t)) / STEP;
  const i = Math.floor(x);
  return WAY[i]! + (WAY[i + 1]! - WAY[i]!) * (x - i);
}
/** 0 = as cold as the room, 1 = the hottest */
export const heat = (t: number) => (theta(t) - THETA[0]) / (THETA[2] - THETA[0]);

// ---------- apparatus ----------
export const lit = (t: number) => t > 5.4 && t < BACK - 0.3;
/** the inside made visible: molecules, thin glass, clear water */
export const inside = (t: number) => pulse(t, 0.4, 1.4, BACK - 0.2, BACK + 0.5);
/** the net push of the gas (its pressure above the air's), shown as arrows */
export const push = (t: number) =>
  pulse(t, 1.7, 2.3, 9.2, 9.7) + pulse(t, 14.7, 15.2, BACK - 0.3, BACK);
/** the bulb is lifted out of the water, where step 1 finds it */
export const bulbLift = (t: number) => BULB_LIFT * ramp(t, BACK + 0.2, 19.6);
export const away = (t: number, wait: number) => ramp(t, BACK + wait, BACK + 1.1 + wait);
/** level marks beside M: one for each temperature */
export const markOn = (i: number, t: number) =>
  pulse(t, [4.2, 11, 13.8][i]!, [4.6, 11.3, 14][i]!, 14.5, 14.8);
/** the drawn level difference */
export const bracketOn = (t: number) => pulse(t, 9, 9.4, 11.9, 12.2);
/** how far behind the subject things stay visible, m: only the board behind the two tubes */
export const depth = (t: number) => 0.42 - 0.26 * pulse(t, 8.9, 9.8, 14.5, 15.3);
export const dark = (t: number) => pulse(t, 0.1, 1.2, BACK, 19.6);

export const yMm = (mm: number) => RULE0 + mm / 1000;
const at = LAYOUT.manometer;
export const C_AXIS = new THREE.Vector3(at.x - TUBE_X, 0, at.z);
export const M_AXIS = new THREE.Vector3(at.x + TUBE_X, 0, at.z);

// ---------- camera ----------
const bulb = BULB_AT.toArray();
/** from behind the bath along to the manometer: the gas and the mercury in one picture */
const BOTH: Omit<CameraKey, 't'> = {
  target: [-0.165, 0.305, -0.13],
  dir: [-0.92, -0.02, 0.39],
  fit: { w: 0.16, h: 0.37 },
  l: { target: [-0.13, 0.278, -0.13], dir: [-0.88, 0, 0.5], fit: { w: 0.24, h: 0.27 } },
};
/** a little lower, for the flame, once the guess is out of the way */
const HEATING: Omit<CameraKey, 't'> = {
  ...BOTH,
  target: [-0.165, 0.272, -0.134],
  dir: [-0.94, -0.02, 0.35],
  fit: { w: 0.15, h: 0.355 },
  l: { ...BOTH.l, target: [-0.13, 0.27, -0.13] },
};
const TUBES: Omit<CameraKey, 't'> = {
  target: [0.066, 0.473, -0.14],
  dir: [-0.25, 0.04, 1],
  fit: { w: 0.15, h: 0.35 },
  l: { target: [0.06, 0.515, -0.14], fit: { w: 0.2, h: 0.375 } },
};
/** the bulb low in the picture: the relation stands over it */
const LAW: Omit<CameraKey, 't'> = {
  target: [BULB_AT.x, BULB_AT.y + 0.022, BULB_AT.z],
  dir: [0, 0.14, 1],
  fit: { w: 0.095, h: 0.1 },
  l: { target: bulb },
};
const KEYS: CameraKey[] = [
  { t: 0, target: [-0.262, 0.24, -0.12], dir: [0.35, 0.3, 1], fit: { w: 0.17, h: 0.27 } },
  { t: 1.5, target: bulb, dir: [-0.1, 0.1, 1], fit: { w: 0.075, h: 0.075 } },
  { t: 3.1, target: bulb, dir: [-0.5, 0.06, 0.9], fit: { w: 0.068, h: 0.07 } },
  { t: 4.8, ...BOTH },
  { t: 5.3, ...BOTH },
  { t: 6.4, ...HEATING },
  { t: 8.7, ...HEATING },
  { t: 9.8, ...TUBES },
  { t: 14.45, ...TUBES, dir: [-0.12, 0.04, 1] },
  { t: 15.5, ...LAW, dir: [-0.3, 0.1, 1] },
  { t: 18.3, ...LAW },
];
export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
