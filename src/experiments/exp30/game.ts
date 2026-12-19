/**
 * Attempt state of sheet 30: room readings, the readings of each cooling–warming trial (with
 * truths for scoring), mistakes, calculation, viva and the pending reading. The shared session
 * slice (stage, mode, hints, snapshots) is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp30Attempt, Exp30Trial } from '../../storage/attempt';
import type { DewSnapshot } from '../../sim/dewLab';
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

export type ReadingPurpose = 'theta1' | 'theta2' | 'T2' | 'T1';
export type ReadingTask = { kind: 'thermo'; purpose: ReadingPurpose };

export interface StageSnapshot {
  lab: DewSnapshot;
  run: Record<string, unknown>;
  game: Pick<GameState, 'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'calc' | 'viva'>;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp30Attempt['readings'];
  procedure: Exp30Attempt['procedure'];
  mistakes: Exp30Attempt['mistakes'];
  calc: Exp30Attempt['calc'];
  viva: Exp30Attempt['viva'];
  record: Exp30Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyTrial(): Exp30Trial {
  return { T2: null, T1: null, pieces: 0, trueAppear: null, trueClear: null };
}

export function emptyReadings(): Exp30Attempt['readings'] {
  return { theta1: null, theta2: null, trials: [emptyTrial()] };
}

export function emptyProcedure(): Exp30Attempt['procedure'] {
  return {
    trials: CONFIG.trials,
    trialsChoice: null,
    fillShare: null,
    fanOff: false,
    screen: false,
    reference: false,
  };
}

export function emptyCalc(): Exp30Attempt['calc'] {
  return {
    pairing: CONFIG.pairing,
    entered: {},
    firstWrong: -2,
    firstCorrect: 0,
    checks: 0,
    T: null,
    RH: null,
    dRH: null,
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
  const m: Exp30Attempt['mistakes'][number] = { tag, stage: g.stage };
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

export function patchProcedure(p: Partial<Exp30Attempt['procedure']>): void {
  useGame.setState({ procedure: { ...useGame.getState().procedure, ...p } });
}

/** Trials this attempt will do: the configured number, fewer if the student chose to stop. */
export function plannedTrials(g = useGame.getState()): number {
  return g.procedure.trials;
}

export function currentTrial(g = useGame.getState()): Exp30Trial {
  return g.readings.trials[g.readings.trials.length - 1]!;
}

export function patchTrial(p: Partial<Exp30Trial>): void {
  const g = useGame.getState();
  const trials = g.readings.trials.slice();
  trials[trials.length - 1] = { ...currentTrial(g), ...p };
  useGame.setState({ readings: { ...g.readings, trials } });
}
