/** What happens when the student confirms a reading. Shared by the UI and auto-fill. */
import { isBalanced, riderSum } from '../../sim/instruments';
import type { ThermoId } from '../../sim/searleLab';
import { useRun } from './run';
import { addMistake, currentTrial, patchTrial, setMass, useGame, type ReadingTask } from './game';
import {
  diameterTruth,
  grams,
  lengthReadingOk,
  massReadingOk,
  spacingTruth,
  stopwatchTruth,
  thermoReadingOk,
  timeReadingOk,
  trueReading,
} from './truth';

export interface SubmitResult {
  ok: boolean;
  /** practice mode lets the student fix a wrong reading */
  retry: boolean;
}

/** The true mass on the pan, g: the beaker and the water collected. */
export function massOnPan(): number {
  return grams(useRun.getState().lab.beakerTotal);
}

const THETA = { t1: 'theta1', t2: 'theta2', t3: 'theta3', t4: 'theta4' } as const;

export function submitReading(task: ReadingTask, value: number): SubmitResult {
  const run = useRun.getState();
  const lab = run.lab;
  const g = useGame.getState();
  const practice = g.mode === 'practice';
  // practice lets the student correct a wrong entry: flow.ts tags what is still wrong after the
  // stage, so the stars and the mistakes list agree (T49)
  let ok: boolean;
  if (task.kind === 'mass') {
    const truth = massOnPan();
    const balanced = isBalanced(truth, riderSum(run.riders));
    ok = massReadingOk(value, truth);
    if (!ok && !practice) addMistake('balance_misread', value - truth);
    setMass(task.which, { value, truth, balanced });
  } else if (task.kind === 'thermo') {
    const truth = trueReading(lab, task.which);
    ok = thermoReadingOk(value, truth);
    if (!ok && !practice) addMistake('reading_error', value - truth);
    patchTrial({ [THETA[task.which]]: { t: Math.round(lab.state.t), value, truth, eye: 0 } });
    // the occasion's readings: how steady were the thermometers, and k from the true values
    lab.markRead();
    const drift = lab.state.log.driftAtRead ?? 0;
    patchTrial({
      driftAtRead: Math.round(drift * 60 * 1000) / 1000,
      trueK: Math.round(lab.trueK() * 10) / 10,
      head: lab.state.head,
    });
  } else if (task.kind === 'D') {
    const truth = diameterTruth(lab, task.i);
    ok = lengthReadingOk(value, truth, 'vernier');
    if (!ok && !practice) addMistake('reading_error', value - truth);
    const D = g.readings.D.slice();
    D[task.i] = { value, truth };
    useGame.setState({ readings: { ...g.readings, D } });
  } else if (task.kind === 'd') {
    const truth = spacingTruth(lab, task.by);
    ok = lengthReadingOk(value, truth, task.by);
    if (!ok && !practice) addMistake('reading_error', value - truth);
    if (task.by === 'rule') addMistake('d_metre_rule');
    useGame.setState({ readings: { ...g.readings, d: { value, truth, by: task.by } } });
  } else {
    const truth = stopwatchTruth(lab);
    ok = timeReadingOk(value, truth);
    if (!ok && !practice) addMistake('reading_error', value - truth);
    patchTrial({ t: { value, truth } });
  }
  return { ok, retry: practice && !ok };
}

/** The four thermometers of this occasion are all read. */
export function allThermoRead(): boolean {
  const t = currentTrial();
  return t.theta1 !== null && t.theta2 !== null && t.theta3 !== null && t.theta4 !== null;
}

export function thetaOf(id: ThermoId, g = useGame.getState()) {
  return currentTrial(g)[THETA[id]];
}
