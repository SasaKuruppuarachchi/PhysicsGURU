/**
 * What happens when the student confirms a reading. Shared by the UI and auto-fill.
 * T₂ (the film appears) and T₁ (it clears) are also judged against the wall: read before the
 * film is there, or while it is still there, practice mode says so and the reading is not kept.
 */
import { isParallaxAngle } from '../../sim/instruments';
import { DEW_PARAMS } from '../../sim/dewParams';
import { useRun } from './run';
import { addMistake, currentTrial, patchTrial, useGame, type ReadingTask } from './game';
import { eyeAngleDeg, thermoReadingOk, trueReading } from './truth';

export interface SubmitResult {
  ok: boolean;
  /** practice mode lets the student fix a wrong reading */
  retry: boolean;
  /** practice mode: the moment was wrong (the feedback says why); the reading is not kept */
  rejected?: boolean;
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/** Is this the moment for the reading? A mistake tag (and its practice feedback key) if not. */
function momentCheck(purpose: ReadingTask['purpose']): { tag: string; key: string } | null {
  const lab = useRun.getState().lab;
  const s = lab.state;
  const log = s.log;
  const visible = DEW_PARAMS.filmVisible;
  if (purpose === 'T2') {
    if (s.film < DEW_PARAMS.earlyShare * visible) {
      return s.breath >= visible
        ? { tag: 'breath_fog', key: 'cool.breathFog' }
        : { tag: 'film_not_yet', key: 'cool.notYet' };
    }
    if (log.appearT !== null && s.t - log.appearT > DEW_PARAMS.lateAfterS)
      return { tag: 'film_late', key: '' };
  }
  if (purpose === 'T1') {
    if (s.film >= visible) return { tag: 'clear_early', key: 'warm.notYet' };
    if (log.clearT !== null && s.t - log.clearT > DEW_PARAMS.lateAfterS)
      return { tag: 'clear_late', key: '' };
  }
  return null;
}

export function submitReading(task: ReadingTask, value: number): SubmitResult {
  const run = useRun.getState();
  const lab = run.lab;
  const practice = useGame.getState().mode === 'practice';
  const truth = trueReading(lab, run.thermoIn);
  const eye = Math.round(eyeAngleDeg(run.eyeOffset) * 10) / 10;
  const ok = thermoReadingOk(value, truth);
  if (isParallaxAngle(eye)) addMistake('parallax', eye);
  if (!ok) addMistake('reading_error', value - truth);
  if (practice && !ok) return { ok, retry: true };
  const moment = momentCheck(task.purpose);
  if (moment) {
    addMistake(moment.tag as never);
    // too early: practice says so and waits; too late is only noted
    if (practice && moment.key) {
      useGame.setState({ feedback: { key: moment.key, tone: 'warn' } });
      return { ok, retry: false, rejected: true };
    }
  }
  const r = { t: Math.round(lab.state.t), value, truth, eye };
  const g = useGame.getState();
  if (task.purpose === 'theta1' || task.purpose === 'theta2') {
    useGame.setState({ readings: { ...g.readings, [task.purpose]: r } });
  } else {
    patchTrial({ [task.purpose]: r });
  }
  return { ok, retry: false };
}

/** Copy the trial's true appear and clear temperatures and its piece count from the lab log. */
export function closeTrial(): void {
  const log = useRun.getState().lab.state.log;
  const t = currentTrial();
  patchTrial({
    pieces: log.piecesAdded,
    trueAppear: log.appearTemp !== null ? r2(log.appearTemp) : t.trueAppear,
    trueClear: log.clearTemp !== null ? r2(log.clearTemp) : t.trueClear,
  });
}
