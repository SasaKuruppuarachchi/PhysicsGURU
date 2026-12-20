/**
 * Attempt state of sheet 25: the barometer and the pointer's mark, M's level and θ at each
 * temperature, the first table column, the student's line, the calculation, viva, mistakes and
 * the pending reading. The shared session slice is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp25Attempt, Exp25Trial } from '../../storage/attempt';
import type { GasSnapshot } from '../../sim/gasLab';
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

/** a pending reading: the barometer, the pointer's mark, M's level, or the thermometer */
export type ReadingTask = { kind: 'atmosphere' | 'pointer' | 'm' | 'theta' };

export interface StageSnapshot {
  lab: GasSnapshot;
  run: Record<string, unknown>;
  game: Pick<
    GameState,
    'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'table' | 'graph' | 'calc' | 'viva'
  >;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp25Attempt['readings'];
  procedure: Exp25Attempt['procedure'];
  mistakes: Exp25Attempt['mistakes'];
  table: Exp25Attempt['table'];
  graph: Exp25Attempt['graph'];
  calc: Exp25Attempt['calc'];
  viva: Exp25Attempt['viva'];
  record: Exp25Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

/** The n-th planned reading (0-based), not yet taken. */
export function emptyTrial(n = 0): Exp25Trial {
  const p = PLAN[Math.min(n, PLAN.length - 1)]!;
  return { target: p.target, dir: p.dir, m: null, theta: null, offMark: null, gasLag: null };
}

export function emptyReadings(): Exp25Attempt['readings'] {
  return { atmosphere: null, pointer: null, trials: [emptyTrial()] };
}

export function emptyProcedure(): Exp25Attempt['procedure'] {
  return { trials: CONFIG.trials, trialsChoice: null, stirs: 0 };
}

export function emptyTable(): Exp25Attempt['table'] {
  return { entered: {}, checks: 0, firstOk: null };
}

export function emptyGraph(): Exp25Attempt['graph'] {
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

export function emptyCalc(): Exp25Attempt['calc'] {
  return { entered: {}, firstWrong: -2, firstCorrect: 0, checks: 0, gamma: null, dGamma: null };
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
  const m: Exp25Attempt['mistakes'][number] = { tag, stage: g.stage };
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

export function patchProcedure(p: Partial<Exp25Attempt['procedure']>): void {
  useGame.setState({ procedure: { ...useGame.getState().procedure, ...p } });
}

export function plannedTrials(g = useGame.getState()): number {
  return g.procedure.trials;
}

export function currentTrial(g = useGame.getState()): Exp25Trial {
  return g.readings.trials[g.readings.trials.length - 1]!;
}

export function patchTrial(p: Partial<Exp25Trial>): void {
  const g = useGame.getState();
  const trials = g.readings.trials.slice();
  trials[trials.length - 1] = { ...currentTrial(g), ...p };
  useGame.setState({ readings: { ...g.readings, trials } });
}

/** The finished readings (M's level and θ entered). */
export function doneReadings(g = useGame.getState()): Exp25Trial[] {
  return g.readings.trials.filter((t) => t.m && t.theta);
}

/** h of a reading: M above P, as read, mm (null before both are read) */
export function hOf(t: Exp25Trial, g = useGame.getState()): number | null {
  const p = g.readings.pointer;
  return t.m && p ? t.m.value - p.value : null;
}
