/**
 * Advances the simulation for the running attempt in fixed steps, with stirrer strokes, pouring,
 * the piece in the tongs (its trip takes real time), breath while leaning in without the glass
 * sheet, back to 1× when the wall is about to change, and the auto-ice option.
 */
import { DT } from '../../sim/params';
import { createDriver } from '../../engine/driver';
import { useRun } from './run';
import { CONFIG } from './content';
import { currentTrial, notify, useGame } from './game';
import { DEW_PARAMS } from '../../sim/dewParams';

/** the film from the air at the last frame, and whether this stage has already slowed time */
let filmBefore = 0;
let slowed = false;

/** Called when the cool or warm stage starts. */
export function resetMeltWatch(): void {
  filmBefore = useRun.getState().lab.state.film;
  slowed = false;
}

/** Film share of the visible amount at which fast-forward stops while cooling. */
const SLOW_COOL = 0.3;
/** While warming, fast-forward stops once the shrinking film is below this share of visible. */
const SLOW_WARM = 2;

/**
 * Fast-forward is ours, not the sheet's: stop it when the wall is about to change (dew starts
 * to form while cooling, or the film is nearly gone while warming), so a student at ×60 does
 * not run past T₂ or T₁. Once per stage, and only when time runs fast (at 1× nothing is said,
 * so the notice never tells a careful student when to read).
 */
export function watchWall(): void {
  const run = useRun.getState();
  const stage = useGame.getState().stage;
  const lab = run.lab;
  const film = lab.state.film;
  const visible = DEW_PARAMS.filmVisible;
  const before = filmBefore;
  filmBefore = film;
  if (slowed || run.speed === 1) return;
  const near =
    stage === 'cool'
      ? film >= SLOW_COOL * visible && film > before
      : stage === 'warm'
        ? film < SLOW_WARM * visible && film < before
        : false;
  if (!near) return;
  slowed = true;
  useRun.setState({ speed: 1 });
  notify({
    icon: '👀',
    cue: 'ok',
    lines: [
      { key: stage === 'cool' ? 'cool.slowNotice' : 'warm.slowNotice' },
      { key: 'cool.speedBack' },
    ],
  });
}

/** Auto ice: the next piece goes in by itself once the last has melted (after the first by hand). */
function autoIce(): void {
  const run = useRun.getState();
  if (!run.autoIce || run.piece !== null || useGame.getState().stage !== 'cool') return;
  const lab = run.lab;
  if (lab.state.log.piecesAdded === 0 || lab.state.pieces.length > 0) return;
  if (currentTrial(useGame.getState()).T2 || lab.filmVisible) return;
  useRun.setState({ piece: 0 });
}

function stepOnce(): boolean {
  const run = useRun.getState();
  const lab = run.lab;
  if (run.script) {
    run.script(lab);
    lab.step();
    return true;
  }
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
    if (useRun.getState().script) return;
    watchWall();
    autoIce();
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
