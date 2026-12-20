/**
 * Where the bath is against the temperature this point wants: there or not, and for a falling
 * point whether it has been above the temperature first (so the reading is taken on the way
 * down).
 */
import { GAS_PARAMS } from '../../sim/gasParams';
import { CONFIG } from './content';
import { currentTrial, useGame } from './game';
import { useRun } from './run';

export interface TempStatus {
  /** °C; null = θR (the room: nothing to do) */
  target: number | null;
  dir: 'up' | 'down';
  /** the thermometer now, °C */
  thermo: number;
  /** a falling point: the bath has been above the target since this point began */
  wentAbove: boolean;
  /** near the target (and, falling, after going above it) */
  near: boolean;
  /** the thermometer changes by less than the temp_changing limit */
  steady: boolean;
  /** near and steady: the reading can be taken */
  there: boolean;
}

export function tempStatus(): TempStatus {
  const t = currentTrial(useGame.getState());
  const run = useRun.getState();
  const thermo = run.lab.bath.thermo;
  const steady = Math.abs(run.lab.thermoRate()) <= GAS_PARAMS.tags.changingCPerMin;
  if (t.target === null)
    return { target: null, dir: t.dir, thermo, wentAbove: false, near: true, steady, there: true };
  const inBand = Math.abs(thermo - t.target) <= CONFIG.targetBand;
  const near = t.dir === 'up' ? inBand : inBand && run.wentAbove;
  // "there" only once the bath has stopped moving: still heating on Full is not there yet
  const there = near && steady;
  return { target: t.target, dir: t.dir, thermo, wentAbove: run.wentAbove, near, steady, there };
}

/** Note when a falling point's bath has been above its temperature (called every frame). */
export function trackAbove(): void {
  const t = currentTrial(useGame.getState());
  const run = useRun.getState();
  if (t.target === null || run.wentAbove) return;
  if (run.lab.bath.thermo >= t.target + CONFIG.overshoot) useRun.setState({ wentAbove: true });
}

/** The gas has caught up with the thermometer (within the lag rule). */
export function gasCaughtUp(): boolean {
  const lab = useRun.getState().lab;
  return Math.abs(lab.gasTemp - lab.bath.thermo) <= GAS_PARAMS.tags.gasLagC;
}
