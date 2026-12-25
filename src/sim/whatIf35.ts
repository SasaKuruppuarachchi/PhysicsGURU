/**
 * "What if?" tests for Experiment 35 (D94): the same potentiometer twice, with one thing changed.
 * The numbers a student sees come from these runs; the 3D scene plays the changed one with the same
 * steps. Pure TypeScript.
 */
import { PotentiometerLab } from './potLab';
import { POT_PARAMS as P } from './potParams';
import { ratioA } from './potCalc';
import { verdictOf } from './verdict';

export interface Setup {
  /** the cell whose balance length is asked for (E₁): emf, V, and internal resistance, Ω */
  E1: number;
  r1: number;
  /** the 4 V power pack instead of the accumulator */
  pack: boolean;
  /** a box in series with the driver, Ω */
  R0: number;
  /** the jockey was dragged this many times along the first metre of the wire */
  drags: number;
}

export const NORMAL: Setup = { E1: 1.5, r1: 2, pack: false, R0: 0, drags: 0 };

/** One thing changed in each. */
export const CHANGES = {
  pack: { ...NORMAL, pack: true },
  box: { ...NORMAL, R0: 5 },
  /** as large as a lemon cell's */
  bigR: { ...NORMAL, r1: 1700 },
  /** a rechargeable AA cell, marked 1.2 V */
  recharge: { ...NORMAL, E1: 1.2 },
  drag: { ...NORMAL, drags: 50 },
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** Wired, the driver's key closed, the jockey lifted near A, the protective resistor in. */
export function readyLab(s: Setup): PotentiometerLab {
  const lab = new PotentiometerLab({ seed: 35, kind: 'compare' });
  lab.hidden = {
    rhoPerCm: 20 / P.wireCm,
    endA: 0.01,
    endB: 0.01,
    endACm: 0.2,
    endBCm: 0.2,
    accE0: 2.05,
    accR: 0.05,
    cells: { L: { E0: s.E1, r0: s.r1 }, D: { E0: 1.08, r0: 3 } },
  };
  const { L, D } = lab.hidden.cells;
  Object.assign(lab.state, {
    accE: lab.hidden.accE0,
    cells: { L: { E: L.E0, r: L.r0 }, D: { E: D.E0, r: D.r0 } },
  });
  lab.setDriver(s.pack, s.R0);
  for (let i = 0; i < s.drags; i++) {
    lab.moveJockey(0);
    lab.press(true);
    lab.moveJockey(100);
    lab.press(false);
  }
  lab.setDriverKey(true);
  lab.setQ('C');
  lab.moveJockey(TAPS[0]!);
  return lab;
}

/** The jockey is tried here one after the other, cm from A, before the fine balance. */
export const TAPS: readonly number[] = [10, 60, 110, 160, 210, 260, 310, 360, 395];

export interface Outcome {
  /** balance lengths, cm to 0.1 */
  l1: number;
  l2: number;
  /** E₁/E₂ as worked out from them */
  ratio: number;
  /** the current through the galvanometer when the jockey touches at x, µA (protective resistor in) */
  curve: { x: number; uA: number }[];
}

const mm = (cm: number) => Math.round(cm * 10) / 10;

export function runSetup(s: Setup): Outcome {
  const lab = readyLab(s);
  lab.press(true);
  const curve: Outcome['curve'] = [];
  const l1 = mm(lab.balancePoint()!);
  for (const x of [...Array.from({ length: 20 }, (_, i) => i * 20 + 0.1), 399.9, l1].sort(
    (a, b) => a - b,
  )) {
    lab.state.x = x; // (not moved: a pressed jockey would scrape)
    curve.push({ x, uA: lab.galvoCurrent() * 1e6 });
  }
  lab.press(false);
  lab.setQ('D');
  const l2 = mm(lab.balancePoint()!);
  return { l1, l2, ratio: ratioA(l1, l2)!.ratio, curve };
}

/** A balance length is good to 0.3 cm on this wire, so a difference must be more than two of these. */
export const CLEAR = 2 * P.tags.offBalanceCm;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
