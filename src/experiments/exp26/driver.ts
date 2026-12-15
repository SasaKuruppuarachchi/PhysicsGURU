/**
 * Advances the simulation for the running attempt: fixed steps, stirring, boil detection and
 * pausing at reading marks. Used by the 3D SimDriver each frame and by auto-fill (debug/tests).
 */
import { DT } from '../../sim/params';
import { useRun } from './run';
import { CONFIG } from './content';

export const MAX_STEPS_PER_FRAME = 2000;

function stepOnce(): boolean {
  const run = useRun.getState();
  const lab = run.lab;
  if (lab.state.t < run.stirUntil) lab.stir();
  lab.step();
  if (
    run.boilT === null &&
    lab.state.burnerOn &&
    lab.state.heaterWaterTemp >= lab.hidden.steamTemp
  ) {
    useRun.setState({ boilT: lab.state.t });
  }
  const mark = useRun.getState().nextMark?.();
  if (mark !== null && mark !== undefined && lab.state.t >= mark - 1e-9) {
    useRun.setState({ running: false, atMark: true });
    return false;
  }
  return true;
}

/** Called every frame with the real time since the last frame. `acc` carries leftover sim time. */
export function driveFrame(realDelta: number, acc: { v: number }): void {
  const run = useRun.getState();
  const d = Math.min(realDelta, 0.1);
  if (run.pouring && run.calorimeterAt === 'stand' && run.lab.state.sampleLocation === 'heater') {
    run.lab.pourWater(CONFIG.pourRate * d);
  }
  if (!run.running) {
    acc.v = 0;
    return;
  }
  acc.v += d * run.speed;
  let n = Math.min(Math.floor(acc.v / DT), MAX_STEPS_PER_FRAME);
  acc.v -= n * DT;
  while (n-- > 0) {
    if (!stepOnce()) {
      acc.v = 0;
      break;
    }
  }
}

/** Run simulated time forward (auto-fill). Stops early at a reading mark unless `ignoreMarks`. */
export function advanceSim(seconds: number, ignoreMarks = false): void {
  const n = Math.round(seconds / DT);
  const saved = useRun.getState().nextMark;
  if (ignoreMarks) useRun.setState({ nextMark: null });
  for (let i = 0; i < n; i++) if (!stepOnce()) break;
  if (ignoreMarks) useRun.setState({ nextMark: saved });
}

/** Run until the next reading mark (auto-fill). */
export function advanceToMark(maxSeconds = 3600): boolean {
  useRun.setState({ running: true, atMark: false });
  const n = Math.round(maxSeconds / DT);
  for (let i = 0; i < n; i++) if (!stepOnce()) return true;
  return false;
}
