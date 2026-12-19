/**
 * Advances the simulation for the running attempt in fixed steps, with stirrer strokes, pouring,
 * the piece in the tongs (its trip takes real time), breath while leaning in without the glass
 * sheet, and back to 1× once the ice in the water has melted.
 */
import { DT } from '../../sim/params';
import { createDriver } from '../../engine/driver';
import { useRun } from './run';
import { CONFIG } from './content';
import { notify, useGame } from './game';

/** pieces in the water at the last frame (to see the last one melt) */
let piecesBefore = 0;

export function resetMeltWatch(): void {
  piecesBefore = useRun.getState().lab.state.pieces.length;
}

/** The ice has all melted while cooling: fast-forward back to 1×, and say so. */
export function checkMelted(): void {
  const run = useRun.getState();
  const n = run.lab.state.pieces.length + (run.piece !== null ? 1 : 0);
  const melted = piecesBefore > 0 && n === 0;
  piecesBefore = n;
  if (!melted || useGame.getState().stage !== 'cool') return;
  const fast = run.speed !== 1;
  if (fast) useRun.setState({ speed: 1 });
  notify({
    icon: '💧',
    cue: 'ok',
    lines: [{ key: 'cool.meltedNotice' }, ...(fast ? [{ key: 'cool.speedBack' }] : [])],
  });
}

function stepOnce(): boolean {
  const run = useRun.getState();
  const lab = run.lab;
  // while time runs fast the stirrer keeps going by itself: a student cannot tap fast enough
  const stirring = (run.speed > 1 && run.thermoIn) || lab.state.t < run.stirUntil;
  if (stirring && lab.state.t - lab.state.lastStirT >= CONFIG.strokeEvery) lab.stir();
  lab.step();
  return true;
}

const driver = createDriver({
  step: stepOnce,
  running: () => useRun.getState().running,
  speed: () => useRun.getState().speed,
  everyFrame: (d) => {
    checkMelted();
    const run = useRun.getState();
    if (run.pouring) run.lab.pourWater(CONFIG.pourRate * d);
    if (run.piece !== null) {
      const t = run.piece + d;
      if (t >= CONFIG.moveTime) {
        run.lab.addPiece();
        useRun.setState({ piece: null });
      } else useRun.setState({ piece: t });
    }
    if (run.look === 'close') {
      const c = run.breathClock + d;
      if (c >= CONFIG.breathEvery) {
        run.lab.breathe();
        useRun.setState({ breathClock: 0 });
      } else useRun.setState({ breathClock: c });
    }
  },
});

/** Called every frame with the real time since the last frame. */
export const driveFrame = driver.driveFrame;

/** Run simulated time forward (auto-fill). */
export function advanceSim(seconds: number): void {
  driver.runSteps(Math.round(seconds / DT));
}
