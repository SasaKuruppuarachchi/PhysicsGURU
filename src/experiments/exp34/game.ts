/**
 * Attempt state of sheet 34: the balances (R, l, θ) at each temperature, the first table column,
 * the student's line, the calculation, viva, mistakes and the pending reading. The shared session
 * slice is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp34Attempt, Exp34Trial } from '../../storage/attempt';
import type { AlphaSnapshot } from '../../sim/alphaLab';
import {
  askChoiceIn,
  askConfirmIn,
  notifyIn,
  sessionDefaults,
  type Notice,
  type SessionState,
} from '../../engine/session';
import { emptyViva } from '../../engine/viva';
import { CONFIG, PLAN, type StageId } from './content';

export type ReadingTask = { kind: 'balance' };

export interface StageSnapshot {
  lab: AlphaSnapshot;
  run: Record<string, unknown>;
  game: Pick<
    GameState,
    'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'table' | 'graph' | 'calc' | 'viva'
  >;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp34Attempt['readings'];
  procedure: Exp34Attempt['procedure'];
  mistakes: Exp34Attempt['mistakes'];
  table: Exp34Attempt['table'];
  graph: Exp34Attempt['graph'];
  calc: Exp34Attempt['calc'];
  viva: Exp34Attempt['viva'];
  record: Exp34Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

/** The n-th planned balance (0-based), not yet taken. */
export function emptyTrial(n = 0): Exp34Trial {
  const p = PLAN[Math.min(n, PLAN.length - 1)]!;
  return { target: p.target, dir: p.dir, R: 0, l: null, theta: null };
}

export function emptyReadings(): Exp34Attempt['readings'] {
  return { trials: [emptyTrial()] };
}

export function emptyProcedure(): Exp34Attempt['procedure'] {
  return { trials: CONFIG.trials, trialsChoice: null, wiringChecks: 0, wires: 0, stirs: 0 };
}

export function emptyTable(): Exp34Attempt['table'] {
  return { entered: {}, checks: 0, firstOk: null };
}

export function emptyGraph(): Exp34Attempt['graph'] {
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

export function emptyCalc(): Exp34Attempt['calc'] {
  return { entered: {}, firstWrong: -2, firstCorrect: 0, checks: 0, alpha: null, dAlpha: null };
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
  const m: Exp34Attempt['mistakes'][number] = { tag, stage: g.stage };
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

export function patchProcedure(p: Partial<Exp34Attempt['procedure']>): void {
  useGame.setState({ procedure: { ...useGame.getState().procedure, ...p } });
}

export function plannedTrials(g = useGame.getState()): number {
  return g.procedure.trials;
}

export function currentTrial(g = useGame.getState()): Exp34Trial {
  return g.readings.trials[g.readings.trials.length - 1]!;
}

export function patchTrial(p: Partial<Exp34Trial>): void {
  const g = useGame.getState();
  const trials = g.readings.trials.slice();
  trials[trials.length - 1] = { ...currentTrial(g), ...p };
  useGame.setState({ readings: { ...g.readings, trials } });
}

/** The finished balances (l and θ entered). */
export function doneReadings(g = useGame.getState()): Exp34Trial[] {
  return g.readings.trials.filter((t) => t.l && t.theta);
}
