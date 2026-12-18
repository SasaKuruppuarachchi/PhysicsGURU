/**
 * Advances the simulation for the running attempt: fixed steps, stirring, boil detection and
 * pausing at reading marks. Used by the 3D SimDriver each frame and by auto-fill (debug/tests).
 */
import { DT } from '../../sim/params';
import { useRun } from './run';
import { CONFIG } from './content';
import { createDriver } from '../../engine/driver';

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

const driver = createDriver({
  step: stepOnce,
  running: () => useRun.getState().running,
  speed: () => useRun.getState().speed,
  everyFrame: (d) => {
    const run = useRun.getState();
    if (run.pouring && run.calorimeterAt === 'stand' && run.lab.state.sampleLocation === 'heater')
      run.lab.pourWater(CONFIG.pourRate * d);
  },
});

/** Called every frame with the real time since the last frame. `acc` carries leftover sim time. */
export const driveFrame = driver.driveFrame;

/** Run simulated time forward (auto-fill). Stops early at a reading mark unless `ignoreMarks`. */
export function advanceSim(seconds: number, ignoreMarks = false): void {
  const n = Math.round(seconds / DT);
  const saved = useRun.getState().nextMark;
  if (ignoreMarks) useRun.setState({ nextMark: null });
  driver.runSteps(n);
  if (ignoreMarks) useRun.setState({ nextMark: saved });
}

/** Run until the next reading mark (auto-fill). */
export function advanceToMark(maxSeconds = 3600): boolean {
  useRun.setState({ running: true, atMark: false });
  const n = Math.round(maxSeconds / DT);
  return !driver.runSteps(n);
}
