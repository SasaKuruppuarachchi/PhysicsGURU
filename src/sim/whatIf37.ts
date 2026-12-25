/**
 * "What if?" tests for Experiment 37 (D94): the same potentiometer twice, with one thing changed.
 * The numbers a student sees come from these runs; the 3D scene plays the changed one with the same
 * steps. Pure TypeScript.
 */
import { PotentiometerLab } from './potLab';
import { POT_PARAMS as P } from './potParams';
import { computeInternal, type InternalReading } from './potCalc';
import { verdictOf } from './verdict';

export interface Setup {
  /** what hangs from A: internal resistance, Ω (E is 1.5 V in every test) */
  r: number;
  /** the driver's emf, V */
  driver: number;
  /** k₁ closed: the cell drives a current through the box R */
  k1: boolean;
  /** k₁ has been closed this long before each balance, s */
  before: number;
  /** k₂ is never closed: the protective resistor stays in */
  protect: boolean;
}

export const NORMAL: Setup = { r: 2, driver: 2.05, k1: true, before: 0, protect: false };

/** One thing changed in each. */
export const CHANGES = {
  old: { ...NORMAL, r: 6 },
  /** two such cells, + to + and − to −: the same emf, half the resistance */
  side: { ...NORMAL, r: NORMAL.r / 2 },
  open: { ...NORMAL, k1: false },
  driver: { ...NORMAL, driver: 1.8 },
  hold: { ...NORMAL, before: 120 },
  protect: { ...NORMAL, protect: true },
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** The balance length is asked for with this in the box; then the others, to see the curve, Ω. */
export const ASKED = 5;
export const BOX: readonly number[] = [ASKED, 8, 12, 20, 30, 40, 50];

/** Wired, the driver's key closed, R in the box, the jockey lifted. */
export function readyLab(s: Setup): PotentiometerLab {
  const lab = new PotentiometerLab({ seed: 37, kind: 'internal' });
  lab.hidden = {
    rhoPerCm: 20 / P.wireCm,
    endA: 0.01,
    endB: 0.01,
    endACm: 0.2,
    endBCm: 0.2,
    accE0: s.driver,
    accR: 0.05,
    cells: { L: { E0: 1.5, r0: s.r }, D: { E0: 1.08, r0: 3 } },
  };
  Object.assign(lab.state, {
    accE: s.driver,
    cells: { L: { E: 1.5, r: s.r }, D: { E: 1.08, r: 3 } },
  });
  lab.setDriverKey(true);
  lab.setBoxTo(ASKED);
  lab.setLoad(s.k1);
  lab.setShortProtect(!s.protect);
  return lab;
}

const mm = (cm: number) => Math.round(cm * 10) / 10;

/** The balance length now, cm to 0.1. */
export const balance = (lab: PotentiometerLab) => mm(lab.balancePoint()!);

export interface Outcome {
  /** the balance length with R = ASKED, cm */
  l: number;
  /** all of them, R rising */
  readings: InternalReading[];
  /** r from the graph of 1/l against 1/R, Ω (0 when l never changes) */
  r: number;
}

export function runSetup(s: Setup): Outcome {
  const readings = BOX.map((R) => {
    const lab = readyLab(s);
    lab.setBoxTo(R);
    lab.advance(s.before);
    return { R, l: balance(lab) };
  });
  return { l: readings[0]!.l, readings, r: computeInternal(readings)?.r ?? 0 };
}

/** A balance length is good to 0.3 cm on this wire, so a difference must be more than two of these. */
export const CLEAR = 2 * P.tags.offBalanceCm;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
