/**
 * Sheet 25's procedure, scripted: the ideal run (and variations) used by the accuracy tests and
 * by the stages' auto-fill. Heat to each temperature, hold it with the small flame while
 * stirring, set the mercury in C back to P, read the thermometer and h; then the same while the
 * bath cools. Pure TypeScript.
 */
import type { GasLab } from './gasLab';
import { GAS_PARAMS as P } from './gasParams';
import type { GasColumn, GasReading } from './gasCalc';
import { roundTo } from './instruments';

/** wait at a held temperature before reading, s (the gas catches up: a few time constants) */
export const HOLD_S = 180;
/** turn the flame down this far before the target, °C */
export const LEAD_C = 0.4;

export interface RunOptions {
  holdS?: number;
  stir?: boolean;
  /** read without setting C back to P [ideal false] */
  noReset?: boolean;
  falling?: boolean;
}

export function wait(lab: GasLab, seconds: number, stir = true): void {
  let left = seconds;
  while (left > 1e-9) {
    const d = Math.min(P.stirS, left);
    if (stir) lab.stir();
    lab.advance(d);
    left -= d;
  }
}

export function readThermo(lab: GasLab): number {
  return roundTo(lab.bath.thermo, P.thermoDivision);
}

/** h as read on the rule (both levels to 1 mm) */
export function readH(lab: GasLab): number {
  const l = lab.levels();
  return roundTo(l.m, P.ruleDivision) - roundTo(l.c, P.ruleDivision);
}

export function heatTo(lab: GasLab, target: number, stir = true, lead = LEAD_C): void {
  lab.setFlame('high');
  for (let i = 0; i < 20_000 && lab.bath.thermo < target - lead; i++) wait(lab, 1, stir);
  lab.setFlame('hold');
}

export function coolTo(lab: GasLab, target: number, stir = true, lead = LEAD_C): void {
  lab.setFlame('off');
  for (let i = 0; i < 200_000 && lab.bath.thermo > target + lead; i++) {
    wait(lab, 1, stir);
    // keep the mercury out of the capillary: follow the falling pressure down
    if (lab.offMark() > 5) lab.setLimb(lab.limbForMark());
  }
  lab.setFlame('hold');
}

export function readAt(lab: GasLab, reset = true): GasReading {
  if (reset) lab.setLimb(lab.limbForMark());
  return { theta: readThermo(lab), h: readH(lab) };
}

/** The ideal run: rising readings at the room and every target, then falling ones. */
export function runIdeal(lab: GasLab, o: RunOptions = {}): GasColumn[] {
  const stir = o.stir ?? true;
  const holdS = o.holdS ?? HOLD_S;
  const cols: GasColumn[] = [];
  for (const target of P.targets) {
    heatTo(lab, target, stir);
    wait(lab, holdS, stir);
    cols.push({ up: readAt(lab, !o.noReset) });
  }
  if (o.falling ?? true) {
    const top = P.targets[P.targets.length - 1]!;
    lab.setFlame('high');
    for (let i = 0; i < 20_000 && lab.bath.thermo < top + 4; i++) {
      wait(lab, 1, stir);
      // rising pressure pushes the mercury down C: keep it near P on the way up
      if (!o.noReset && lab.offMark() < -20) lab.setLimb(lab.limbForMark());
    }
    for (let k = P.targets.length - 1; k >= 0; k--) {
      const target = P.targets[k]!;
      coolTo(lab, target, stir);
      wait(lab, holdS, stir);
      cols[k]!.down = readAt(lab, !o.noReset);
    }
  }
  lab.setFlame('off');
  return cols;
}
