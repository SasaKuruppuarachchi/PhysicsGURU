/**
 * "What if?" tests for Experiment 22(i) (D94): one real image of the convex lens found twice on the
 * same bench, with one thing changed. The search pin is put where it shows no parallax against the
 * image, and the distances are read on the rule, as in the practical. Pure TypeScript.
 */
import { LensBench, type LensKind } from './lensBench';
import { LENS_PARAMS as P } from './lensParams';
import { verdictOf } from './verdict';

export interface Setup22 {
  kind: LensKind;
  /** in the sheets' convention, cm: convex < 0, concave > 0 */
  f: number;
  /** from the lens to the object pin, cm */
  u: number;
  /** the search pin is left this much nearer the eye than the image, cm */
  short: number;
  /** a card over the upper half of the lens */
  half: boolean;
}

/** the lens stands in the middle of the rule, cm */
export const LENS_AT = 50;
/** a window across the road, cm: its light is almost parallel */
export const FAR_CM = 5000;

export const NORMAL: Setup22 = { kind: 'convex', f: -15, u: 40, short: 0, half: false };
const nearest = (x: number) => Math.round(x / P.readCm) * P.readCm;

/** One thing changed in each. */
export const CHANGES = {
  strong: { ...NORMAL, f: -10 },
  // the object where the usual image was
  swap: { ...NORMAL, u: 24 },
  window: { ...NORMAL, u: FAR_CM },
  half: { ...NORMAL, half: true },
  still: { ...NORMAL, short: 4 },
} satisfies Record<string, Setup22>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** A bench whose marks are true: no pin leans, the lens is over its mark. */
export function trueBench(kind: LensKind, f: number): LensBench {
  const b = new LensBench({ seed: 22, kind });
  Object.assign(b.hidden, { f, centreOffset: 0, lean: { object: 0, search: 0, pinB: 0 } });
  b.setLens(LENS_AT);
  return b;
}

/** The lens and the object in their places (a far window is beyond the rule). */
export function readyBench(s: Setup22): LensBench {
  const b = trueBench(s.kind, s.f);
  b.state.object = LENS_AT + s.u;
  b.setSearch(b.idealMatch()! - s.short);
  return b;
}

export interface Outcome22 {
  /** from the lens to the image as it is read, cm */
  v: number;
  /** the focal length worked out from this one pair, sheets' sign, cm */
  f: number;
}

/** 1/f = 1/v − 1/u, with the sheets' signs. */
export const focalFrom = (u: number, v: number): number => 1 / (1 / v - 1 / u);

export function runSetup(s: Setup22): Outcome22 {
  const b = readyBench(s);
  // a real image stands on the eye's side of the lens: v < 0
  const v = nearest(b.state.search! - b.state.lens);
  return { v: Math.abs(v), f: focalFrom(s.u, v) };
}

/** Tips further apart than this along the rule are seen to part, cm (as in the practical). */
export const CLEAR = P.tags.parallaxLeftCm;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
