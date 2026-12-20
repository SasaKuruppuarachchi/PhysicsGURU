/**
 * Reading the rule: what each distance is from the index marks (to the rule's 1 mm), checking
 * what the student typed, and the order of the readings (real: u, v; mirror: u, x, y). When the
 * last distance is in, the reading keeps how far the tips were apart and the true v.
 */
import { readMark } from '../../sim/lensProcedure';
import { LENS_PARAMS as P } from '../../sim/lensParams';
import type { Exp22Mark, Exp22Trial } from '../../storage/attempt';
import { CONFIG } from './content';
import {
  addMistake,
  currentTrial,
  patchProcedure,
  patchLast,
  patchTrial,
  trialDone,
  useGame,
  type ReadQ,
} from './game';
import { eyeSwung } from './actions';
import { useRun } from './run';

const r1 = (x: number) => Math.round(x * 10) / 10;

/** The distance the marks give now, cm (null if an item is not on the bench). */
export function truthOf(q: ReadQ): number | null {
  const run = useRun.getState();
  const s = run.bench.state;
  const lens = readMark(s.lens);
  switch (q) {
    case 'rough':
      return run.card === null ? null : r1(lens - readMark(run.card));
    case 'u':
      return r1(readMark(s.object) - lens);
    case 'v':
      return s.search === null ? null : r1(lens - readMark(s.search));
    case 'x':
      return s.mirror === null ? null : r1(lens - readMark(s.mirror));
    case 'y':
      return s.mirror === null || s.pinB === null
        ? null
        : r1(readMark(s.mirror) - readMark(s.pinB));
  }
}

/** The distances of a reading, in the order they are read. */
export function readOrder(kind: Exp22Trial['kind']): ReadQ[] {
  return kind === 'real' ? ['u', 'v'] : ['u', 'x', 'y'];
}

/** A distance off by more than this is asked again once (a slip of the finger), cm. */
const RETRY_CM = 3;
let retried = false;
export function resetRetry(): void {
  retried = false;
}

export interface Submitted {
  ok: boolean;
  retry: boolean;
}

/**
 * Enter a distance of the reading being taken. Returns whether it was read right; a value far off
 * is asked again once. After the last distance the reading is finished.
 */
export function submitDistance(kind: Exp22Trial['kind'], q: ReadQ, value: number): Submitted {
  const truth = truthOf(q);
  if (truth === null) return { ok: false, retry: false };
  if (Math.abs(value - truth) > RETRY_CM && !retried) {
    retried = true;
    return { ok: false, retry: true };
  }
  retried = false;
  const mark: Exp22Mark = { value: Math.round(value * 100) / 100, truth };
  const ok = Math.abs(value - truth) <= CONFIG.readTol + 1e-9;
  if (!ok) addMistake('reading_error', value - truth);
  patchTrial(kind, { [q]: mark });
  const order = readOrder(kind);
  const next = order[order.indexOf(q) + 1];
  if (next) {
    useGame.setState({ reading: { q: next } });
    return { ok, retry: false };
  }
  finishReading();
  return { ok, retry: false };
}

/** Keep how good the match was, and the mistakes it carries. */
function finishReading(): void {
  const b = useRun.getState().bench;
  const m = b.matchPoint();
  const img = b.image();
  patchLast({
    gap: m !== null && Number.isFinite(img.at) ? Math.round((m - img.at) * 1000) / 1000 : null,
    vTrue: Number.isFinite(img.v) ? Math.round(img.v * 1000) / 1000 : null,
    eyeBack: b.state.eyeBack,
  });
  for (const t of b.judge()) addMistake(t);
  if (!eyeSwung()) patchProcedure({ noSwing: useGame.getState().procedure.noSwing + 1 });
  useGame.setState({ reading: null });
}

/** A reading counts when every distance was read right and the tips showed no parallax. */
export function readingGood(t: Exp22Trial): boolean {
  if (!trialDone(t)) return false;
  const marks = [t.u, t.v, t.x, t.y].filter((m): m is Exp22Mark => m !== null);
  const read = marks.every((m) => Math.abs(m.value - m.truth) <= CONFIG.readTol + 1e-9);
  return read && t.gap !== null && Math.abs(t.gap) <= P.tags.parallaxLeftCm;
}

/** The reading being taken has its first distance in (the pad is part way). */
export function readingStarted(kind: Exp22Trial['kind']): boolean {
  const t = currentTrial(kind);
  return !!t.u && !trialDone(t);
}
