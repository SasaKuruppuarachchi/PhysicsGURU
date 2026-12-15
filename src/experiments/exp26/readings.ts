/** What happens when the student confirms a reading. Shared by the UI and auto-fill. */
import { isBalanced, isParallaxAngle, riderSum } from '../../sim/instruments';
import { useRun } from './run';
import { addMistake, pushTimed, setMass, useGame, type ReadingTask } from './game';
import { CONFIG } from './content';
import { eyeAngleDeg, massReadingOk, thermoReadingOk, trueMassG, trueReading } from './truth';

export interface SubmitResult {
  ok: boolean;
  /** practice mode lets the student fix a wrong mass/θR reading */
  retry: boolean;
}

/** True mass on the pan for each weighing, g. */
export function massOnPan(which: 'm1' | 'm2' | 'm3'): number {
  const lab = useRun.getState().lab;
  return trueMassG(
    which === 'm1'
      ? lab.massEmptyCalorimeter
      : which === 'm2'
        ? lab.massWithWater
        : lab.massWithSample,
  );
}

export function submitReading(task: ReadingTask, value: number): SubmitResult {
  const run = useRun.getState();
  const game = useGame.getState();
  const practice = game.mode === 'practice';

  if (task.kind === 'mass') {
    const truth = massOnPan(task.which);
    const balanced = isBalanced(truth, riderSum(run.riders));
    const ok = massReadingOk(value, truth);
    if (!ok) addMistake('balance_misread', value - truth);
    setMass(task.which, { value, truth, balanced });
    return { ok, retry: practice && !ok };
  }

  const truth = trueReading(run.lab, task.which);
  const eye = Math.round(eyeAngleDeg(run.eyeOffset, task.which) * 10) / 10;
  const ok = thermoReadingOk(value, truth, task.which);
  if (isParallaxAngle(eye)) addMistake('parallax', eye);
  if (!ok) addMistake('reading_error', value - truth);

  if (task.purpose === 'thetaR') {
    useGame.setState({
      readings: { ...useGame.getState().readings, thetaR: { t: 0, value, truth, eye } },
    });
    return { ok, retry: practice && !ok };
  }
  if (task.purpose === 'heating') {
    const n = game.readings.heating.length + 1;
    pushTimed('heating', { t: n * CONFIG.heatingInterval, value, truth, eye });
  } else {
    const n = game.readings.table.length + 1;
    pushTimed('table', { t: n * CONFIG.tableInterval, value, truth, eye });
  }
  // resume time after a reading mark
  useRun.setState({ running: true, atMark: false });
  return { ok, retry: false };
}
