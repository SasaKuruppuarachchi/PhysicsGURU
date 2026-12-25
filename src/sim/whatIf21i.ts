/**
 * "What if?" tests for Experiment 21(i) (D94): the angle of the prism measured twice on the same
 * spectrometer, with one thing changed. The telescope goes from the image reflected by one face to
 * the other, and both verniers are read each time, as in the practical. Pure TypeScript.
 */
import { prismAngleMin, turnedMin, vernierOf, wrap180 } from './spectroCalc';
import { SPECTRO_PARAMS as P } from './spectroParams';
import { SCREWS, Spectrometer, type SpectroHidden } from './spectrometer';
import { verdictOf } from './verdict';

/** Schott N-BK7, a common crown glass, for the yellow light of sodium (589.3 nm). */
export const N_CROWN = 1.5167;

/** Radius of the circle that the verniers are read on, mm (SPECTRO.scaleInner … scaleOuter). */
export const SCALE_R_MM = 85;
/** How far each vernier can be out when the scale's centre is `mm` off the axis, degrees. */
export const offCentreDeg = (mm: number): number => (Math.atan(mm / SCALE_R_MM) * 180) / Math.PI;

export interface Setup21 {
  hidden: SpectroHidden;
  /** the prism table's turn before the first reading, degrees */
  table: number;
  /** the table slips by this between the two readings, degrees */
  slip: number;
}

/** A well-made, well-adjusted spectrometer. */
export const IDEAL: SpectroHidden = {
  A: 60,
  n: N_CROWN,
  scaleOffset: 200,
  ecc: 0,
  eccPhase: 0,
  eyeStar: 5,
  telStar: 10,
  colStar: 10,
  faceLean: { AB: 0, AC: 0 },
  placeI: 66,
};

export const NORMAL: Setup21 = { hidden: IDEAL, table: 0, slip: 0 };

/** One thing changed in each. */
export const CHANGES = {
  sharp: { ...NORMAL, hidden: { ...IDEAL, A: 45 } },
  glass: { ...NORMAL, hidden: { ...IDEAL, n: 1.62 } },
  turned: { ...NORMAL, table: 10 },
  slip: { ...NORMAL, slip: 2 },
  centre: { ...NORMAL, hidden: { ...IDEAL, ecc: offCentreDeg(1) } },
} satisfies Record<string, Setup21>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** The spectrometer adjusted and lit, with nothing on its table. */
export function adjusted(hidden: SpectroHidden, sheet: 'i' | 'ii'): Spectrometer {
  const b = new Spectrometer({ seed: 21, sheet });
  Object.assign(b.hidden, structuredClone(hidden));
  Object.assign(b.state, {
    lampOn: true,
    lampAtSlit: true,
    eyepiece: hidden.eyeStar,
    objective: hidden.telStar,
    collimator: hidden.colStar,
    slit: P.slitGoodMm[0] * 2,
    telescope: 0,
    telClamped: false,
    table: 0,
    prism: null,
  });
  for (const k of SCREWS) b.setScrew(k, 0);
  return b;
}

/** Ready for the first reading: the prism's apex to the collimator, the telescope on face AC. */
export function readyBench(s: Setup21): Spectrometer {
  const b = adjusted(s.hidden, 'i');
  b.placePrism('apex');
  b.turnTable(s.table);
  pointAt(b, 'reflectAC');
  return b;
}

/** Where the light reflected by a face goes, degrees in (−180, 180]. */
export function reflectedAt(b: Spectrometer, kind: 'reflectAB' | 'reflectAC'): number {
  return wrap180(b.images().find((i) => i.kind === kind)!.at);
}
function pointAt(b: Spectrometer, kind: 'reflectAB' | 'reflectAC'): void {
  b.setTelescope(reflectedAt(b, kind));
}

/** Both verniers, read as the student reads them, arc-minutes. */
export const readBoth = (b: Spectrometer): [number, number] => [
  vernierOf(b.reading(1)).totalMin,
  vernierOf(b.reading(2)).totalMin,
];

export interface Outcome21 {
  /** the telescope's turn by vernier V₁, by V₂ and their mean, degrees */
  v1: number;
  v2: number;
  turned: number;
  /** the angle of the prism the student would work out, degrees */
  A: number;
}

export function runSetup(s: Setup21): Outcome21 {
  const b = readyBench(s);
  const Q = readBoth(b);
  b.turnTable(s.slip);
  pointAt(b, 'reflectAB');
  const R = readBoth(b);
  const t1 = turnedMin(R[0], Q[0]);
  const t2 = turnedMin(R[1], Q[1]);
  return { v1: t1 / 60, v2: t2 / 60, turned: (t1 + t2) / 120, A: prismAngleMin(t1, t2) / 60 };
}

/** An angle is the difference of two readings, each good to the least count (1′). */
export const CLEAR = (4 * P.leastCountMin) / 60;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
