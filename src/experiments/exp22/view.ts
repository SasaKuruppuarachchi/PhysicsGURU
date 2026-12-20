/**
 * What the eye sees along the bench, as angles (radians) from the eye's straight-ahead line: the
 * lens's outline, the image of the object pin seen through it, the search pin in front of it, and
 * with the mirror method the mirror and pin B's image in it. Every direction comes from a depth
 * along the rule and the eye's sideways offset, so parallax is not drawn in: it follows from
 * where the simulation puts each tip. Pure functions of the bench; the SVG draws them.
 */
import type { LensBench } from '../../sim/lensBench';
import { LENS_PARAMS as P } from '../../sim/lensParams';

/** lens radius, cm */
export const LENS_R = 2.5;
/** visible length of a pin's shaft, cm (the object pin; its image is |m| times this) */
export const PIN_LEN = 6;
/** a pin's thickness, cm */
export const PIN_W = 0.12;
/** the mirror's half width and its height above the axis, cm */
export const MIRROR_HALF = 3.3;
export const MIRROR_H = 5.6;
/** the eye cannot focus nearer than this (the near point), cm */
export const NEAR_POINT = 25;

export interface PinView {
  /** horizontal direction of the tip, rad (+: right) */
  x: number;
  /** angular length and thickness of the shaft, rad */
  len: number;
  w: number;
  /** the shaft goes up from the tip (an inverted image, a hanging pin) or down */
  up: boolean;
  /** depth from the eye, cm */
  depth: number;
}

export interface EyeScene {
  lens: { x: number; r: number };
  image: PinView | null;
  search: PinView | null;
  mirror: { x1: number; x2: number; h: number } | null;
  imageOfB: PinView | null;
  /** the nearest pin is nearer than the near point (it is seen blurred) */
  blurNear: number;
}

export function eyeScene(b: LensBench): EyeScene {
  const E = b.eyeAt();
  const s = b.state.eyeSide * P.eyeSideCm;
  const dir = (at: number, lateral = 0) => (lateral - s) / (at - E);
  const c = b.centre();
  const dL = c - E;
  const img = b.image();
  const di = img.at - E;
  const mirrorMode = b.state.mirror !== null;
  const pin = (at: number, m: number, up: boolean): PinView | null => {
    const d = at - E;
    if (!(d > 2) || !Number.isFinite(d)) return null;
    return {
      x: dir(at),
      len: (PIN_LEN * Math.abs(m)) / d,
      w: (PIN_W * Math.abs(m)) / d,
      up,
      depth: d,
    };
  };
  // the image of an upright object pin: inverted (shaft up) when real, upright when virtual
  const image = Number.isFinite(img.at) && di > 2 ? pin(img.at, img.m, img.m < 0) : null;
  const tip = b.searchTip();
  const search = !mirrorMode && tip !== null ? pin(tip, 1, false) : null;
  let mirror: EyeScene['mirror'] = null;
  let imageOfB: PinView | null = null;
  if (mirrorMode) {
    const at = b.state.mirror!;
    const d = at - E;
    if (d > 1) mirror = { x1: dir(at, -MIRROR_HALF), x2: dir(at, MIRROR_HALF), h: MIRROR_H / d };
    const bi = b.mirrorImageOfB();
    // B hangs tip-down, so its image in the mirror does too (shaft up from the tip)
    if (bi !== null) imageOfB = pin(bi, 1.5, true);
  }
  const nearest = search?.depth ?? (b.state.pinB !== null ? b.state.pinB - E : Infinity);
  return {
    lens: { x: dir(c), r: LENS_R / dL },
    image,
    search,
    mirror,
    imageOfB,
    blurNear: Math.max(0, NEAR_POINT - nearest),
  };
}

/** How blurred the card's picture of the distant window is: the card's distance from focus, cm. */
export function cardDefocus(b: LensBench, card: number): number {
  // the window is far on the object side, so its image forms |f| from the lens on the eye side
  return Math.abs(b.centre() - Math.abs(b.hidden.f) - card);
}
