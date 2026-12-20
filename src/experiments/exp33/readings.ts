/**
 * The balance length l: read off the scale under the jockey (to the millimetre) and checked
 * against the scale and against the true balance point.
 */
import { BRIDGE_PARAMS } from '../../sim/bridgeParams';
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
  nearEnd: boolean;
  offBalance: boolean;
}

/** Record l for this trial. */
export function submitLength(value: number): Submitted {
  const lab = useRun.getState().lab;
  const truth = scaleReading();
  if (Math.abs(value - truth) > 3 && !retried) {
    retried = true;
    return { ok: false, retry: true, nearEnd: false, offBalance: false };
  }
  retried = false;
  const balance = lab.balancePoint() ?? lab.state.x;
  patchTrial({
    l: {
      value: Math.round(value * 100) / 100,
      truth,
      balance: Math.round(balance * 1000) / 1000,
    },
  });
  const ok = Math.abs(value - truth) <= CONFIG.readTol + 1e-9;
  if (!ok) addMistake('reading_error');
  const nearEnd = balance < CONFIG.middle.from || balance > CONFIG.middle.to;
  if (nearEnd) addMistake('balance_near_end', balance);
  const offBalance = Math.abs(lab.state.x - balance) > BRIDGE_PARAMS.tags.offBalanceCm;
  if (offBalance) addMistake('off_balance', lab.state.x - balance);
  useGame.setState({ reading: null });
  return { ok, retry: false, nearEnd, offBalance };
}

/** A reading counts when it matches the scale and the jockey was at the balance point. */
export function readingGood(l: NonNullable<ReturnType<typeof currentTrial>['l']>): boolean {
  return (
    Math.abs(l.value - l.truth) <= CONFIG.readTol + 1e-9 &&
    Math.abs(l.truth - l.balance) <= CONFIG.balanceTol + 0.05 + 1e-9
  );
}
