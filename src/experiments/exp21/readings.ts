/**
 * What happens when the student reads a vernier: first the main-scale mark just before the
 * vernier's zero, then the vernier division that lines up. Shared by the UI and auto-fill.
 * Practice lets the student put a wrong entry right (flow.ts tags what is still wrong after the
 * stage, so the stars and the mistakes list agree: T49).
 */
import { SPECTRO_PARAMS as P } from '../../sim/spectroParams';
import { vernierOf, wrap180 } from '../../sim/spectroCalc';
import type { VernierEntry } from '../../storage/attempt';
import { spectro } from './run';
import { addMistake, setEntry, useGame, type ReadingTask } from './game';
import { CONFIG, type Position, type VernierId } from './content';
import { imageFor } from './actions';

/** The cross-wire against the position's image now, arc-minutes, or why it cannot be read. */
export function crosswireState(
  pos: Position,
  b = spectro(),
): { off: number } | { why: 'noImage' | 'otherImage' | 'unclamped' } {
  if (!b.state.telClamped) return { why: 'unclamped' };
  const kind = imageFor(pos);
  const seen = b.seen();
  if (!seen.some((i) => i.kind === kind))
    return { why: seen.length > 0 ? 'otherImage' : 'noImage' };
  return { off: b.crosswireOffMin(kind)! };
}

/** Whether the vernier can be read now (and if not, the key that says why). */
export function canRead(pos: Position, practice: boolean): string | null {
  const c = crosswireState(pos);
  if ('why' in c) return `read.why.${c.why}`;
  if (practice && Math.abs(c.off) > CONFIG.crosswireTolMin) return 'read.why.off';
  return null;
}

/** What the vernier shows now. */
export function vernierNow(v: VernierId) {
  return vernierOf(spectro().reading(v));
}

export interface SubmitResult {
  /** the pad moves on to the vernier division */
  next?: ReadingTask;
  /** a message key: practice asks again */
  retry?: string;
  done?: boolean;
}

/** The main-scale mark entered. Practice checks it at once (a wrong mark asks again). */
export function submitMain(task: ReadingTask, value: number): SubmitResult {
  const truth = vernierNow(task.v);
  const practice = useGame.getState().mode === 'practice';
  if (practice && Math.abs(value - truth.main) > 1e-9) {
    // a whole degree off the vernier's zero, or the other half degree
    return { retry: Math.abs(value - truth.main) === 0.5 ? 'read.mainHalf' : 'read.mainWrong' };
  }
  return { next: { ...task, step: 'div', main: value } };
}

/** The vernier division entered: the reading is main + division × 1′. */
export function submitDiv(task: ReadingTask, div: number): SubmitResult {
  const g = useGame.getState();
  const practice = g.mode === 'practice';
  if (!Number.isInteger(div) || div < 0 || div >= P.vernierDivs) return { retry: 'read.divRange' };
  const truth = vernierNow(task.v);
  const value = (task.main ?? truth.main) * 60 + div * P.leastCountMin;
  const off = wrap180((value - truth.totalMin) / 60) * 60;
  // against the unrounded reading: when the vernier's zero sits half way, two lines meet
  // equally well and either is right
  const exact = wrap180((value - spectro().reading(task.v) * 60) / 60) * 60;
  if (practice && Math.abs(exact) > 0.85) {
    if (Math.abs(off) <= CONFIG.readTolMin) {
      // close: the right answer is the neighbouring line; ask again once
      return { retry: 'read.divNear' };
    }
    return { retry: 'read.divWrong' };
  }
  const c = crosswireState(task.pos);
  const e: VernierEntry = { main: task.main ?? truth.main, div, value, truth: truth.totalMin };
  setEntry(task.pos, task.v, e, 'off' in c ? Math.round(c.off * 100) / 100 : null);
  if (!practice && Math.abs(off) > CONFIG.readTolMin) addMistake('reading_error', off);
  useGame.setState({
    reading: null,
    feedback: practice ? { key: 'read.ok', tone: 'ok', vars: { r: fmt(value) } } : null,
  });
  return { done: true };
}

/** An entry is right within the tolerance (allowing for 360°). */
export function entryOk(e: VernierEntry | null): boolean {
  if (!e) return false;
  return Math.abs(wrap180((e.value - e.truth) / 60) * 60) <= CONFIG.readTolMin;
}

/** Auto-fill: read a vernier exactly. */
export function readExactly(pos: Position, v: VernierId): void {
  const t = vernierNow(v);
  useGame.setState({ reading: { pos, v, step: 'main' } });
  submitDiv({ pos, v, step: 'div', main: t.main }, t.div);
}

function fmt(min: number): string {
  const d = Math.floor(min / 60);
  return `${d}°${Math.round(min - d * 60)}′`;
}
