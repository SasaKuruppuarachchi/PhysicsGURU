/**
 * One balance: l read off the scale under the jockey (to the millimetre), checked against the
 * scale and the true balance point with k₁ closed. The balance must have been found with k₁
 * closed (the current through R): a touch with k₁ open balances the cell on open circuit.
 */
import { POT_PARAMS } from '../../sim/potParams';
import type { Exp37Trial } from '../../storage/attempt';
import { CONFIG } from './content';
import { addMistake, patchProcedure, patchTrial, useGame } from './game';
import { useRun } from './run';
import { boxR } from './actions';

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
  /** the last touch was with k₁ open: nothing recorded */
  noLoad: boolean;
  offBalance: boolean;
  misread: boolean;
}

/** The balance point with k₁ closed, cm (null if off the wire). */
export function loadBalance(): number | null {
  return useRun.getState().lab.balancePoint({ load: true });
}

/** Record l for this balance. */
export function submitBalance(l: number): Submitted {
  const run = useRun.getState();
  const lab = run.lab;
  const none = { ok: false, retry: false, noLoad: false, offBalance: false, misread: false };
  if (run.lastTouchLoad === false) return { ...none, noLoad: true };
  const truth = scaleReading();
  if (Math.abs(l - truth) > 3 && !retried) {
    retried = true;
    return { ...none, retry: true };
  }
  retried = false;
  const balance = loadBalance() ?? lab.state.x;
  patchTrial({
    R: boxR(),
    loadS: Math.round(lab.state.log.loadRun * 10) / 10,
    l: {
      value: Math.round(l * 100) / 100,
      truth,
      balance: Math.round(balance * 1000) / 1000,
    },
  });
  patchProcedure({
    longestLoadS: Math.round(lab.state.log.longestLoad * 10) / 10,
  });
  const misread = Math.abs(l - truth) > CONFIG.readTol + 1e-9;
  if (misread) addMistake('reading_error');
  const offBalance = Math.abs(lab.state.x - balance) > POT_PARAMS.tags.offBalanceCm;
  if (offBalance) addMistake('off_balance', lab.state.x - balance);
  useGame.setState({ reading: null });
  return { ok: !misread && !offBalance, retry: false, noLoad: false, offBalance, misread };
}

/** A balance counts when l matches the scale and the jockey was at the balance point. */
export function readingGood(t: Exp37Trial): boolean {
  if (!t.l) return false;
  return (
    Math.abs(t.l.value - t.l.truth) <= CONFIG.readTol + 1e-9 &&
    Math.abs(t.l.truth - t.l.balance) <= CONFIG.balanceTol + 0.05 + 1e-9
  );
}
