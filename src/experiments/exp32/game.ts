/**
 * Attempt state of sheet 32: the points (V, I), the student's line, the calculation, viva,
 * mistakes and the pending reading. The shared session slice is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp32Attempt, Exp32Trial } from '../../storage/attempt';
import type { ViSnapshot } from '../../sim/viLab';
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

/** The meters' needles as last seen with the key down (what the student reads from). */
export interface Seen {
  amm: number;
  volt: number;
  ammRange: number;
  voltRange: number;
}

export type ReadingTask = { kind: 'meters'; seen: Seen };

export interface StageSnapshot {
  lab: ViSnapshot;
  run: Record<string, unknown>;
  game: Pick<
    GameState,
    'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'graph' | 'calc' | 'viva'
  >;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp32Attempt['readings'];
  procedure: Exp32Attempt['procedure'];
  mistakes: Exp32Attempt['mistakes'];
  graph: Exp32Attempt['graph'];
  calc: Exp32Attempt['calc'];
  viva: Exp32Attempt['viva'];
  record: Exp32Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyTrial(): Exp32Trial {
  return { slider: 1, V: null, I: null, keyS: 0 };
}

export function emptyReadings(): Exp32Attempt['readings'] {
  return { trials: [emptyTrial()] };
}

export function emptyProcedure(): Exp32Attempt['procedure'] {
  return { trials: CONFIG.trials, trialsChoice: null, wiringChecks: 0, wires: 0, leadSwaps: 0 };
}

export function emptyGraph(): Exp32Attempt['graph'] {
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

export function emptyCalc(): Exp32Attempt['calc'] {
  return {
    entered: {},
    firstWrong: -2,
    firstCorrect: 0,
    checks: 0,
    r: null,
    dr: null,
    E: null,
    dE: null,
  };
}

export const useGame = create<GameState>()((set) => ({
  ...sessionDefaults<StageId, StageSnapshot>('setup'),
  readings: emptyReadings(),
  procedure: emptyProcedure(),
  mistakes: [],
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
  const m: Exp32Attempt['mistakes'][number] = { tag, stage: g.stage };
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

export function patchProcedure(p: Partial<Exp32Attempt['procedure']>): void {
  useGame.setState({ procedure: { ...useGame.getState().procedure, ...p } });
}

export function plannedTrials(g = useGame.getState()): number {
  return g.procedure.trials;
}

export function currentTrial(g = useGame.getState()): Exp32Trial {
  return g.readings.trials[g.readings.trials.length - 1]!;
}

export function patchTrial(p: Partial<Exp32Trial>): void {
  const g = useGame.getState();
  const trials = g.readings.trials.slice();
  trials[trials.length - 1] = { ...currentTrial(g), ...p };
  useGame.setState({ readings: { ...g.readings, trials } });
}

/** The finished points (V in mV and I in mA, as entered). */
export function doneReadings(g = useGame.getState()): { V: number; I: number }[] {
  return g.readings.trials.flatMap((t) => (t.V && t.I ? [{ V: t.V.value, I: t.I.value }] : []));
}
