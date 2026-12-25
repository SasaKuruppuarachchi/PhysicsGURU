/**
 * "What if?" tests for Experiment 32 (D94): the same cell circuit twice, with one thing changed.
 * The numbers a student sees come from these runs; the 3D scene plays the changed circuit with the
 * same steps. Pure TypeScript.
 */
import { computeVI, type ViReading } from './viCalc';
import { divisionOf, ViLab } from './viLab';
import { VI_PARAMS as P } from './viParams';
import { PRESS_S, takeReading, VI_SHEET_WIRES } from './viProcedure';
import { verdictOf } from './verdict';
import type { Wire } from './wiring';

export interface Setup {
  /** emf, V, and internal resistance, Ω, of what drives the circuit */
  E: number;
  r: number;
  wires: readonly Wire[];
  /** the fixed resistor that the calculation takes off, Ω */
  R1: number;
  /** how long the key is held down for a reading, s */
  press: number;
}

export const NORMAL: Setup = { E: 1.55, r: 0.95, wires: VI_SHEET_WIRES, R1: P.R1, press: PRESS_S };

/** The milliammeter at the other end of the loop: after R₁ and the rheostat. */
const AMMETER_LAST: readonly Wire[] = [
  { a: 'cell.+', b: 'r1.a' },
  { a: 'r1.b', b: 'rh.A' },
  { a: 'rh.C', b: 'amm.+' },
  { a: 'amm.-', b: 'key.a' },
  { a: 'key.b', b: 'cell.-' },
  { a: 'volt.+', b: 'rh.A' },
  { a: 'volt.-', b: 'rh.C' },
];
/** Straight from the milliammeter to the rheostat. */
const WITHOUT_R1: readonly Wire[] = [
  { a: 'cell.+', b: 'amm.+' },
  { a: 'amm.-', b: 'rh.A' },
  { a: 'rh.C', b: 'key.a' },
  { a: 'key.b', b: 'cell.-' },
  { a: 'volt.+', b: 'rh.A' },
  { a: 'volt.-', b: 'rh.C' },
];

/** One thing changed in each. */
export const CHANGES = {
  old: { ...NORMAL, r: 5 },
  /** two cells like the usual one, + of one to − of the other: both E and r add up */
  row: { ...NORMAL, E: 2 * NORMAL.E, r: 2 * NORMAL.r },
  last: { ...NORMAL, wires: AMMETER_LAST },
  noR1: { ...NORMAL, wires: WITHOUT_R1, R1: 0 },
  hold: { ...NORMAL, press: 60 },
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** The slider stands here in every test: 4 Ω of the rheostat in use. */
export const SLIDER = 4 / P.rheostatMax;

/** Wired, the slider set, the key still up. */
export function readyLab(s: Setup, dt?: number): ViLab {
  const lab = new ViLab({ seed: 32, dt });
  lab.hidden = { E0: s.E, r0: s.r };
  Object.assign(lab.state, { E: s.E, r: s.r });
  lab.setWires(s.wires);
  lab.setSlider(SLIDER);
  return lab;
}

export interface Outcome {
  /** the current while the key is still down at the end of the press, mA */
  I: number;
  /** V across the rheostat at that moment, mV */
  V: number;
  /** the points of the graph, as the student reads them */
  readings: ViReading[];
  /** r and E worked out from them */
  r: number;
  E: number;
}

/** Coarser steps for the six readings when the key is held for long: the page opens at once. */
const LONG_DT = 0.05;

/** Six readings as in the practical, spread over what both meters can show; the cell rests in between. */
function sixReadings(s: Setup): ViReading[] {
  const at = (slider: number) => readyLab(s).solve({ slider, keyDown: true });
  // no more than 95 % of the larger range of each meter
  const top = 0.95 * P.voltmeterRanges[1];
  const lo = Math.max(at(1).I * 1000, (s.E * 1000 - top) / (s.R1 + s.r));
  const hi = Math.min(at(0).I * 1000 - 3, 0.95 * P.ammeterRanges[1]);
  const dt = s.press > 10 ? LONG_DT : undefined;
  return Array.from({ length: 6 }, (_, i) =>
    takeReading(readyLab(s, dt), lo + ((hi - lo) * i) / 5, { press: s.press }),
  );
}

export function runSetup(s: Setup): Outcome {
  const lab = readyLab(s);
  lab.pressKey(true);
  lab.advance(s.press);
  const now = lab.solve();
  const readings = sixReadings(s);
  const found = computeVI(readings, s.R1)!;
  return { I: now.I * 1000, V: now.V * 1000, readings, r: found.r, E: found.E };
}

/** Each reading may be half a division (1 mA) out, so a difference must be more than two of these. */
export const CLEAR = divisionOf('amm', 1);
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
