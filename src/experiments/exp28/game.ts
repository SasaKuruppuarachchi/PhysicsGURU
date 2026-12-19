/**
 * Attempt state of sheet 28: the student's readings per trial (with truths for scoring), mistakes,
 * the calculation and viva, and the pending reading. The shared session slice (stage, mode,
 * hints, snapshots) is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp28Attempt, Exp28Trial, MassReading } from '../../storage/attempt';
import type { IceSnapshot } from '../../sim/iceLab';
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
  | { kind: 'mass'; which: 'm1' | 'm2' | 'm3' }
  | { kind: 'thermo'; purpose: 'room' | 'theta1' | 'theta2' };

export interface StageSnapshot {
  lab: IceSnapshot;
  run: Record<string, unknown>;
  game: Pick<GameState, 'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'calc' | 'viva'>;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp28Attempt['readings'];
  procedure: Exp28Attempt['procedure'];
  mistakes: Exp28Attempt['mistakes'];
  calc: Exp28Attempt['calc'];
  viva: Exp28Attempt['viva'];
  record: Exp28Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyTrial(): Exp28Trial {
  return {
    m2: null,
    theta1: null,
    theta2: null,
    m3: null,
    pieces: 0,
    trueTheta1: null,
    trueTheta2: null,
  };
}

export function emptyReadings(): Exp28Attempt['readings'] {
  return { m1: null, room: null, trials: [emptyTrial()] };
}

export function emptyProcedure(): Exp28Attempt['procedure'] {
  return {
    trials: CONFIG.trials,
    startAbove: CONFIG.startAbove,
    endBelow: CONFIG.endBelow,
    fillShare: [],
    trialsChoice: null,
  };
}

export function emptyCalc(): Exp28Attempt['calc'] {
  return {
    errorMethod: CONFIG.errorMethod,
    entered: {},
    firstWrong: -2,
    firstCorrect: 0,
    checks: 0,
    Ls: [],
    L: null,
    dL: null,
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
  const m: Exp28Attempt['mistakes'][number] = { tag, stage: g.stage };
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

export function patchProcedure(p: Partial<Exp28Attempt['procedure']>): void {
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
export function currentTrial(g = useGame.getState()): Exp28Trial {
  return g.readings.trials[g.readings.trials.length - 1]!;
}

export function patchTrial(p: Partial<Exp28Trial>): void {
  const g = useGame.getState();
  const trials = g.readings.trials.slice();
  trials[trials.length - 1] = { ...currentTrial(g), ...p };
  useGame.setState({ readings: { ...g.readings, trials } });
}

export function setMass(which: 'm1' | 'm2' | 'm3', r: MassReading): void {
  if (which === 'm1') {
    const g = useGame.getState();
    useGame.setState({ readings: { ...g.readings, m1: r } });
  } else patchTrial({ [which]: r });
}
