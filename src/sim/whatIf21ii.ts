/**
 * "What if?" tests for Experiment 21(ii) (D94): minimum deviation measured twice on the same
 * spectrometer, with one thing changed. The table is turned until the refracted image turns back,
 * as in the practical, then the refracted and the direct image are read on both verniers.
 * Pure TypeScript.
 */
import { meanMin, refractiveIndex, wrap180 } from './spectroCalc';
import type { SpectroHidden, Spectrometer } from './spectrometer';
import { verdictOf } from './verdict';
import { adjusted, CLEAR, IDEAL, N_CROWN, readBoth } from './whatIf21i';

/** The same crown glass (Schott N-BK7) for the violet light of mercury (404.7 nm). */
export const N_VIOLET = 1.5302;
/** A denser flint glass. */
export const N_FLINT = 1.62;
export const N_WATER = 1.333;

export interface Setup21ii {
  hidden: SpectroHidden;
  /** the table is turned until the image turns back (minimum deviation) */
  search: boolean;
  /** the light goes through the prism the other way round, so it bends to the other side */
  mirrored: boolean;
}

export const NORMAL: Setup21ii = { hidden: IDEAL, search: true, mirrored: false };
const n = (value: number): Setup21ii => ({ ...NORMAL, hidden: { ...IDEAL, n: value } });

/** One thing changed in each. */
export const CHANGES = {
  flint: n(N_FLINT),
  violet: n(N_VIOLET),
  // light goes from water into glass, so the ratio of the two counts
  water: n(N_CROWN / N_WATER),
  narrow: { ...NORMAL, hidden: { ...IDEAL, A: 45 } },
  early: { ...NORMAL, search: false },
  other: { ...NORMAL, mirrored: true },
} satisfies Record<string, Setup21ii>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** The prism as it is first placed: light falls on one face at `placeI` degrees. */
export function placedBench(s: Setup21ii): Spectrometer {
  const b = adjusted(s.hidden, 'ii');
  b.placePrism('refract', s.hidden.placeI);
  if (s.mirrored) {
    // the mirror image of the usual place, in the line of the collimator
    b.state.prism = { ...b.state.prism!, flip: false };
    b.state.table = 0;
    b.turnTable(180 + s.hidden.placeI - b.faceNormal('AB')!);
  }
  follow(b);
  return b;
}

/** Where the light leaves the prism, degrees in (−180, 180]: clockwise is negative. */
export const outAt = (b: Spectrometer): number => wrap180(b.refracted()!.at);

function follow(b: Spectrometer): void {
  b.setTelescope(outAt(b));
}

/** the table is turned in steps of this, degrees */
const STEP = 0.05;

/** Turns the table one way until the image turns back, and stops there. Returns the table's turn. */
export function findMinimum(b: Spectrometer, mirrored: boolean): number {
  const step = mirrored ? -STEP : STEP;
  const from = b.state.table;
  let least = Math.abs(outAt(b));
  for (;;) {
    b.turnTable(step);
    const d = Math.abs(outAt(b));
    if (d >= least) break;
    least = d;
  }
  b.turnTable(-step);
  follow(b);
  return wrap180(b.state.table - from);
}

export interface Outcome21ii {
  /** the deviation measured, degrees */
  dm: number;
  /** the refractive index the student would work out */
  n: number;
}

export function runSetup(s: Setup21ii): Outcome21ii {
  const b = placedBench(s);
  if (s.search) findMinimum(b, s.mirrored);
  const Q = readBoth(b);
  b.removePrism();
  b.setTelescope(0);
  const R = readBoth(b);
  const turned = (a: number, c: number) => Math.abs(wrap180((a - c) / 60)) * 60;
  const dm = meanMin(turned(Q[0], R[0]), turned(Q[1], R[1]));
  return { dm: dm / 60, n: refractiveIndex(s.hidden.A * 60, dm) };
}

export { CLEAR };
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
