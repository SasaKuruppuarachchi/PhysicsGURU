/** What happens when the student confirms a reading. Shared by the UI and auto-fill. */
import { isBalanced, isParallaxAngle, readThermometer, riderSum } from '../../sim/instruments';
import { useRun } from './run';
import { addMistake, currentTrial, patchTrial, setMass, useGame, type ReadingTask } from './game';
import { CONFIG } from './content';
import { SPEC, eyeAngleDeg, grams, massReadingOk, thermoReadingOk, trueReading } from './truth';

export interface SubmitResult {
  ok: boolean;
  /** practice mode lets the student fix a wrong reading */
  retry: boolean;
}

/** The true mass on the pan, g (calorimeter + water + ice + any dew on the wall). */
export function massOnPan(): number {
  return grams(useRun.getState().lab.massTotal);
}

export function submitReading(task: ReadingTask, value: number): SubmitResult {
  const run = useRun.getState();
  const lab = run.lab;
  const practice = useGame.getState().mode === 'practice';
  if (task.kind === 'mass') {
    const truth = massOnPan();
    const balanced = isBalanced(truth, riderSum(run.riders));
    const ok = massReadingOk(value, truth);
    if (!ok) addMistake('balance_misread', value - truth);
    setMass(task.which, { value, truth, balanced });
    if (task.which === 'm3' && lab.wallWet) addMistake('dew_on_wall');
    return { ok, retry: practice && !ok };
  }
  const truth = trueReading(lab, run.thermoIn);
  const eye = Math.round(eyeAngleDeg(run.eyeOffset) * 10) / 10;
  const ok = thermoReadingOk(value, truth);
  if (isParallaxAngle(eye)) addMistake('parallax', eye);
  if (!ok) addMistake('reading_error', value - truth);
  const r = { t: Math.round(lab.state.t), value, truth, eye };
  if (task.purpose === 'room') {
    useGame.setState({ readings: { ...useGame.getState().readings, room: r } });
  } else if (task.purpose === 'theta1') {
    patchTrial({ theta1: r });
  } else {
    patchTrial({ theta2: r });
    if (lab.iceMass > CONFIG.earlyIce) addMistake('theta2_early');
    const min = lab.state.log.minTemp;
    if (min !== null && truth - readThermometer(SPEC, min) > CONFIG.lateTheta2)
      addMistake('theta2_late');
  }
  return { ok, retry: practice && !ok };
}

/** Copy the trial's true θ₁ and θ₂ and its piece count from the lab log (end of a trial). */
export function closeTrial(): void {
  const log = useRun.getState().lab.state.log;
  const t = currentTrial();
  patchTrial({
    pieces: log.piecesAdded,
    trueTheta1: log.tempAtFirstIce !== null ? Math.round(log.tempAtFirstIce * 100) / 100 : null,
    trueTheta2: log.minTemp !== null ? Math.round(log.minTemp * 100) / 100 : t.trueTheta2,
  });
}
