/**
 * Attempt state of sheet 33: the balances (R′, l), the first table row, the student's line, the
 * calculation, viva, mistakes and the pending reading. The shared session slice is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp33Attempt, Exp33Trial } from '../../storage/attempt';
import type { BridgeSnapshot } from '../../sim/bridgeLab';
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

export type ReadingTask = { kind: 'length' };

export interface StageSnapshot {
  lab: BridgeSnapshot;
  run: Record<string, unknown>;
  game: Pick<
    GameState,
    'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'table' | 'graph' | 'calc' | 'viva'
  >;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp33Attempt['readings'];
  procedure: Exp33Attempt['procedure'];
  mistakes: Exp33Attempt['mistakes'];
  table: Exp33Attempt['table'];
  graph: Exp33Attempt['graph'];
  calc: Exp33Attempt['calc'];
  viva: Exp33Attempt['viva'];
  record: Exp33Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyTrial(): Exp33Trial {
  return { Rp: 0, l: null };
}

export function emptyReadings(): Exp33Attempt['readings'] {
  return { trials: [emptyTrial()] };
}

export function emptyProcedure(): Exp33Attempt['procedure'] {
  return { trials: CONFIG.trials, trialsChoice: null, wiringChecks: 0, wires: 0 };
}

export function emptyTable(): Exp33Attempt['table'] {
  return { entered: {}, checks: 0, firstOk: null };
}

export function emptyGraph(): Exp33Attempt['graph'] {
  return {
    p1: null,
    p2: null,
    G: null,
    C: null,
    bestG: null,
    bestC: null,
    dG: null,
    gradientError: null,
  };
}

export function emptyCalc(): Exp33Attempt['calc'] {
  return { entered: {}, firstWrong: -2, firstCorrect: 0, checks: 0, R: null, dR: null };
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
  const m: Exp33Attempt['mistakes'][number] = { tag, stage: g.stage };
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

export function patchProcedure(p: Partial<Exp33Attempt['procedure']>): void {
  useGame.setState({ procedure: { ...useGame.getState().procedure, ...p } });
}

export function plannedTrials(g = useGame.getState()): number {
  return g.procedure.trials;
}

export function currentTrial(g = useGame.getState()): Exp33Trial {
  return g.readings.trials[g.readings.trials.length - 1]!;
}

export function patchTrial(p: Partial<Exp33Trial>): void {
  const g = useGame.getState();
  const trials = g.readings.trials.slice();
  trials[trials.length - 1] = { ...currentTrial(g), ...p };
  useGame.setState({ readings: { ...g.readings, trials } });
}

/** The finished balances (R′ and l entered). */
export function doneReadings(g = useGame.getState()): { Rp: number; l: number }[] {
  return g.readings.trials.flatMap((t) => (t.l ? [{ Rp: t.Rp, l: t.l.value }] : []));
}
