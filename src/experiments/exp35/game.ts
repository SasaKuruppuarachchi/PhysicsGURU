/**
 * Attempt state of sheet 35: the balances (method, Q, R₀, l), the ratios of circuits (a) and (b)
 * worked by hand, the student's line, the calculation, viva, mistakes and the pending reading.
 * The shared session slice is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp35Attempt, Exp35Trial } from '../../storage/attempt';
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
import { CONFIG, planFor, type PlannedBalance, type StageId } from './content';

export type ReadingTask = { kind: 'balance' };

export interface StageSnapshot {
  lab: PotSnapshot;
  run: Record<string, unknown>;
  game: Pick<
    GameState,
    'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'ratios' | 'graph' | 'calc' | 'viva'
  >;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp35Attempt['readings'];
  procedure: Exp35Attempt['procedure'];
  mistakes: Exp35Attempt['mistakes'];
  ratios: Exp35Attempt['ratios'];
  graph: Exp35Attempt['graph'];
  calc: Exp35Attempt['calc'];
  viva: Exp35Attempt['viva'];
  record: Exp35Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

/** The plan for this attempt (fewer pairs if the student stopped early). */
export function plan(g = useGame.getState()): PlannedBalance[] {
  return planFor(g.procedure.pairs);
}

/** The n-th planned balance (0-based), not yet taken. */
export function emptyTrial(n = 0, pairs = CONFIG.pairs): Exp35Trial {
  const all = planFor(pairs);
  const p = all[Math.min(n, all.length - 1)]!;
  return { method: p.method, q: p.q, R0: 0, l: null };
}

export function emptyReadings(): Exp35Attempt['readings'] {
  return { trials: [emptyTrial()] };
}

export function emptyProcedure(): Exp35Attempt['procedure'] {
  return { pairs: CONFIG.pairs, trialsChoice: null, wiringChecks: 0, wires: 0, rewiringChecks: 0 };
}

export function emptyRatios(): Exp35Attempt['ratios'] {
  return { entered: {}, checks: 0, firstCorrect: 0, a: null, dA: null, b: null, dB: null };
}

export function emptyGraph(): Exp35Attempt['graph'] {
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

export function emptyCalc(): Exp35Attempt['calc'] {
  return { entered: {}, firstWrong: -2, firstCorrect: 0, checks: 0, ratio: null, dRatio: null };
}

export const useGame = create<GameState>()((set) => ({
  ...sessionDefaults<StageId, StageSnapshot>('setup'),
  readings: emptyReadings(),
  procedure: emptyProcedure(),
  mistakes: [],
  ratios: emptyRatios(),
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
  const m: Exp35Attempt['mistakes'][number] = { tag, stage: g.stage };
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

export function patchProcedure(p: Partial<Exp35Attempt['procedure']>): void {
  useGame.setState({ procedure: { ...useGame.getState().procedure, ...p } });
}

export function plannedTrials(g = useGame.getState()): number {
  return plan(g).length;
}

export function currentTrial(g = useGame.getState()): Exp35Trial {
  return g.readings.trials[g.readings.trials.length - 1]!;
}

export function patchTrial(p: Partial<Exp35Trial>): void {
  const g = useGame.getState();
  const trials = g.readings.trials.slice();
  trials[trials.length - 1] = { ...currentTrial(g), ...p };
  useGame.setState({ readings: { ...g.readings, trials } });
}

/** The finished balances (l entered). */
export function doneReadings(g = useGame.getState()): Exp35Trial[] {
  return g.readings.trials.filter((t) => t.l);
}

/** The balance length of the finished reading with this method and Q (the last one). */
export function lengthOf(method: 'a' | 'b', q: 'C' | 'D', g = useGame.getState()): number | null {
  const t = doneReadings(g).filter((r) => r.method === method && r.q === q);
  return t.length > 0 ? t[t.length - 1]!.l!.value : null;
}

/** The graph method's finished pairs, in order: (l₁″ with Q to C, l₂″ with Q to D) at each R₀. */
export function pairs(g = useGame.getState()): { R0: number; x: number; y: number }[] {
  const out: { R0: number; x: number; y: number }[] = [];
  const done = doneReadings(g).filter((t) => t.method === 'g');
  for (let i = 0; i + 1 < done.length; i += 2) {
    const c = done[i]!;
    const d = done[i + 1]!;
    if (c.q === 'C' && d.q === 'D' && c.R0 === d.R0)
      out.push({ R0: c.R0, x: c.l!.value, y: d.l!.value });
  }
  return out;
}
