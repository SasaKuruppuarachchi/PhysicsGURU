/**
 * One balance: l read off the scale under the jockey (to the millimetre) and θ off the
 * thermometer (to its half degree), checked against the scale, the thermometer and the true
 * balance point, and the moment judged: the coil behind the thermometer, the bath still moving.
 */
import { BRIDGE_PARAMS } from '../../sim/bridgeParams';
import { readThermo } from '../../sim/alphaProcedure';
import type { Exp34Trial } from '../../storage/attempt';
import { CONFIG } from './content';
import { addMistake, patchTrial, useGame } from './game';
import { useRun } from './run';

/** The scale under the jockey, to 0.1 cm (what a careful reading gives). */
export function scaleReading(): number {
  return Math.round(useRun.getState().lab.state.x * 10) / 10;
}

/** The thermometer, to its division. */
export function thermoReading(): number {
  return readThermo(useRun.getState().lab);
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
  /** the coil was behind the thermometer, or the bath still moving */
  lagging: boolean;
  /** which reading was off: l, θ */
  misread: ('l' | 'theta')[];
}

/** Record l and θ for this point. */
export function submitBalance(l: number, theta: number): Submitted {
  const lab = useRun.getState().lab;
  const truthL = scaleReading();
  const truthT = thermoReading();
  if ((Math.abs(l - truthL) > 3 || Math.abs(theta - truthT) > 3) && !retried) {
    retried = true;
    return {
      ok: false,
      retry: true,
      nearEnd: false,
      offBalance: false,
      lagging: false,
      misread: [],
    };
  }
  retried = false;
  const balance = lab.balancePoint() ?? lab.state.x;
  const tags = lab.readingTags();
  patchTrial({
    R: lab.boxR(),
    l: {
      value: Math.round(l * 100) / 100,
      truth: truthL,
      balance: Math.round(balance * 1000) / 1000,
    },
    theta: {
      value: Math.round(theta * 100) / 100,
      truth: truthT,
      coil: Math.round(lab.bath.coil * 100) / 100,
    },
  });
  const misread = [
    ...(Math.abs(l - truthL) > CONFIG.readTol + 1e-9 ? ['l' as const] : []),
    ...(Math.abs(theta - truthT) > CONFIG.thetaTol + 1e-9 ? ['theta' as const] : []),
  ];
  if (misread.length > 0) addMistake('reading_error');
  for (const t of tags) addMistake(t, lab.bath.thermo - lab.bath.coil);
  const nearEnd = balance < CONFIG.middle.from || balance > CONFIG.middle.to;
  if (nearEnd) addMistake('balance_near_end', balance);
  const offBalance = Math.abs(lab.state.x - balance) > BRIDGE_PARAMS.tags.offBalanceCm;
  if (offBalance) addMistake('off_balance', lab.state.x - balance);
  useGame.setState({ reading: null });
  return {
    ok: misread.length === 0,
    retry: false,
    nearEnd,
    offBalance,
    lagging: tags.length > 0,
    misread,
  };
}

/** A point counts when l and θ match their scales and the jockey was at the balance point. */
export function readingGood(t: Exp34Trial): boolean {
  if (!t.l || !t.theta) return false;
  return (
    Math.abs(t.l.value - t.l.truth) <= CONFIG.readTol + 1e-9 &&
    Math.abs(t.l.truth - t.l.balance) <= CONFIG.balanceTol + 0.05 + 1e-9 &&
    Math.abs(t.theta.value - t.theta.truth) <= CONFIG.thetaTol + 1e-9
  );
}

/** The coil was at the thermometer's temperature (within the lag rule) when this was read. */
export function coilCaughtUp(t: Exp34Trial): boolean {
  return !!t.theta && Math.abs(t.theta.truth - t.theta.coil) <= 0.5 + 0.25;
}
