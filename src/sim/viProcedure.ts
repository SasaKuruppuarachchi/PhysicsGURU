/**
 * Ideal (and deliberately poor) ways of doing sheet 32, used by tests and auto-fill. The ideal
 * follows the sheet: wires as in Fig. 32.1; both meters on the range that fits; the rheostat
 * from the top (smallest current) down in steps of about 25 mA; the key pressed only long
 * enough for the needles to settle, then released; each meter read to half a division.
 */
import type { Wire } from './wiring';
import { VI_PARAMS as P } from './viParams';
import { divisionOf, fullScale, type Meter, type ViLab } from './viLab';
import type { ViReading } from './viCalc';

/** The sheet's own wiring: cell + → ammeter + → ammeter − → R₁ → rheostat (A … slider C) →
 * key → cell −, the voltmeter across the rheostat with + where the current enters (A). */
export const VI_SHEET_WIRES: readonly Wire[] = [
  { a: 'cell.+', b: 'amm.+' },
  { a: 'amm.-', b: 'r1.a' },
  { a: 'r1.b', b: 'rh.A' },
  { a: 'rh.C', b: 'key.a' },
  { a: 'key.b', b: 'cell.-' },
  { a: 'volt.+', b: 'rh.A' },
  { a: 'volt.-', b: 'rh.C' },
];

/** seconds the key is held for one reading (the needles settle well within it) */
export const PRESS_S = 2;
/** seconds the key is left open between readings */
export const REST_S = 20;

/** A meter read as a careful student does: to the nearest half division. */
export function readMeter(lab: ViLab, m: Meter): number {
  const d = divisionOf(m, lab.state.range[m]) / 2;
  return Math.round(lab.indicated(m) / d) * d;
}

/** The smallest range a value fits on (with a margin), for each meter. */
export function bestRange(m: Meter, value: number): number {
  const ranges = m === 'amm' ? P.ammeterRanges : P.voltmeterRanges;
  const i = ranges.findIndex((fs) => Math.abs(value) <= 0.95 * fs);
  return i < 0 ? ranges.length - 1 : i;
}

export interface ViRunOptions {
  /** target currents, mA [ideal: 6 steps of 25 mA from the top of the rheostat] */
  targets?: readonly number[];
  /** hold the key down this long for each reading, s [ideal PRESS_S] */
  press?: number;
  /** rest between readings, s [ideal REST_S] */
  rest?: number;
  /** pick the finer range when a value fits [ideal true] */
  ranges?: boolean;
}

/**
 * The six currents the ideal student aims at: from the top of the rheostat up in steps of
 * 25 mA, or evenly over what the cell can give when that is less than 125 mA (E/(r + R₁) can be
 * as low as about 130 mA).
 */
export function idealTargets(lab: ViLab): number[] {
  const I = (slider: number) => Math.abs(lab.solve({ slider, keyDown: true }).I) * 1000;
  const first = Math.ceil((I(1) + 2) / 5) * 5;
  const step = Math.min(P.tags.stepMA, Math.floor((I(0) - 3 - first) / 5));
  return Array.from({ length: 6 }, (_, i) => first + i * step);
}

/** One reading: set the slider for about `mA`, press, settle, read both meters, release. */
export function takeReading(
  lab: ViLab,
  mA: number,
  o: { press?: number; ranges?: boolean } = {},
): ViReading {
  lab.setSlider(lab.sliderFor(mA));
  if (o.ranges ?? true) {
    const sol = lab.solve({ keyDown: true });
    lab.setRange('amm', bestRange('amm', sol.I * 1000));
    lab.setRange('volt', bestRange('volt', sol.V * 1000));
  }
  lab.pressKey(true);
  lab.advance(o.press ?? PRESS_S);
  const r = { V: readMeter(lab, 'volt'), I: readMeter(lab, 'amm') };
  lab.pressKey(false);
  return r;
}

/** The whole procedure after wiring: six readings. */
export function runIdeal(lab: ViLab, o: ViRunOptions = {}): ViReading[] {
  lab.setWires(VI_SHEET_WIRES);
  const targets = o.targets ?? idealTargets(lab);
  const out: ViReading[] = [];
  for (const mA of targets) {
    out.push(takeReading(lab, mA, o));
    lab.advance(o.rest ?? REST_S);
  }
  return out;
}

/** Full scale of the range a meter is on now (mA or mV). */
export function rangeNow(lab: ViLab, m: Meter): number {
  return fullScale(m, lab.state.range[m]);
}
