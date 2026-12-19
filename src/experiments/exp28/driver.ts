/**
 * Advances the simulation for the running attempt in fixed steps, with stirrer strokes, pouring
 * and the piece in the tongs (its moves take real time; lowering follows the held button).
 */
import { DT } from '../../sim/params';
import { createDriver } from '../../engine/driver';
import { useRun } from './run';
import { CONFIG } from './content';
import { releasePiece } from './pieces';
import { currentTrial, notify, useGame } from './game';
import { theta1Target } from './targets';
import { thermoTemp } from './truth';

/** pieces in the water at the last frame (to see the last one melt) */
let piecesBefore = 0;

/**
 * The ice in the water has all melted: from here the temperature turns, and θ₂ is its lowest
 * value, so fast-forward goes back to 1× and the student is told.
 */
export function resetMeltWatch(): void {
  piecesBefore = useRun.getState().lab.state.pieces.length;
}

export function checkMelted(): void {
  const run = useRun.getState();
  const n = run.lab.state.pieces.length;
  const melted = piecesBefore > 0 && n === 0;
  piecesBefore = n;
  if (!melted || useGame.getState().stage !== 'ice') return;
  const fast = run.speed !== 1;
  if (fast) useRun.setState({ speed: 1 });
  notify({
    icon: '💧',
    cue: 'ok',
    lines: [{ key: 'ice.meltedNotice' }, ...(fast ? [{ key: 'ice.speedBack' }] : [])],
  });
}

/** told once per trial that the water is nearly at θ₁ */
let nearDone = false;

export function resetNearWatch(): void {
  nearDone = false;
}

/**
 * Waiting for θ₁ at fast-forward: about 1 °C before the target, back to 1× (and say so), so
 * the student does not overshoot it.
 */
export function checkNearTheta1(): void {
  const run = useRun.getState();
  const g = useGame.getState();
  if (nearDone || run.speed === 1 || g.stage !== 'theta1' || currentTrial(g).theta1) return;
  const target = theta1Target();
  if (target === null) return;
  const now = thermoTemp(run.lab, run.thermoIn);
  if (now - target > CONFIG.nearTarget) return;
  nearDone = true;
  useRun.setState({ speed: 1 });
  notify({ icon: '🎯', cue: 'ok', lines: [{ key: 'theta1.nearNotice' }] });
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
    checkNearTheta1();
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
