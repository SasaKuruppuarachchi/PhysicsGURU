/**
 * One balance: l read off the scale under the jockey (to the millimetre), checked against the
 * scale and the true balance point; Q must be where this reading's plan puts it.
 */
import { POT_PARAMS } from '../../sim/potParams';
import type { Exp35Trial } from '../../storage/attempt';
import { CONFIG } from './content';
import { addMistake, currentTrial, patchTrial, useGame } from './game';
import { useRun } from './run';

/** The scale under the jockey, to 0.1 cm (what a careful reading gives). */
export function scaleReading(): number {
  return Math.round(useRun.getState().lab.state.x * 10) / 10;
}

let retried = false;
export function resetRetry(): void {
  retried = false;
}

export interface Submitted {
  ok: boolean;
  /** far off: asked to look again once, nothing recorded */
  retry: boolean;
  /** Q is not where this reading needs it: nothing recorded */
  wrongQ: boolean;
  offBalance: boolean;
  misread: boolean;
}

/** Where Q is now. */
export function qNow(): 'C' | 'D' {
  const b = useRun.getState().lab.state.branch;
  return b.kind === 'compare' ? b.q : 'C';
}

/** Record l for this balance. */
export function submitBalance(l: number): Submitted {
  const lab = useRun.getState().lab;
  const t = currentTrial();
  const none = { ok: false, retry: false, wrongQ: false, offBalance: false, misread: false };
  if (qNow() !== t.q) return { ...none, wrongQ: true };
  const truth = scaleReading();
  if (Math.abs(l - truth) > 3 && !retried) {
    retried = true;
    return { ...none, retry: true };
  }
  retried = false;
  const balance = lab.balancePoint() ?? lab.state.x;
  patchTrial({
    R0: lab.state.seriesR,
    l: {
      value: Math.round(l * 100) / 100,
      truth,
      balance: Math.round(balance * 1000) / 1000,
    },
  });
  const misread = Math.abs(l - truth) > CONFIG.readTol + 1e-9;
  if (misread) addMistake('reading_error');
  const offBalance = Math.abs(lab.state.x - balance) > POT_PARAMS.tags.offBalanceCm;
  if (offBalance) addMistake('off_balance', lab.state.x - balance);
  useGame.setState({ reading: null });
  return { ok: !misread && !offBalance, retry: false, wrongQ: false, offBalance, misread };
}

/** A balance counts when l matches the scale and the jockey was at the balance point. */
export function readingGood(t: Exp35Trial): boolean {
  if (!t.l) return false;
  return (
    Math.abs(t.l.value - t.l.truth) <= CONFIG.readTol + 1e-9 &&
    Math.abs(t.l.truth - t.l.balance) <= CONFIG.balanceTol + 0.05 + 1e-9
  );
}
