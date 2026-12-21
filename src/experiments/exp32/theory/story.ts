/**
 * Sheet 32's theory (the emf E and internal resistance r of a dry cell) as pure functions of ONE
 * time value (seconds), for the sheet's own circuit: the current passes through the cell too, so a
 * part of E is spent inside it, and the more current it sends the less is left for the voltmeter.
 */
import * as THREE from 'three';
import { flight, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';

export const DURATION = 19.8;
export const GUESS_AT = 5.8;
export const BACK = 17.7;
export const BEATS = [
  { at: 0, still: 2.2 },
  { at: 3, still: 4.8 },
  { at: GUESS_AT, still: 8.4 },
  { at: 9.4, still: 13.3 },
  { at: 14, still: 15.4 },
  { at: 15.65, still: 16.8 },
  { at: BACK, still: DURATION },
] as const;

// ---------- physics: one worked cell, tired enough for its r to be seen (not the student's) ----
export const P = { E: 1.5, r: 2.5, R1: 10, low: 0.04, high: 0.1 };

/** the rheostat's slider is moved: 40 mA → 100 mA, back, and again with the potentials shown */
const turned = (t: number) => pulse(t, 6, 7.4, 9.3, 9.9) + ramp(t, 11.7, 12.9);
/** the key is let go when everything is over */
export const keyDown = (t: number) => t < BACK - 0.2;
export function circuit(t: number) {
  if (!keyDown(t)) return { I: 0, V: 0, R: 100 };
  const I = P.low + (P.high - P.low) * turned(t);
  // the sheet's relation: E = I r + I R₁ + V
  const V = P.E - I * (P.r + P.R1);
  return { I, V, R: V / I };
}
/** the slider as a share of the 100 Ω coil; at the end it stands where step 1 finds it */
export const slider = (t: number) =>
  t < BACK - 0.2 ? circuit(t).R / 100 : circuit(BACK - 0.3).R / 100 + ramp(t, BACK, BACK + 0.8);

/** How far the charges have moved round the loop, m: their speed goes with the current. */
const SPEED = 1.3; // m/s for each ampere
const DT = 0.02;
let moved: number[] | null = null;
export function drift(t: number): number {
  if (!moved) {
    moved = [0];
    for (let i = 0; i * DT < DURATION; i++)
      moved.push(moved[i]! + circuit((i + 0.5) * DT).I * SPEED * DT);
  }
  const x = Math.max(0, t / DT);
  const i = Math.min(moved.length - 2, Math.floor(x));
  return moved[i]! + (moved[i + 1]! - moved[i]!) * (x - i);
}

// ---------- apparatus ----------
/** 1 = the cell's front half cut away */
export const open = (t: number) => pulse(t, 0.3, 1.1, BACK - 0.7, BACK - 0.1);
export const charges = (t: number) => ramp(t, 0.2, 0.6) - ramp(t, BACK - 0.5, BACK - 0.2);
/** the wires are the student's work of step 2: gone before the parts leave */
export const wires = (t: number) => 1 - ramp(t, BACK - 0.35, BACK + 0.05);
export const away = (i: number, t: number) => ramp(t, BACK + 0.05 * i, BACK + 1 + 0.05 * i);
export const dark = (t: number) => pulse(t, 0.05, 0.9, BACK - 0.1, BACK + 1.2);

// ---------- E, shared out ----------
/** a block as tall as a voltage, m for each volt */
export const TALL = 0.085;
/** E rises out of the cell, then its parts go to where they are spent */
export const risen = (t: number) => pulse(t, 9.5, 10.2, BACK - 0.7, BACK - 0.3);
export const shared = (t: number) => ramp(t, 10.5, 11.4);
export interface Block {
  /** middle of its foot */
  foot: THREE.Vector3;
  /** V */
  size: number;
}
const FEET = {
  r: new THREE.Vector3(0, 0.046, 0.148),
  R1: new THREE.Vector3(-0.128, 0.026, -0.05),
  V: new THREE.Vector3(0.004, 0.099, -0.162),
};
/** the three parts of E: one on another in the cell, then each at its place */
export function blocks(t: number): { r: Block; R1: Block; V: Block } {
  const { I, V } = circuit(t);
  const u = shared(t);
  const r = I * P.r;
  const R1 = I * P.R1;
  const move = (to: THREE.Vector3, below: number) => {
    const foot = FEET.r.clone();
    foot.y += below * TALL;
    foot.lerp(to, u);
    foot.y += 0.05 * Math.sin(Math.PI * u);
    return foot;
  };
  return {
    r: { foot: FEET.r.clone(), size: r },
    R1: { foot: move(FEET.R1, r), size: R1 },
    V: { foot: move(FEET.V, r + R1), size: V },
  };
}

// ---------- camera ----------
const wideL: CameraKey['l'] = { fit: { w: 0.37, h: 0.4 } };
const flat = { w: 0.385, h: 0.38 };
const KEYS: CameraKey[] = [
  { t: 0, target: [0, 0.03, 0.154], dir: [0.5, 0.5, 1], fit: { w: 0.12, h: 0.14 } },
  { t: 1.3, target: [0, 0.03, 0.154], dir: [0.18, 0.4, 1], fit: { w: 0.078, h: 0.08 } },
  { t: 2.7, target: [0, 0.03, 0.154], dir: [-0.1, 0.42, 1], fit: { w: 0.08, h: 0.08 } },
  { t: 4.2, target: [0, 0.03, 0], dir: [0.02, 1.15, 1], fit: flat, l: wideL },
  { t: 5.8, target: [0, 0.03, -0.01], dir: [0, 1.15, 1], fit: flat, l: wideL },
  { t: 8.9, target: [0, 0.03, -0.01], dir: [0.03, 1.15, 1], fit: flat, l: wideL },
  { t: 10.3, target: [0, 0.06, 0.02], dir: [0.12, 0.72, 1], fit: { w: 0.35, h: 0.36 }, l: wideL },
  { t: 12.6, target: [0, 0.06, 0.01], dir: [0.2, 0.72, 1], fit: { w: 0.37, h: 0.36 }, l: wideL },
  { t: 17.2, target: [0, 0.06, 0.01], dir: [0.05, 0.78, 1], fit: { w: 0.37, h: 0.36 }, l: wideL },
];
export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
