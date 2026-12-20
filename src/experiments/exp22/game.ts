/**
 * Attempt state of sheets 22(i)/(ii): the rough focal length, the images (real and virtual), the
 * table column worked by hand, the student's line, the calculation, viva, mistakes and the
 * pending reading. The shared session slice is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp22Attempt, Exp22Trial } from '../../storage/attempt';
import type { LensSnapshot } from '../../sim/lensBench';
import {
  askChoiceIn,
  askConfirmIn,
  notifyIn,
  sessionDefaults,
  type Notice,
  type SessionState,
} from '../../engine/session';
import { emptyViva } from '../../engine/viva';
import { CONFIG, variant, type StageId } from './content';

/** A distance being read on the number pad. */
export type ReadQ = 'rough' | 'u' | 'v' | 'x' | 'y';
export type ReadingTask = { q: ReadQ };

export interface StageSnapshot {
  bench: LensSnapshot;
  run: Record<string, unknown>;
  game: Pick<
    GameState,
    | 'rough'
    | 'readings'
    | 'procedure'
    | 'mistakes'
    | 'setupTried'
    | 'table'
    | 'graph'
    | 'calc'
    | 'viva'
  >;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  rough: Exp22Attempt['rough'];
  readings: Exp22Attempt['readings'];
  procedure: Exp22Attempt['procedure'];
  mistakes: Exp22Attempt['mistakes'];
  table: Exp22Attempt['table'];
  graph: Exp22Attempt['graph'];
  calc: Exp22Attempt['calc'];
  viva: Exp22Attempt['viva'];
  record: Exp22Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyTrial(kind: Exp22Trial['kind']): Exp22Trial {
  return { kind, u: null, v: null, x: null, y: null, gap: null, vTrue: null, eyeBack: null };
}

export function emptyReadings(): Exp22Attempt['readings'] {
  return { trials: [] };
}

export function emptyProcedure(): Exp22Attempt['procedure'] {
  const v = variant();
  return {
    plannedReal: v === 'i' ? CONFIG.realReadings : 0,
    plannedVirtual: CONFIG.virtualReadings[v],
    trialsChoice: null,
    noSwing: 0,
  };
}

export function emptyTable(): Exp22Attempt['table'] {
  return { entered: {}, checks: 0, firstOk: null };
}

export function emptyGraph(): Exp22Attempt['graph'] {
  return {
    p1: null,
    p2: null,
    G: null,
    C: null,
    bestG: null,
    bestC: null,
    dG: null,
    dC: null,
    gradientError: null,
  };
}

export function emptyCalc(): Exp22Attempt['calc'] {
  return { entered: {}, firstWrong: -2, firstCorrect: 0, checks: 0, f: null, df: null };
}

export const useGame = create<GameState>()((set) => ({
  ...sessionDefaults<StageId, StageSnapshot>('setup'),
  rough: null,
  readings: emptyReadings(),
  procedure: emptyProcedure(),
  mistakes: [],
  table: emptyTable(),
  graph: emptyGraph(),
  calc: emptyCalc(),
  viva: emptyViva(),
  record: null,
  saved: null,
  setupTried: [],
  reading: null,
  set: (p) => set(p),
}));

/** Record a mistake once per tag (the first occurrence keeps its stage and detail). */
export function addMistake(tag: MistakeTag, detail?: number): void {
  const g = useGame.getState();
  if (g.mistakes.some((m) => m.tag === tag)) return;
  const m: Exp22Attempt['mistakes'][number] = { tag, stage: g.stage };
  if (detail !== undefined) m.detail = Math.round(detail * 100) / 100;
  useGame.setState({ mistakes: [...g.mistakes, m] });
}

export function askConfirm(key: string, scope?: 'common'): Promise<boolean> {
  return askConfirmIn(useGame, key, scope);
}

export function askChoice(
  key: string,
  yesKey: string,
  noKey: string,
  vars?: Record<string, string | number>,
): Promise<boolean> {
  return askChoiceIn(useGame, key, { yesKey, noKey }, vars);
}

export function notify(notice: Omit<Notice, 'id'>): void {
  notifyIn(useGame, notice);
}

export function patchProcedure(p: Partial<Exp22Attempt['procedure']>): void {
  useGame.setState({ procedure: { ...useGame.getState().procedure, ...p } });
}

/** The readings of one kind, finished or not. */
export function trialsOf(kind: Exp22Trial['kind'], g = useGame.getState()): Exp22Trial[] {
  return g.readings.trials.filter((t) => t.kind === kind);
}

/** A reading is finished when every distance of its kind is in. */
export function trialDone(t: Exp22Trial): boolean {
  return t.kind === 'real' ? !!t.u && !!t.v : !!t.u && !!t.x && !!t.y;
}

export function doneOf(kind: Exp22Trial['kind'], g = useGame.getState()): Exp22Trial[] {
  return trialsOf(kind, g).filter(trialDone);
}

export function planned(kind: Exp22Trial['kind'], g = useGame.getState()): number {
  return kind === 'real' ? g.procedure.plannedReal : g.procedure.plannedVirtual;
}

/** The reading being taken now (the last one), creating it if the last is of another kind. */
export function currentTrial(kind: Exp22Trial['kind'], g = useGame.getState()): Exp22Trial {
  const last = g.readings.trials[g.readings.trials.length - 1];
  if (last && last.kind === kind && !trialDone(last)) return last;
  return emptyTrial(kind);
}

/** Merge into the reading being taken (appended first if it is new). */
export function patchTrial(kind: Exp22Trial['kind'], p: Partial<Exp22Trial>): void {
  const g = useGame.getState();
  const trials = g.readings.trials.slice();
  const last = trials[trials.length - 1];
  if (last && last.kind === kind && !trialDone(last)) trials[trials.length - 1] = { ...last, ...p };
  else trials.push({ ...emptyTrial(kind), ...p });
  useGame.setState({ readings: { ...g.readings, trials } });
}

/** Merge into the last reading (finished or not). */
export function patchLast(p: Partial<Exp22Trial>): void {
  const g = useGame.getState();
  const trials = g.readings.trials.slice();
  const last = trials[trials.length - 1];
  if (!last) return;
  trials[trials.length - 1] = { ...last, ...p };
  useGame.setState({ readings: { ...g.readings, trials } });
}
