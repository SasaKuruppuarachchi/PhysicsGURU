/**
 * Ideal (and deliberately rushed) ways of doing sheet 34, used by tests and auto-fill. The ideal
 * follows the sheet: heat with stirring to each temperature, hold it with a small flame, keep
 * stirring until the coil has caught up, choose R so the balance is near the middle, balance
 * (protected first, then fine), read l to the millimetre and θ to half a degree. Then heat a
 * little past the top, and take the falling readings at the same temperatures on the way down.
 */
import type { AlphaLab } from './alphaLab';
import { ALPHA_PARAMS as P } from './alphaParams';
import { balanceIdeal } from './bridgeProcedure';
import { rTheta, type AlphaColumn, type AlphaReading } from './alphaCalc';
import { roundTo } from './instruments';

/** a held temperature is waited on (stirring) this long before balancing, s */
export const HOLD_S = 120;
/** heating stops this far below the target (the water runs on as the thermometer catches up), °C */
export const LEAD_C = 0.4;

export interface RunOptions {
  /** wait at each held temperature, s [ideal HOLD_S] */
  holdS?: number;
  /** stir [ideal true] */
  stir?: boolean;
  /** balance while the flame is still full (no hold) [ideal false] */
  rush?: boolean;
  /** take the falling readings [ideal true] */
  falling?: boolean;
}

/** Advance in pieces of a few seconds, tapping the stirrer each time if stirring. */
export function wait(lab: AlphaLab, seconds: number, stir = true): void {
  let left = seconds;
  while (left > 1e-9) {
    const d = Math.min(P.stirS, left);
    if (stir) lab.stir();
    lab.advance(d);
    left -= d;
  }
}

/** The thermometer read to its division. */
export function readThermo(lab: AlphaLab): number {
  return roundTo(lab.bath.thermo, P.thermoDivision);
}

/** Heat (flame full) until the thermometer is near `target`, then hold. */
export function heatTo(lab: AlphaLab, target: number, stir = true, lead = LEAD_C): void {
  lab.setFlame('high');
  for (let i = 0; i < 20_000 && lab.bath.thermo < target - lead; i++) wait(lab, 1, stir);
  lab.setFlame('hold');
}

/** Let the bath cool (flame off) until the thermometer is near `target`, then hold. */
export function coolTo(lab: AlphaLab, target: number, stir = true, lead = LEAD_C): void {
  lab.setFlame('off');
  for (let i = 0; i < 200_000 && lab.bath.thermo > target + lead; i++) wait(lab, 1, stir);
  lab.setFlame('hold');
}

/** The box value that puts the balance near the middle for an estimate of Rθ, Ω. */
export function boxFor(estimate: number): number {
  return Math.max(1, Math.min(210, Math.round(estimate)));
}

/** One balance at the present temperature: set the box, balance, read l, and θ at that moment. */
export function readAt(lab: AlphaLab, estimate: number): AlphaReading | null {
  const R = boxFor(estimate);
  lab.setBoxTo(R);
  const l = balanceIdeal(lab);
  if (l === null) return null;
  return { theta: readThermo(lab), l, R };
}

/** The whole sheet: θR, then the targets rising, then falling. One column per temperature. */
export function runIdeal(lab: AlphaLab, o: RunOptions = {}): AlphaColumn[] {
  const stir = o.stir ?? true;
  const holdS = o.holdS ?? HOLD_S;
  const cols: AlphaColumn[] = [];
  // a first guess of the coil from a coarse balance with 100 Ω in the box
  lab.setBoxTo(100);
  const l0 = balanceIdeal(lab) ?? 50;
  let estimate = rTheta(100, l0);
  const take = (): AlphaReading => {
    const r = readAt(lab, estimate)!;
    estimate = rTheta(r.R, r.l);
    return r;
  };
  cols.push({ up: take() });
  for (const target of P.targets) {
    if (o.rush) {
      lab.setFlame('high');
      for (let i = 0; i < 20_000 && lab.bath.thermo < target; i++) wait(lab, 1, stir);
    } else {
      heatTo(lab, target, stir);
      wait(lab, holdS, stir);
    }
    cols.push({ up: take() });
  }
  if (o.falling ?? true) {
    const top = P.targets[P.targets.length - 1]!;
    lab.setFlame('high');
    for (let i = 0; i < 20_000 && lab.bath.thermo < top + 2; i++) wait(lab, 1, stir);
    for (let k = P.targets.length - 1; k >= 0; k--) {
      const target = P.targets[k]!;
      if (o.rush) {
        lab.setFlame('off');
        for (let i = 0; i < 200_000 && lab.bath.thermo > target; i++) wait(lab, 1, stir);
      } else {
        coolTo(lab, target, stir);
        wait(lab, holdS, stir);
      }
      cols[k + 1]!.down = take();
    }
  }
  lab.setFlame('off');
  return cols;
}
