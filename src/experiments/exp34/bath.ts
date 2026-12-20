/**
 * Where the bath is against the temperature this point wants: there or not, and for a falling
 * point whether it has been above the temperature first (so the reading is taken on the way
 * down).
 */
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
  there: boolean;
}

export function tempStatus(): TempStatus {
  const t = currentTrial(useGame.getState());
  const run = useRun.getState();
  const thermo = run.lab.bath.thermo;
  if (t.target === null) return { target: null, dir: t.dir, thermo, wentAbove: false, there: true };
  const near = Math.abs(thermo - t.target) <= CONFIG.targetBand;
  const there = t.dir === 'up' ? near : near && run.wentAbove;
  return { target: t.target, dir: t.dir, thermo, wentAbove: run.wentAbove, there };
}

/** Note when a falling point's bath has been above its temperature (called every frame). */
export function trackAbove(): void {
  const t = currentTrial(useGame.getState());
  const run = useRun.getState();
  if (t.target === null || run.wentAbove) return;
  if (run.lab.bath.thermo >= t.target + CONFIG.overshoot) useRun.setState({ wentAbove: true });
}
