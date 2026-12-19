/**
 * Advances the simulation for the running attempt in fixed steps, with stirrer strokes, pouring
 * and the piece in the tongs (its moves take real time; lowering follows the held button).
 */
import { DT } from '../../sim/params';
import { createDriver } from '../../engine/driver';
import { useRun } from './run';
import { CONFIG } from './content';
import { releasePiece } from './pieces';

function stepOnce(): boolean {
  const run = useRun.getState();
  const lab = run.lab;
  if (lab.state.t < run.stirUntil && lab.state.t - lab.state.lastStirT >= CONFIG.strokeEvery)
    lab.stir();
  lab.step();
  return true;
}

const driver = createDriver({
  step: stepOnce,
  running: () => useRun.getState().running,
  speed: () => useRun.getState().speed,
  everyFrame: (d) => {
    const run = useRun.getState();
    if (run.pouring && run.calorimeterAt === 'supports') run.lab.pourWater(CONFIG.pourRate * d);
    const h = run.held;
    if (h.phase === 'none') return;
    if (h.phase === 'lowering') {
      if (!run.lowering) return;
      const height = Math.max(0, h.height - CONFIG.lowerRate * d);
      useRun.setState({ held: { ...h, height } });
      if (height <= 0) releasePiece();
      return;
    }
    const t = h.t + d;
    // over the calorimeter and the button still held: start lowering
    if (h.phase === 'above' && t >= CONFIG.moveTime && run.lowering)
      useRun.setState({ held: { ...h, phase: 'lowering', t: 0 } });
    else useRun.setState({ held: { ...h, t } });
  },
});

/** Called every frame with the real time since the last frame. */
export const driveFrame = driver.driveFrame;

/** Run simulated time forward (auto-fill). */
export function advanceSim(seconds: number): void {
  driver.runSteps(Math.round(seconds / DT));
}
