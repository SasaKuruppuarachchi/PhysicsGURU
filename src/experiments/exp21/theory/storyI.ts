/**
 * Sheet 21(i): the theory as pure functions of time. Parallel light meets the prism's edge, each
 * face turns its half of the light through A, and the telescope turns through 2A between the two.
 */
import { flight, linear, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import type { Pose } from './Bench';
import { cross, EDGE, intoTelescope, LENS_X, reflected, type P2 } from './optics';

export const DURATION = 18.5;
export const GUESS_AT = 3.5;
/** the apparatus goes to its places for step 1 */
export const BACK = 16.8;
export const BEATS = [
  { at: 0, still: 3.2 },
  { at: GUESS_AT, still: 5.4 },
  { at: 6, still: 9 },
  { at: 10, still: 12.2 },
  { at: 12.7, still: 15.6 },
  { at: BACK, still: DURATION },
] as const;

/** rays of the parallel beam, metres off its middle: half of them on each face */
export const HEIGHTS = [0.004, 0.008, 0.012, -0.004, -0.008, -0.012];
const OUT = 0.3;
const PATHS: P2[][] = HEIGHTS.map((h) => reflected(h, OUT).path);
/** the two directions of the reflected light, degrees: +A and −A about the way it came */
export const P_AT = reflected(1e-3, OUT).at;
export const Q_AT = reflected(-1e-3, OUT).at;
export const APEX: P2 = [-EDGE, 0];
/** the middle rays of the two beams, drawn backwards, meet here */
export const MEET = cross(PATHS[1]![1]!, P_AT, PATHS[4]![1]!, Q_AT);

export const paths = (t: number) => PATHS.map((p) => intoTelescope(p, telescope(t)));

const TO_FACE = -EDGE - LENS_X;
/** how far along its way the light has come, m */
export const head = (t: number) =>
  TO_FACE * 0.98 * linear(t, 1.1, 2.3) + (OUT + 0.06) * ramp(t, GUESS_AT + 0.1, 5.4);
export const shown = (t: number) => 1 - ramp(t, BACK - 0.3, BACK);

export const SWEEP = { from: 6.3, to: 8.7 };
const telescope = (t: number) =>
  100 + (P_AT - 100) * ramp(t, 4.9, 5.9) + (Q_AT - P_AT) * ramp(t, SWEEP.from, SWEEP.to);
/** what the telescope has turned through, degrees */
export const turned = (t: number) => P_AT - Math.min(P_AT, telescope(t));

export const pose = (t: number): Pose => ({
  telescope: telescope(t),
  table: 0,
  apex: 180,
  lampOn: t < BACK,
  home: ramp(t, BACK, BACK + 1.2),
});

/** the two verniers light up while they are named */
export const verniers = (t: number) => pulse(t, 13.4, 13.9, BACK - 0.3, BACK);

/** the angles: at the prism's edge, then the turn of each half of the light */
export const edge = (t: number) => pulse(t, 1.9, 2.4, BACK - 0.3, BACK);
export const half = (t: number, second: boolean) =>
  second ? ramp(t, 11.2, 11.9) : ramp(t, 10.4, 11.1);
export const straight = (t: number) => ramp(t, 9.9, 10.5) * shown(t);

export const dark = (t: number) => pulse(t, 0.1, 1.2, BACK - 0.1, BACK + 1.2);

const H = 0.165;
const KEYS: CameraKey[] = [
  { t: 0, target: [-0.17, 0.14, 0], dir: [0.3, 0.6, 1], fit: { w: 0.33, h: 0.3 } },
  { t: 1.5, target: [-0.07, H, 0], dir: [-1, 1.5, 0.5], fit: { w: 0.14, h: 0.17 } },
  { t: 2.8, target: [-0.024, H, 0], dir: [-1, 2.3, 0.04], fit: { w: 0.08, h: 0.115 } },
  { t: 3.7, target: [-0.02, H, 0], dir: [-1, 2.4, 0], fit: { w: 0.085, h: 0.115 } },
  { t: 5.7, target: [0.02, H, 0], dir: [-1, 2.4, 0], fit: { w: 0.2, h: 0.23 } },
  { t: 9.2, target: [0.024, H, 0], dir: [-1, 2.4, 0], fit: { w: 0.21, h: 0.23 } },
  { t: 10.4, target: [0.006, H, 0], dir: [-1, 2.6, 0], fit: { w: 0.115, h: 0.14 } },
  { t: 12.5, target: [0.006, H, 0], dir: [-1, 2.6, 0], fit: { w: 0.11, h: 0.135 } },
  { t: 13.6, target: [0.016, H, 0], dir: [-1, 2.4, 0], fit: { w: 0.19, h: 0.21 } },
  { t: BACK - 0.2, target: [0.016, H, 0], dir: [-1, 2.3, 0.1], fit: { w: 0.19, h: 0.21 } },
];
export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
