/**
 * Attempt state of sheet 29: the student's readings per trial (with truths for scoring), mistakes,
 * the calculation and viva, and the pending reading. The shared session slice (stage, mode,
 * hints, snapshots) is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp29Attempt, Exp29Trial, MassReading } from '../../storage/attempt';
import type { SteamSnapshot } from '../../sim/steamLab';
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
  lab: SteamSnapshot;
  run: Record<string, unknown>;
  game: Pick<GameState, 'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'calc' | 'viva'>;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp29Attempt['readings'];
  procedure: Exp29Attempt['procedure'];
  mistakes: Exp29Attempt['mistakes'];
  calc: Exp29Attempt['calc'];
  viva: Exp29Attempt['viva'];
  record: Exp29Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyTrial(): Exp29Trial {
  return {
    m2: null,
    theta1: null,
    theta2: null,
    m3: null,
    steamG: 0,
    drops: 0,
    wipes: 0,
    trueTheta1: null,
    trueTheta2: null,
  };
}

export function emptyReadings(): Exp29Attempt['readings'] {
  return { m1: null, room: null, trials: [emptyTrial()] };
}

export function emptyProcedure(): Exp29Attempt['procedure'] {
  return {
    trials: CONFIG.trials,
    startBelow: CONFIG.startBelow,
    endAbove: CONFIG.endAbove,
    rimGapMm: [],
    trialsChoice: null,
  };
}

export function emptyCalc(): Exp29Attempt['calc'] {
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
  const m: Exp29Attempt['mistakes'][number] = { tag, stage: g.stage };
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

export function patchProcedure(p: Partial<Exp29Attempt['procedure']>): void {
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
export function currentTrial(g = useGame.getState()): Exp29Trial {
  return g.readings.trials[g.readings.trials.length - 1]!;
}

export function patchTrial(p: Partial<Exp29Trial>): void {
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
