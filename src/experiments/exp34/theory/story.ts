/**
 * Sheet 34's theory as pure functions of ONE time value (seconds): how hot the coil is, what the
 * electrons and the ions do in its wire, where the bridge balances, where the camera is. One
 * worked example of its own: R₀ = 90 Ω, α = 0.0040 per °C, 100 Ω in the box.
 */
import * as THREE from 'three';
import { flight, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { wireX } from '../../../apparatus/MetreBridge';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import { BEAKER_BASE } from '../scene/layout';

export const DURATION = 20;
/** the film waits here for the student's guess */
export const GUESS_AT = 5;
/** the wires are gone and everything goes to the tray from here on */
export const BACK = 18.3;

export const BEATS = [
  { at: 0, still: 2.4 },
  { at: 2.8, still: 4.4 },
  { at: GUESS_AT, still: 8 },
  { at: 8.7, still: 13.1 },
  { at: 13.6, still: 16.9 },
  { at: BACK, still: DURATION },
] as const;

// ---------- physics ----------
export const THETA = [27, 70] as const;
const R0 = 90;
const ALPHA = 0.004;
const R_BOX = 100;
export const theta = (t: number) =>
  THETA[0] + (THETA[1] - THETA[0]) * (ramp(t, 5.3, 7.9) - ramp(t, BACK, 19.4));
/** the coil's resistance, Ω, and the balance length it gives, cm */
export const resistance = (th: number) => R0 * (1 + ALPHA * th);
export const balance = (th: number) => (100 * resistance(th)) / (resistance(th) + R_BOX);
export const L = [balance(THETA[0]), balance(THETA[1])] as const;
/** 0 = as cold as the room, 1 = the hottest */
export const heat = (t: number) => (theta(t) - THETA[0]) / (THETA[1] - THETA[0]);

/**
 * How far the electrons have drifted, in ion spacings: at the same potential difference the drift
 * is as much slower as the resistance is larger. None is lost on the way.
 */
const DRIFT = 2.6;
const STEP = 0.02;
const WAY = (() => {
  const w = [0];
  for (let i = 0; i <= DURATION / STEP + 1; i++)
    w.push(w[i]! + (STEP * DRIFT * resistance(THETA[0])) / resistance(theta((i + 0.5) * STEP)));
  return w;
})();
export function drift(t: number): number {
  const x = Math.min(DURATION, Math.max(0, t)) / STEP;
  const i = Math.floor(x);
  return WAY[i]! + (WAY[i + 1]! - WAY[i]!) * (x - i);
}

// ---------- one turn of the coil, swollen until one can look into its wire ----------
/** the coil's axis in the beaker (apparatus/WaterBath.tsx) */
export const COIL_AT = BEAKER_BASE.clone().add(new THREE.Vector3(-0.008, 0.04, 0));
export const TURN = { R: 0.08, r: 0.024, small: 0.016 / 0.08 };
/** the front of the turn at full size: what the camera looks at */
export const WIRE = COIL_AT.clone().add(new THREE.Vector3(0, 0, TURN.R));
/** 0 = the coil as it is, 1 = its wire fills the picture */
export const open = (t: number) => pulse(t, 0.6, 1.9, 8.6, 9.2) + pulse(t, 13.7, 14.8, 18, 18.5);

// ---------- the bridge ----------
/** where the jockey is over the wire, cm, and how high above it, m: it is tapped, never dragged */
export function jockey(t: number): { x: number; up: number } {
  const [cold, hot] = L;
  const over = 57;
  const x = cold + (over - cold) * ramp(t, 10.95, 11.35) + (hot - over) * ramp(t, 12.05, 12.35);
  const up =
    0.02 * (pulse(t, 10.8, 11.05, 11.25, 11.5) + pulse(t, 11.9, 12.1, 12.25, 12.45)) +
    0.02 * (1 - ramp(t, 9.3, 9.6));
  return { x, up };
}
/** the needle, divisions: to one side, to the other, and still (drawn 5.5 divisions for 1 cm) */
export function needle(t: number): number {
  const { x, up } = jockey(t);
  const touch = 1 - THREE.MathUtils.smoothstep(up, 0.0005, 0.006);
  return t > 9 && t < BACK ? 5.5 * (x - balance(theta(t))) * touch : 0;
}
export const touching = (t: number) => t > 9.5 && t < 17 && jockey(t).up < 0.001;
/** the two balance points marked on the scale */
export const markOn = (i: number, t: number) =>
  pulse(t, [9.2, 12.4][i]!, [9.5, 12.7][i]!, 14.2, 14.6);
export const scaleX = (cm: number) => wireX(cm);

// ---------- apparatus ----------
export const lit = (t: number) => t > 5.2 && t < BACK - 0.2;
export const wired = (t: number) => 1 - ramp(t, BACK - 0.5, BACK - 0.1);
export const away = (t: number, wait: number) => ramp(t, BACK + wait, BACK + 1.1 + wait);
export const dark = (t: number) => pulse(t, 0.1, 1.2, BACK, 19.5);
/** how far behind the subject things stay visible, m */
export const depth = (t: number) =>
  0.45 - 0.38 * open(t) + 0.7 * (pulse(t, 8.55, 8.9, 9.4, 10) + pulse(t, 13.6, 13.9, 14.2, 14.7));

// ---------- camera: into the wire, out to the bridge, back into the wire ----------
const IN: Omit<CameraKey, 't'> = {
  target: [WIRE.x, WIRE.y + 0.012, WIRE.z],
  dir: [-0.2, 0.16, 1],
  fit: { w: 0.072, h: 0.09 },
  l: { target: [WIRE.x, WIRE.y, WIRE.z], fit: { w: 0.1, h: 0.075 } },
};
const BRIDGE: Omit<CameraKey, 't'> = {
  // from the left: the galvanometer's lead then hangs clear of both marks
  target: [0.074, 0.02, 0.066],
  dir: [-0.44, 1.25, 1],
  fit: { w: 0.2, h: 0.25 },
  l: { target: [0.05, 0.02, 0.105], dir: [-0.5, 1.4, 1], fit: { w: 0.24, h: 0.2 } },
};
const LAW: Omit<CameraKey, 't'> = {
  ...IN,
  target: [WIRE.x, WIRE.y + 0.026, WIRE.z],
  dir: [-0.15, 0.16, 1],
  fit: { w: 0.085, h: 0.09 },
};
const KEYS: CameraKey[] = [
  { t: 0, target: [-0.4, 0.23, -0.33], dir: [-0.45, 0.3, 1], fit: { w: 0.18, h: 0.28 } },
  { t: 1.9, ...IN, dir: [-0.35, 0.18, 1] },
  { t: 5.2, ...IN },
  { t: 8.5, ...IN, dir: [-0.05, 0.14, 1] },
  // the whole circuit for a moment: the coil in the bath and the bridge it is joined to
  { t: 9.15, target: [-0.17, 0.11, -0.14], dir: [-0.25, 0.8, 1], fit: { w: 0.44, h: 0.5 } },
  { t: 10, ...BRIDGE },
  { t: 13.5, ...BRIDGE, dir: [-0.38, 1.25, 1] },
  { t: 14.9, ...LAW },
  { t: 18, ...LAW, dir: [0, 0.16, 1] },
];
export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
