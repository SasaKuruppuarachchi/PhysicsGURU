/**
 * The readings of sheet 25: the barometer and the pointer's mark once, then at each temperature
 * M's level on the rule (to the millimetre, with the mercury in C set back to P) and θ off the
 * thermometer (to its half degree). Each is checked against the scale and the moment judged:
 * C off the mark, the air in the bulb behind the thermometer, the bath still moving.
 */
import { GAS_PARAMS } from '../../sim/gasParams';
import { readThermo } from '../../sim/gasProcedure';
import { roundTo } from '../../sim/instruments';
import type { Exp25Trial } from '../../storage/attempt';
import { CONFIG } from './content';
import { addMistake, patchTrial, useGame } from './game';
import { useRun } from './run';

const lab = () => useRun.getState().lab;

/** The barometer, as a careful reading gives it, mm. */
export function baroReading(): number {
  return lab().hidden.atmosphere;
}

/** The pointer's tip on the rule, mm. */
export function pointerReading(): number {
  return GAS_PARAMS.pointerMm;
}

/** M's level on the rule, to the millimetre. */
export function mReading(): number {
  return roundTo(lab().levels().m, GAS_PARAMS.ruleDivision);
}

/** The thermometer, to its division. */
export function thermoReading(): number {
  return readThermo(lab());
}

let retried = false;
export function resetRetry(): void {
  retried = false;
}

export type Misread = 'atmosphere' | 'pointer' | 'm' | 'theta';

export interface Submitted {
  ok: boolean;
  /** far off: asked to look again once, nothing recorded */
  retry: boolean;
  /** practice: refused, nothing recorded (C off the mark, the air lagging, the bath moving) */
  refused: 'offMark' | 'gasLag' | 'changing' | null;
  misread: Misread[];
}

const NONE: Submitted = { ok: false, retry: false, refused: null, misread: [] };

/** Record the barometer or the pointer's mark. */
export function submitMark(kind: 'atmosphere' | 'pointer', value: number): Submitted {
  const truth = kind === 'atmosphere' ? baroReading() : pointerReading();
  const tol = kind === 'atmosphere' ? CONFIG.baroTol : CONFIG.readTol;
  const practice = useGame.getState().mode === 'practice';
  if (Math.abs(value - truth) > 5 && !retried) {
    retried = true;
    return { ...NONE, retry: true };
  }
  retried = false;
  const bad = Math.abs(value - truth) > tol + 1e-9;
  if (bad && practice) return { ...NONE, misread: [kind] };
  if (bad) addMistake('reading_error');
  const g = useGame.getState();
  useGame.setState({
    readings: { ...g.readings, [kind]: { value: Math.round(value * 10) / 10, truth } },
    reading: null,
  });
  return { ...NONE, ok: !bad, misread: bad ? [kind] : [] };
}

/** What stops a careful student reading M now (practice refuses; the exam records it). */
export function notReady(): Submitted['refused'] {
  const tags = lab().readingTags();
  if (tags.includes('off_mark')) return 'offMark';
  if (tags.includes('gas_lagging')) return 'gasLag';
  if (tags.includes('temp_changing')) return 'changing';
  return null;
}

/** Record M's level and θ for this point. */
export function submitLevel(m: number, theta: number): Submitted {
  const l = lab();
  const truthM = mReading();
  const truthT = thermoReading();
  const practice = useGame.getState().mode === 'practice';
  if ((Math.abs(m - truthM) > 5 || Math.abs(theta - truthT) > 3) && !retried) {
    retried = true;
    return { ...NONE, retry: true };
  }
  retried = false;
  const misread: Misread[] = [
    ...(Math.abs(m - truthM) > CONFIG.readTol + 1e-9 ? ['m' as const] : []),
    ...(Math.abs(theta - truthT) > CONFIG.thetaTol + 1e-9 ? ['theta' as const] : []),
  ];
  if (practice) {
    const refused = notReady();
    if (refused) {
      useGame.setState({ reading: null });
      return { ...NONE, refused };
    }
    if (misread.length > 0) return { ...NONE, misread };
  }
  const tags = l.readingTags();
  patchTrial({
    m: { value: Math.round(m * 10) / 10, truth: truthM },
    theta: { value: Math.round(theta * 100) / 100, truth: truthT },
    offMark: Math.round(l.offMark() * 10) / 10,
    gasLag: Math.round((l.bath.thermo - l.gasTemp) * 100) / 100,
  });
  if (misread.length > 0) addMistake('reading_error');
  for (const t of tags) addMistake(t, t === 'off_mark' ? l.offMark() : l.bath.thermo - l.gasTemp);
  useGame.setState({ reading: null });
  return { ...NONE, ok: misread.length === 0 && tags.length === 0, misread };
}

/** A point counts when M and θ match their scales and C was at P. */
export function readingGood(t: Exp25Trial): boolean {
  if (!t.m || !t.theta) return false;
  return (
    Math.abs(t.m.value - t.m.truth) <= CONFIG.readTol + 1e-9 &&
    Math.abs(t.theta.value - t.theta.truth) <= CONFIG.thetaTol + 1e-9 &&
    Math.abs(t.offMark ?? 0) <= GAS_PARAMS.tags.offMarkMm + 1e-9
  );
}

/** The air in the bulb was at the thermometer's temperature when this was read. */
export function gasCaughtUpAt(t: Exp25Trial): boolean {
  return t.gasLag !== null && Math.abs(t.gasLag) <= GAS_PARAMS.tags.gasLagC + 1e-9;
}
