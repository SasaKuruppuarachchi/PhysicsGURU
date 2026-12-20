/**
 * Ideal (and deliberately poor) ways of balancing the potentiometer, used by tests and auto-fill.
 * The ideal follows sheets 35 and 37: with the circuit just changed, a coarse balance first with
 * the protective resistor in; then its key closed for the fine balance, tapping the jockey (never
 * dragging it); l read to the millimetre; the protective resistor back in afterwards.
 */
import type { PotentiometerLab } from './potLab';

/** seconds a tap of the jockey lasts (the needle settles enough to see its side) */
export const TAP_S = 0.6;
/** fine balance to this, cm */
export const FINE_CM = 0.05;

/** Tap the jockey at x: move it lifted, press, watch, lift. The needle's side (+1, −1 or 0). */
export function tapAt(lab: PotentiometerLab, x: number): number {
  lab.press(false);
  lab.moveJockey(x);
  lab.press(true);
  lab.advance(TAP_S);
  const d = lab.targetDeflection();
  lab.press(false);
  return d > 0 ? 1 : d < 0 ? -1 : 0;
}

/** Bisection by taps between lo and hi (cm) until the bracket is `to` wide. */
function bisect(lab: PotentiometerLab, lo: number, hi: number, to: number): number {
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
  /** fine balance only: the protective resistor shorted from the first tap [ideal false] */
  noProtection?: boolean;
  /** slide the pressed jockey along the wire instead of tapping [ideal false] */
  drag?: boolean;
}

/**
 * Find the balance point and return the reading, cm to 0.1 (null if none on the wire: the
 * needle goes the same way at both ends).
 */
export function balanceIdeal(lab: PotentiometerLab, o: BalanceOptions = {}): number | null {
  const L = lab.wireCm;
  lab.setShortProtect(!!o.noProtection);
  const ends = [tapAt(lab, 0.5), tapAt(lab, L - 0.5)];
  if (ends[0] === ends[1]) {
    lab.setShortProtect(false);
    return null;
  }
  let x: number;
  if (o.drag) {
    lab.moveJockey(1);
    lab.press(true);
    lab.advance(TAP_S);
    const s0 = Math.sign(lab.targetDeflection());
    let at = 1;
    while (at < L - 1 && Math.sign(lab.targetDeflection()) === s0) {
      at += 0.2;
      lab.moveJockey(at);
      lab.advance(0.02);
    }
    lab.press(false);
    lab.setShortProtect(true);
    x = bisect(lab, Math.max(0.5, at - 1.5), Math.min(L - 0.5, at + 1.5), FINE_CM);
  } else {
    const coarse = bisect(lab, 0.5, L - 0.5, 1);
    lab.setShortProtect(true);
    x = bisect(lab, Math.max(0.5, coarse - 2), Math.min(L - 0.5, coarse + 2), FINE_CM);
  }
  lab.setShortProtect(false);
  lab.moveJockey(x);
  return x <= 0.6 || x >= L - 0.6 ? null : Math.round(x * 10) / 10;
}
