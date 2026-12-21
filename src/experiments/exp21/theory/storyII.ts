/**
 * Sheet 21(ii): the theory as pure functions of time. The prism bends the light towards its base;
 * as the table turns, the deviation d shrinks, stops at d_m and grows again. Every angle comes
 * from the refraction formula at the angle of incidence of that moment.
 */
import { flight, linear, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import type { Pose } from './Bench';
import { apexAt, cross, DM, I_MIN, intoTelescope, LENS_X, refracted, type P2 } from './optics';

export const DURATION = 19.5;
export const GUESS_AT = 5.7;
export const BACK = 17.8;
export const BEATS = [
  { at: 0, still: 3 },
  { at: 3.3, still: GUESS_AT - 0.1 },
  { at: GUESS_AT, still: 9 },
  { at: 10, still: 12 },
  { at: 12.6, still: 16.6 },
  { at: BACK, still: DURATION },
] as const;

/** rays that go through both faces at every angle of the film, metres off the beam's middle */
export const HEIGHTS = [0.0085, 0.0105, 0.0125];
const OUT = 0.34;
/** angle of incidence at the start, at the guess, and when the turning ends, degrees */
const I = { start: 78, guess: 62, end: 33 };

export const incidence = (t: number) =>
  I.start +
  (I.guess - I.start) * (0.6 * linear(t, 3.4, GUESS_AT) + 0.4 * ramp(t, 3.4, GUESS_AT)) +
  (I.end - I.guess) * (0.7 * linear(t, GUESS_AT + 0.1, 9.5) + 0.3 * ramp(t, GUESS_AT + 0.1, 9.5)) +
  (I_MIN - I.end) * ramp(t, 9.9, 10.8);

export const ray = (t: number, h = HEIGHTS[1]!) => refracted(h, incidence(t), OUT);
/** it looks along the straight way until it turns onto the light: through d_m */
const telescope = (t: number) => -DM * ramp(t, 13, 14.2);
export const paths = (t: number): P2[][] =>
  HEIGHTS.map((h) => intoTelescope(ray(t, h).path, telescope(t)));
/** the deviation now, degrees */
export const deviation = (t: number) => ray(t).d;
/** where the way in and the way out cross, drawn as straight lines */
export function corner(t: number): P2 {
  const r = ray(t);
  return cross(r.path[0]!, 0, r.path[2]!, -r.d);
}
export const head = (t: number) =>
  (0 - LENS_X) * linear(t, 1.1, 2) + (OUT + 0.03) * linear(t, 2, 2.9);
export const shown = (t: number) => 1 - ramp(t, BACK - 0.3, BACK);
export const straight = (t: number) => ramp(t, 2, 2.6) * shown(t);
export const angleD = (t: number) => ramp(t, 2.4, 3) * shown(t);
/** the turning point stays marked while the light swings on */
export const least = (t: number) => pulse(t, 7.2, 7.6, 10.2, 10.6);
/** the equal angles on the two sides, and the prism's own angle */
export const equal = (t: number) => pulse(t, 10.4, 11, 12.7, 13);
export const edge = (t: number) => pulse(t, 13, 13.5, BACK - 0.3, BACK);

export const pose = (t: number): Pose => ({
  telescope: telescope(t),
  // the prism stands the same way on the table all the time
  table: I_MIN - incidence(t),
  apex: apexAt(incidence(t)),
  lampOn: t < BACK,
  home: ramp(t, BACK, BACK + 1.2),
});

export const dark = (t: number) => pulse(t, 0.1, 1.2, BACK - 0.1, BACK + 1.2);

const H = 0.165;
const KEYS: CameraKey[] = [
  { t: 0, target: [-0.17, 0.14, 0], dir: [0.3, 0.6, 1], fit: { w: 0.33, h: 0.3 } },
  { t: 1.4, target: [-0.05, H, 0], dir: [-1, 1.6, 0.4], fit: { w: 0.13, h: 0.16 } },
  { t: 2.8, target: [0.018, H, 0.014], dir: [-1, 2.3, 0], fit: { w: 0.125, h: 0.16 } },
  { t: 5.7, target: [0.018, H, 0.016], dir: [-1, 2.4, 0], fit: { w: 0.135, h: 0.17 } },
  { t: 9.6, target: [0.018, H, 0.016], dir: [-1, 2.4, 0], fit: { w: 0.135, h: 0.17 } },
  { t: 10.8, target: [0.008, H, 0.008], dir: [-1, 2.8, 0], fit: { w: 0.092, h: 0.125 } },
  { t: 12.7, target: [0.008, H, 0.008], dir: [-1, 2.8, 0], fit: { w: 0.088, h: 0.12 } },
  { t: 13.6, target: [0.022, H, 0.014], dir: [-1, 2.4, 0], fit: { w: 0.16, h: 0.19 } },
  { t: BACK - 0.2, target: [0.022, H, 0.014], dir: [-1, 2.3, 0.1], fit: { w: 0.16, h: 0.19 } },
];
export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
