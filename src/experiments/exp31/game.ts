/**
 * Attempt state of sheet 31: the student's readings per occasion (with truths for scoring), mistakes,
 * the calculation and viva, and the pending reading. The shared session slice (stage, mode,
 * hints, snapshots) is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp31Attempt, Exp31Trial, MassReading } from '../../storage/attempt';
import type { SearleSnapshot, ThermoId } from '../../sim/searleLab';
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

export type ReadingTask =
  | { kind: 'mass'; which: 'm1' | 'm2' }
  | { kind: 'thermo'; which: ThermoId }
  | { kind: 'D'; i: number }
  | { kind: 'd'; by: 'vernier' | 'rule' }
  | { kind: 'time' };

export interface StageSnapshot {
  lab: SearleSnapshot;
  run: Record<string, unknown>;
  game: Pick<GameState, 'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'calc' | 'viva'>;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp31Attempt['readings'];
  procedure: Exp31Attempt['procedure'];
  mistakes: Exp31Attempt['mistakes'];
  calc: Exp31Attempt['calc'];
  viva: Exp31Attempt['viva'];
  record: Exp31Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyTrial(): Exp31Trial {
  return {
    head: null,
    theta1: null,
    theta2: null,
    theta3: null,
    theta4: null,
    t: null,
    m2: null,
    driftAtRead: null,
    trueK: null,
  };
}

export function emptyReadings(): Exp31Attempt['readings'] {
  return { D: [null, null, null, null], d: null, m1: null, trials: [emptyTrial()] };
}

export function emptyProcedure(): Exp31Attempt['procedure'] {
  return { trials: CONFIG.trials, trialsChoice: null, mercury: false };
}

export function emptyCalc(): Exp31Attempt['calc'] {
  return {
    errorMethod: CONFIG.errorMethod,
    entered: {},
    firstWrong: -2,
    firstCorrect: 0,
    checks: 0,
    ks: [],
    k: null,
    dk: null,
  };
}

export const useGame = create<GameState>()((set) => ({
  ...sessionDefaults<StageId, StageSnapshot>('setup'),
  readings: emptyReadings(),
  procedure: emptyProcedure(),
  mistakes: [],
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
  const m: Exp31Attempt['mistakes'][number] = { tag, stage: g.stage };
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

export function patchProcedure(p: Partial<Exp31Attempt['procedure']>): void {
  useGame.setState({ procedure: { ...useGame.getState().procedure, ...p } });
}

export function notify(notice: Omit<Notice, 'id'>): void {
  notifyIn(useGame, notice);
}

/** Trials this attempt will do: the configured number, fewer if the student chose to stop. */
export function plannedTrials(g = useGame.getState()): number {
  return g.procedure.trials;
}

/** The trial in progress (the last one). */
export function currentTrial(g = useGame.getState()): Exp31Trial {
  return g.readings.trials[g.readings.trials.length - 1]!;
}

export function patchTrial(p: Partial<Exp31Trial>): void {
  const g = useGame.getState();
  const trials = g.readings.trials.slice();
  trials[trials.length - 1] = { ...currentTrial(g), ...p };
  useGame.setState({ readings: { ...g.readings, trials } });
}

export function setMass(which: 'm1' | 'm2', r: MassReading): void {
  if (which === 'm1') {
    const g = useGame.getState();
    useGame.setState({ readings: { ...g.readings, m1: r } });
  } else patchTrial({ [which]: r });
}
