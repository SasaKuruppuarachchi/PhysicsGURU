/** What happens when the student (or the lab partner) confirms a reading. Shared by UI and tests. */
import { isBalanced, isParallaxAngle, riderSum } from '../../sim/instruments';
import type { TimedReading } from '../../storage/attempt';
import { useRun } from './run';
import {
  addMistake,
  notify,
  patchRun,
  setMass,
  useGame,
  type MassWhich,
  type ReadingTask,
} from './game';
import { CONFIG, type RunKind } from './content';
import { eyeAngleDeg, grams, massReadingOk, thermoReadingOk, trueReading } from './truth';

export const MASS_NAMES: Record<MassWhich, string> = { m: 'm', m1: 'm₁', m2: 'm₂' };

/** Open the zoomed thermometer and the number pad for a reading. */
export function openThermoReading(purpose: Extract<ReadingTask, { kind: 'thermo' }>['purpose']) {
  useGame.setState({ reading: { kind: 'thermo', purpose } });
  useRun.setState({ zoom: true, eyeOffset: 0 });
}

export interface SubmitResult {
  ok: boolean;
  /** practice mode lets the student fix a wrong reading */
  retry: boolean;
}

/** The true mass on the pan, g. */
export function massOnPan(): number {
  return grams(useRun.getState().lab.massTotal);
}

/** The run in progress: its stopwatch started and its last reading still above 35 °C. */
export function runDone(kind: RunKind, g = useGame.getState()): boolean {
  const r = g.readings[kind].readings;
  const last = r[r.length - 1];
  return last !== undefined && last.truth < CONFIG.stopAt;
}

/** Stopwatch time of the next half-minute reading of this run, s. */
export function nextReadingT(kind: RunKind, g = useGame.getState()): number {
  return g.readings[kind].readings.length * CONFIG.readEveryS;
}

function pushReading(kind: RunKind, r: TimedReading): void {
  const run = useGame.getState().readings[kind];
  patchRun(kind, { readings: [...run.readings, r] });
  if (r.truth < CONFIG.stopAt) {
    useRun.setState({ partner: false, speed: 1 });
    notify({
      icon: '✅',
      cue: 'done',
      lines: [{ key: `notice.cooled.${kind}`, vars: { n: run.readings.length + 1 } }],
    });
  }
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
    return { ok, retry: practice && !ok };
  }
  const truth = trueReading(lab, run.thermoIn);
  const eye = Math.round(eyeAngleDeg(run.eyeOffset) * 10) / 10;
  const ok = thermoReadingOk(value, truth);
  if (isParallaxAngle(eye)) addMistake('parallax', eye);
  if (!ok) addMistake('reading_error', value - truth);
  if (task.purpose === 'room1' || task.purpose === 'room2') {
    const r = { t: Math.round(lab.state.t), value, truth, eye };
    useGame.setState({ readings: { ...useGame.getState().readings, [task.purpose]: r } });
    return { ok, retry: practice && !ok };
  }
  // a half-minute reading: time goes on at once (the next one is in 30 s)
  pushReading(task.purpose, { t: nextReadingT(task.purpose), value, truth, eye });
  useRun.setState({ atMark: false, running: true });
  return { ok, retry: false };
}

/** The student hands the rest of the run to the lab partner; a mark that is waiting is read at
 *  once and the clock goes on (teen tester round 9: a late "yes" froze the run). */
export function acceptPartner(kind: RunKind): void {
  const waiting = useRun.getState().atMark;
  useRun.setState({ partner: true, partnerAsked: true, speed: 30 });
  if (waiting && !runDone(kind)) {
    partnerReading(kind);
    useRun.setState({ atMark: false, running: true });
  }
}

/** The lab partner reads the thermometer carefully at a mark (after the student's own readings). */
export function partnerReading(kind: RunKind): void {
  const lab = useRun.getState().lab;
  const truth = trueReading(lab, true);
  const g = useGame.getState();
  if (g.readings[kind].partnerFrom === null)
    patchRun(kind, { partnerFrom: g.readings[kind].readings.length });
  pushReading(kind, { t: nextReadingT(kind), value: truth, truth, eye: 0 });
}
