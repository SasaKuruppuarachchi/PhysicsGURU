/**
 * Ideal (and deliberately poor) ways of balancing the metre bridge, used by tests and auto-fill.
 * The ideal follows the sheet: k₂ closed only while balancing; with R′ just changed, a coarse
 * balance first with the protective resistor in (k₁ open); then k₁ closed for the fine balance,
 * tapping the jockey (never dragging it); l read to the millimetre; k₂ opened again.
 */
import type { MetreBridgeLab } from './bridgeLab';

/** seconds a tap of the jockey lasts (the needle settles enough to see its side) */
export const TAP_S = 0.6;
/** fine balance to this, cm (the mm scale) */
export const FINE_CM = 0.05;

/** Tap the jockey at x: move it lifted, press, watch, lift. The needle's side (+1, −1 or 0). */
export function tapAt(lab: MetreBridgeLab, x: number): number {
  lab.press(false);
  lab.moveJockey(x);
  lab.press(true);
  lab.advance(TAP_S);
  const d = lab.targetDeflection();
  lab.press(false);
  return d > 0 ? 1 : d < 0 ? -1 : 0;
}

/** Bisection by taps between lo and hi (cm) until the bracket is `to` wide. */
function bisect(lab: MetreBridgeLab, lo: number, hi: number, to: number): number {
  let sLo = tapAt(lab, lo);
  for (let i = 0; i < 60 && hi - lo > to; i++) {
    const mid = (lo + hi) / 2;
    const s = tapAt(lab, mid);
    if (s === 0) return mid;
    if (s === sLo) lo = mid;
    else {
      hi = mid;
      sLo = tapAt(lab, lo);
    }
  }
  return (lo + hi) / 2;
}

export interface BalanceOptions {
  /** skip the coarse balance: k₁ closed from the first tap [ideal false] */
  noProtection?: boolean;
  /** drag the jockey along the wire while pressed instead of tapping [ideal false] */
  drag?: boolean;
  /** leave k₂ closed afterwards [ideal false] */
  leaveCellOn?: boolean;
}

/** Find the balance point and return the reading, cm to 0.1 (null if none on the wire). */
export function balanceIdeal(lab: MetreBridgeLab, o: BalanceOptions = {}): number | null {
  lab.setK2(true);
  lab.setK1(!!o.noProtection);
  let x: number;
  if (o.drag) {
    // slide the pressed jockey along until the needle changes side
    lab.moveJockey(1);
    lab.press(true);
    lab.advance(TAP_S);
    const s0 = Math.sign(lab.targetDeflection());
    let at = 1;
    while (at < 99 && Math.sign(lab.targetDeflection()) === s0) {
      at += 0.1;
      lab.moveJockey(at);
      lab.advance(0.05);
    }
    lab.press(false);
    lab.setK1(true);
    x = bisect(lab, Math.max(0.5, at - 1), Math.min(99.5, at + 1), FINE_CM);
  } else {
    const coarse = bisect(lab, 0.5, 99.5, 1);
    lab.setK1(true);
    x = bisect(lab, Math.max(0.5, coarse - 1.5), Math.min(99.5, coarse + 1.5), FINE_CM);
  }
  lab.setK1(false);
  if (!o.leaveCellOn) lab.setK2(false);
  lab.moveJockey(x);
  return x <= 0.6 || x >= 99.4 ? null : Math.round(x * 10) / 10;
}

/** R′ values (Ω, possible on the box at 0.1 Ω) that put the balance near l = 35 … 65 cm for an
 * estimate of R. */
export function boxValuesFor(
  Rest: number,
  ls: readonly number[] = [35, 41, 47, 53, 59, 65],
): number[] {
  const out: number[] = [];
  for (const l of ls) {
    const v = Math.max(0.1, Math.round(((Rest * l) / (100 - l)) * 10) / 10);
    if (!out.includes(v)) out.push(v);
  }
  return out;
}
