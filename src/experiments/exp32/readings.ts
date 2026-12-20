/**
 * The meter readings of one point: V and I read off the needles as seen with the key down,
 * checked against those needles (to half a division) and against the sheet's current steps.
 */
import { VI_PARAMS } from '../../sim/viParams';
import { divisionOf, fullScale } from '../../sim/viLab';
import type { Exp32Meter, Exp32Trial } from '../../storage/attempt';
import { CONFIG } from './content';
import { addMistake, doneReadings, patchTrial, useGame, type Seen } from './game';
import { useRun } from './run';

/** What the needles showed, mA and mV, and the value of one division of each range. */
export function seenValues(seen: Seen) {
  return {
    I: seen.amm * fullScale('amm', seen.ammRange),
    V: seen.volt * fullScale('volt', seen.voltRange),
    dI: divisionOf('amm', seen.ammRange),
    dV: divisionOf('volt', seen.voltRange),
  };
}

/** A needle on a stop cannot be read. */
export function seenOnStop(seen: Seen): boolean {
  const stop = (n: number) => n >= VI_PARAMS.stopHigh - 1e-9 || n <= VI_PARAMS.stopLow + 1e-9;
  return stop(seen.amm) || stop(seen.volt);
}

let retried = false;
export function resetRetry(): void {
  retried = false;
}

export interface Submitted {
  ok: boolean;
  /** far off: asked to look again once, nothing recorded */
  retry: boolean;
  /** the step from the last point is far from the sheet's 25 mA */
  uneven: boolean;
  /** which meters were misread (more than half a division off) */
  misread: ('volt' | 'amm')[];
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/** Record V (mV) and I (mA) for this point. */
export function submitMeters(V: number, I: number, seen: Seen): Submitted {
  const t = seenValues(seen);
  const off = (v: number, truth: number, div: number) => Math.abs(v - truth) / div;
  const offV = off(V, t.V, t.dV);
  const offI = off(I, t.I, t.dI);
  if ((offV > CONFIG.retryDiv || offI > CONFIG.retryDiv) && !retried) {
    retried = true;
    return { ok: false, retry: true, uneven: false, misread: [] };
  }
  retried = false;
  const before = doneReadings();
  const meter = (value: number, truth: number, range: number): Exp32Meter => ({
    value: r2(value),
    truth: r2(truth),
    range,
  });
  patchTrial({
    slider: useRun.getState().lab.state.slider,
    V: meter(V, t.V, fullScale('volt', seen.voltRange)),
    I: meter(I, t.I, fullScale('amm', seen.ammRange)),
    keyS: r2(useRun.getState().pressS),
  });
  const misread = [
    ...(offV > CONFIG.readDiv + 1e-9 ? ['volt' as const] : []),
    ...(offI > CONFIG.readDiv + 1e-9 ? ['amm' as const] : []),
  ];
  const ok = misread.length === 0;
  if (!ok) addMistake('reading_error');
  if (before.length === 0 && I > VI_PARAMS.tags.startMaxMA) addMistake('start_low_R', I);
  const last = before[before.length - 1];
  const step = last ? Math.abs(I - last.I) : null;
  const uneven = step !== null && (step < VI_PARAMS.tags.stepMin || step > VI_PARAMS.tags.stepMax);
  if (uneven) addMistake('uneven_steps', step!);
  useGame.setState({ reading: null });
  return { ok, retry: false, uneven, misread };
}

/** A point counts when both meters were read to half a division of the needle. */
export function readingGood(t: Exp32Trial): boolean {
  if (!t.V || !t.I) return false;
  const dV = divisionOf('volt', t.V.range === VI_PARAMS.voltmeterRanges[0] ? 0 : 1);
  const dI = divisionOf('amm', t.I.range === VI_PARAMS.ammeterRanges[0] ? 0 : 1);
  return (
    Math.abs(t.V.value - t.V.truth) <= CONFIG.readDiv * dV + 0.01 &&
    Math.abs(t.I.value - t.I.truth) <= CONFIG.readDiv * dI + 0.01
  );
}
