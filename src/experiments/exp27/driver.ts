/**
 * Advances the simulation for the running attempt: fixed steps, the pour while its button is
 * held, and a stop at each half-minute mark of the stopwatch (or the partner's reading there).
 * Used by the 3D SimDriver each frame and by auto-fill (debug/tests).
 */
import { DT } from '../../sim/params';
import { createDriver } from '../../engine/driver';
import { COOL_PARAMS } from '../../sim/coolParams';
import { useRun } from './run';
import { useGame } from './game';
import { CONFIG, type RunKind } from './content';
import { nextReadingT, partnerReading, runDone } from './readings';

/** The run of the current stage, if it is a cooling stage. */
export function activeKind(): RunKind | null {
  const st = useGame.getState().stage;
  return st === 'water' || st === 'liquid' ? st : null;
}

function stepOnce(): boolean {
  const run = useRun.getState();
  const lab = run.lab;
  lab.step();
  const kind = activeKind();
  if (kind === null || run.stopwatchStart === null || runDone(kind)) return true;
  const mark = run.stopwatchStart + nextReadingT(kind);
  if (lab.state.t >= mark - 1e-9) {
    if (run.partner) {
      partnerReading(kind);
      return true;
    }
    useRun.setState({ running: false, atMark: true });
    return false;
  }
  return true;
}

/** kg per real second while the pour button is held */
function pourRate(kind: RunKind): number {
  const lab = useRun.getState().lab;
  // slower over the last part, as a careful student pours near the mark
  const mark = lab.hidden.markDepth / COOL_PARAMS.height;
  const rate =
    lab.fill > mark - CONFIG.slowWithin ? CONFIG.pourRate * CONFIG.slowShare : CONFIG.pourRate;
  return lab.densityOf(kind) * lab.area.end * COOL_PARAMS.height * rate;
}

const driver = createDriver({
  step: stepOnce,
  running: () => useRun.getState().running,
  speed: () => useRun.getState().speed,
  everyFrame: (d) => {
    const run = useRun.getState();
    const kind = activeKind();
    if (run.pouring && kind && run.stopwatchStart === null)
      run.lab.pourIn(kind, pourRate(kind) * d);
  },
});

/** Called every frame with the real time since the last frame. `acc` carries leftover sim time. */
export const driveFrame = driver.driveFrame;

/** Run simulated time forward (auto-fill, tests); stops early at a reading mark. */
export function advanceSim(seconds: number): boolean {
  useRun.setState({ running: true, atMark: false });
  return driver.runSteps(Math.round(seconds / DT));
}

/** Run until the next half-minute mark (auto-fill). False if none came within `maxSeconds`. */
export function advanceToMark(maxSeconds = 120): boolean {
  return !advanceSim(maxSeconds);
}
