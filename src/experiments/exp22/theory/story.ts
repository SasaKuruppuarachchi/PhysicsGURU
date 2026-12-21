/**
 * Sheets 22(i) and 22(ii): the theory as pure functions of time. One object pin, one lens, the
 * rays, the image, and how an image that cannot be touched is found with a pin (no parallax).
 * Places follow the sheets' formula 1/v − 1/u = 1/f, distances positive towards the object.
 */
import type { Shot } from '../../../engine/theory';
import { flight, linear, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { AXIS_H, benchX } from '../../../apparatus/OpticalBench';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import type { Variant } from '../content';

export const LENS_CM = 50;

/** (i) convex, a real image; (ii) concave, a virtual one matched in the plane mirror. */
export const OPTICS = {
  i: { f: -15, u: 25 },
  ii: { f: 15, u: 15 },
} as const;
export function imageOf(v: Variant) {
  const { f, u } = OPTICS[v];
  const dist = 1 / (1 / u + 1 / f);
  return { v: dist, at: LENS_CM + dist, m: dist / u };
}
/** (ii) the mirror, and where pin B must stand for its image to be on the lens's image, cm */
export const MIRROR_CM = 42;
export const B_CM = 2 * MIRROR_CM - imageOf('ii').at;

export const DURATION = 19;
export const GUESS_AT = 3.4;
export const BEATS = [
  { at: 0, still: 2.4 },
  { at: GUESS_AT, still: 6.6 },
  { at: 7, still: 9.2 },
  { at: 10, still: 11.6 },
  { at: 12.5, still: 14.6 },
  { at: 15.2, still: 16.4 },
  { at: 17.4, still: DURATION },
] as const;

const BACK = 17.4;

/** Light runs from the object pin's tip to the lens, then on (0 … 1 of each leg). */
export const rays = (t: number) => ({
  into: linear(t, 1.1, 2.6),
  on: ramp(t, GUESS_AT + 0.1, 5.2),
  /** (ii) traced back to where they seem to come from */
  traced: ramp(t, 5.2, 6.2),
  /** put out while the student's eye looks along the bench: the light would run into it */
  shown: 1 - pulse(t, 7.1, 7.6, 12.4, 13) - ramp(t, BACK - 0.4, BACK),
});

/** The image stands where the rays meet once they have met. */
export const image = (t: number, v: Variant) =>
  ramp(t, v === 'i' ? 5 : 6, v === 'i' ? 5.7 : 6.6) * (1 - ramp(t, BACK - 0.4, BACK));

/** The matching pin (search pin, or pin B), cm: first beside the image, then slid onto it. */
export function pinAt(t: number, v: Variant): number {
  const end = v === 'i' ? imageOf('i').at : B_CM;
  const start = end + (v === 'i' ? 9 : -9);
  return start + (end - start) * ramp(t, 10, 10.9);
}
/** 0 = waiting, 1 = on the bench */
export const pinIn = (t: number) => pulse(t, 6.5, 7.3, BACK, BACK + 0.8);

/** seen from the eye itself: pin B and its clamp stand in the way of its image */
export const inEye = (t: number) => t > 7.8 && t < 12.6;

export const away = (item: string, t: number): number => {
  const leave = { lens: 0.2, screen: 0, object: 0.12 }[item] ?? 0.1;
  return ramp(t, BACK + leave, BACK + 0.9 + leave);
};

export const dark = (t: number) => pulse(t, 0.1, 1.2, BACK - 0.1, BACK + 1);

// ---------- camera ----------
const H = AXIS_H;
/** the eye of beat 4 is this far behind the pin, m */
const EYE = 0.2;

function keys(v: Variant): CameraKey[] {
  const img = benchX(imageOf(v).at);
  const obj = benchX(LENS_CM + OPTICS[v].u);
  const mid = v === 'i' ? (img + obj) / 2 : -0.02;
  const wide = v === 'i' ? 0.52 : 0.44;
  // portrait looks along the bench, so that its length runs up the tall screen; landscape side on
  const side = (x: number, w: number): CameraKey['l'] => ({
    target: [x, H - 0.01, 0],
    dir: [-0.12, 0.22, 1],
    fit: { w, h: 0.2 },
  });
  const eye = v === 'i' ? { x: img + 0.02, d: EYE } : { x: img, d: 0.27 };
  const look: CameraKey = {
    t: 0,
    target: [eye.x, H, 0],
    dir: [-1, 0.03, 0.002],
    fit: { w: 0.02, h: eye.d * 0.728 },
  };
  return [
    { t: 0, target: [obj - 0.03, H - 0.02, 0], dir: [0.9, 0.5, 1], fit: { w: 0.24, h: 0.24 } },
    { t: 1.2, target: [obj - 0.035, H - 0.01, 0], dir: [1, 0.4, 0.55], fit: { w: 0.12, h: 0.18 } },
    { t: 2.7, target: [0.01, H - 0.01, 0], dir: [0.9, 0.3, 0.75], fit: { w: 0.12, h: 0.18 } },
    { t: 3.6, target: [-0.01, H - 0.01, 0], dir: [0.4, 0.28, 1], fit: { w: 0.16, h: 0.18 } },
    v === 'i'
      ? { t: 5.4, target: [img + 0.03, H, 0], dir: [-0.8, 0.32, 0.9], fit: { w: 0.15, h: 0.18 } }
      : { t: 5.6, target: [0.03, H, 0], dir: [-0.65, 0.32, 1], fit: { w: 0.17, h: 0.18 } },
    v === 'i'
      ? { t: 7, target: [img + 0.02, H, 0], dir: [-0.95, 0.26, 0.6], fit: { w: 0.13, h: 0.17 } }
      : { t: 7, target: [0.02, H, 0], dir: [-0.85, 0.28, 0.8], fit: { w: 0.15, h: 0.17 } },
    { ...look, t: 8 },
    { ...look, t: 12.3 },
    {
      t: 13.4,
      target: [mid, H - 0.05, 0],
      dir: [-0.95, 0.85, 0.75],
      fit: { w: wide, h: 0.4 },
      l: side(mid, v === 'i' ? 0.78 : 0.62),
    },
    {
      t: BACK - 0.2,
      target: [mid, H - 0.05, 0],
      dir: [-0.8, 0.85, 0.85],
      fit: { w: wide, h: 0.4 },
      l: side(mid, v === 'i' ? 0.78 : 0.62),
    },
  ];
}

const flights = {
  i: flight(keys('i'), CAMERA_PRESETS.setup, DURATION, FOV),
  ii: flight(keys('ii'), CAMERA_PRESETS.setup, DURATION, FOV),
};

/** The student's head moves from side to side (two swings), m. */
export const swing = (t: number) =>
  0.024 *
  (pulse(t, 8, 8.2, 9.8, 10) * Math.sin((t - 8) * 4.8) +
    pulse(t, 10.9, 11.1, 12.1, 12.3) * Math.sin((t - 10.9) * 5));

export function shotOf(v: Variant) {
  return (t: number, w: number, h: number): Shot => {
    const s = flights[v](t, w, h);
    s.position.z += swing(t);
    return s;
  };
}
