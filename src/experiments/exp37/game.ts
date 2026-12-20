/**
 * Attempt state of sheet 37: the balances (R, l), the table column worked by hand, the student's
 * line, the calculation, viva, mistakes and the pending reading. The shared session slice is
 * spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp37Attempt, Exp37Trial } from '../../storage/attempt';
import type { PotSnapshot } from '../../sim/potLab';
import {
  askChoiceIn,
  askConfirmIn,
  notifyIn,
  sessionDefaults,
  type Notice,
  type SessionState,
} from '../../engine/session';
import { emptyViva } from '../../engine/viva';
import { CONFIG, type StageId } from './content';

export type ReadingTask = { kind: 'balance' };

export interface StageSnapshot {
  lab: PotSnapshot;
  run: Record<string, unknown>;
  game: Pick<
    GameState,
    'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'table' | 'graph' | 'calc' | 'viva'
  >;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp37Attempt['readings'];
  procedure: Exp37Attempt['procedure'];
  mistakes: Exp37Attempt['mistakes'];
  table: Exp37Attempt['table'];
  graph: Exp37Attempt['graph'];
  calc: Exp37Attempt['calc'];
  viva: Exp37Attempt['viva'];
  record: Exp37Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyTrial(): Exp37Trial {
  return { R: 0, l: null, loadS: 0 };
}

export function emptyReadings(): Exp37Attempt['readings'] {
  return { trials: [emptyTrial()] };
}

export function emptyProcedure(): Exp37Attempt['procedure'] {
  return {
    planned: CONFIG.readings,
    trialsChoice: null,
    wiringChecks: 0,
    wires: 0,
    longestLoadS: 0,
  };
}

export function emptyTable(): Exp37Attempt['table'] {
  return { entered: {}, checks: 0, firstOk: null };
}

export function emptyGraph(): Exp37Attempt['graph'] {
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

export function emptyCalc(): Exp37Attempt['calc'] {
  return { entered: {}, firstWrong: -2, firstCorrect: 0, checks: 0, r: null, dr: null };
}

export const useGame = create<GameState>()((set) => ({
  ...sessionDefaults<StageId, StageSnapshot>('setup'),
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
  const m: Exp37Attempt['mistakes'][number] = { tag, stage: g.stage };
  if (detail !== undefined) m.detail = Math.round(detail * 100) / 100;
  useGame.setState({ mistakes: [...g.mistakes, m] });
}

export function hasMistake(tag: MistakeTag): boolean {
  return useGame.getState().mistakes.some((m) => m.tag === tag);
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

export function patchProcedure(p: Partial<Exp37Attempt['procedure']>): void {
  useGame.setState({ procedure: { ...useGame.getState().procedure, ...p } });
}

export function plannedTrials(g = useGame.getState()): number {
  return g.procedure.planned;
}

export function currentTrial(g = useGame.getState()): Exp37Trial {
  return g.readings.trials[g.readings.trials.length - 1]!;
}

export function patchTrial(p: Partial<Exp37Trial>): void {
  const g = useGame.getState();
  const trials = g.readings.trials.slice();
  trials[trials.length - 1] = { ...currentTrial(g), ...p };
  useGame.setState({ readings: { ...g.readings, trials } });
}

/** The finished balances (l entered). */
export function doneReadings(g = useGame.getState()): Exp37Trial[] {
  return g.readings.trials.filter((t) => t.l);
}

/** R values already used by a finished balance. */
export function usedR(g = useGame.getState()): number[] {
  return doneReadings(g).map((t) => t.R);
}
