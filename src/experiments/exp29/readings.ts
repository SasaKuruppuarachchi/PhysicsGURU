/** What happens when the student confirms a reading. Shared by the UI and auto-fill. */
import { isBalanced, isParallaxAngle, readThermometer, riderSum } from '../../sim/instruments';
import { useRun } from './run';
import { addMistake, currentTrial, patchTrial, setMass, useGame, type ReadingTask } from './game';
import { CONFIG } from './content';
import { SPEC, eyeAngleDeg, grams, massReadingOk, thermoReadingOk, trueReading } from './truth';
import { thermoRising } from './driver';

export interface SubmitResult {
  ok: boolean;
  /** practice mode lets the student fix a wrong reading */
  retry: boolean;
  /** why it is wrong, when that can be said (a locale key) */
  why?: 'theta2.belowNow';
}

/** The true mass on the pan, g (calorimeter + water + any dew on the wall). */
export function massOnPan(): number {
  return grams(useRun.getState().lab.massTotal);
}

/** θ₂ is the highest the thermometer reaches once the steam has stopped: not yet there. */
export function theta2Early(): boolean {
  const lab = useRun.getState().lab;
  return lab.steaming || thermoRising();
}

export function submitReading(task: ReadingTask, value: number): SubmitResult {
  const run = useRun.getState();
  const lab = run.lab;
  const practice = useGame.getState().mode === 'practice';
  if (task.kind === 'mass') {
    const truth = massOnPan();
    const balanced = isBalanced(truth, riderSum(run.riders));
    const ok = massReadingOk(value, truth);
    // practice lets the student correct it: only what is still wrong after the stage is tagged
    // (flow.ts checkReadings), so the stars and the mistakes list agree (teen tester round 11)
    if (!ok && !practice) addMistake('balance_misread', value - truth);
    setMass(task.which, { value, truth, balanced });
    if (task.which === 'm3' && lab.wallWet) addMistake('dew_on_wall');
    return { ok, retry: practice && !ok };
  }
  const truth = trueReading(lab);
  const eye = Math.round(eyeAngleDeg(run.eyeOffset) * 10) / 10;
  const ok = thermoReadingOk(value, truth);
  if (isParallaxAngle(eye)) addMistake('parallax', eye);
  if (!ok && !practice) addMistake('reading_error', value - truth);
  const r = { t: Math.round(lab.state.t), value, truth, eye };
  if (task.purpose === 'room') {
    useGame.setState({ readings: { ...useGame.getState().readings, room: r } });
  } else if (task.purpose === 'theta1') {
    patchTrial({ theta1: r });
  } else {
    patchTrial({ theta2: r });
    const max = lab.state.log.maxThermo;
    if (theta2Early()) addMistake('theta2_early');
    else if (max !== null && readThermometer(SPEC, max) - truth > CONFIG.lateTheta2)
      addMistake('theta2_late');
  }
  // below what the thermometer shows now: it is still rising, θ₂ is the highest
  const why = task.purpose === 'theta2' && !ok && value < truth ? 'theta2.belowNow' : undefined;
  return { ok, retry: practice && !ok, why };
}

/** Copy the trial's steam, drops and true θ₁, θ₂ from the lab log (end of a trial). */
export function closeTrial(): void {
  const log = useRun.getState().lab.state.log;
  const t = currentTrial();
  const r2 = (x: number) => Math.round(x * 100) / 100;
  patchTrial({
    steamG: r2(log.steamIn),
    drops: log.dropsIn,
    wipes: log.wipes,
    trueTheta1: log.tempAtSteam !== null ? r2(log.tempAtSteam) : null,
    trueTheta2: log.maxThermo !== null ? r2(log.maxThermo) : t.trueTheta2,
  });
}
