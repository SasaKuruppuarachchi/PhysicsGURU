/**
 * Procedure progress for one attempt: current stage, the student's readings (with truths for
 * scoring), mistakes, hints and the pending reading/confirmation UI.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { AttemptRecord, MassReading, TimedReading } from '../../storage/attempt';
import { CONFIG, type StageId } from './content';
import type { ThermoId } from './truth';
import type { LabSnapshot } from '../../sim/mixturesLab';
import { askConfirmIn, sessionDefaults, type SessionState } from '../../engine/session';

export type { Feedback } from '../../engine/session';

export type ReadingTask =
  | { kind: 'thermo'; which: ThermoId; purpose: 'heating' | 'thetaR' | 'table' }
  | { kind: 'mass'; which: 'm1' | 'm2' | 'm3' };

export interface StageSnapshot {
  lab: LabSnapshot;
  run: Record<string, unknown>;
  game: Pick<
    GameState,
    'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'mixFinished' | 'graph' | 'calc' | 'viva'
  >;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: AttemptRecord['readings'];
  procedure: AttemptRecord['procedure'];
  mistakes: AttemptRecord['mistakes'];
  graph: AttemptRecord['graph'];
  calc: AttemptRecord['calc'];
  viva: AttemptRecord['viva'];
  /** the finished attempt, once built (results stage) */
  record: AttemptRecord | null;
  /** saved to IndexedDB? null = not tried yet */
  saved: boolean | null;
  /** items the student tried to place out of order (tag once) */
  setupTried: string[];
  mixFinished: boolean;
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyReadings(): AttemptRecord['readings'] {
  return { m1: null, m2: null, m3: null, thetaS: null, thetaR: null, heating: [], table: [] };
}

export function emptyGraph(): AttemptRecord['graph'] {
  return {
    coolingPoints: [],
    theta1T: null,
    theta1: null,
    theta2: null,
    thetaM: null,
    thetaMFirstOk: null,
  };
}

export function emptyCalc(): AttemptRecord['calc'] {
  return {
    errorFormula: CONFIG.errorFormula,
    entered: {},
    firstWrong: -2,
    firstCorrect: 0,
    checks: 0,
    S: null,
    dS: null,
  };
}

export function emptyViva(): AttemptRecord['viva'] {
  return { ids: [], answers: [], correct: 0 };
}

export const useGame = create<GameState>()((set) => ({
  ...sessionDefaults<StageId, StageSnapshot>('setup'),
  readings: emptyReadings(),
  procedure: { transferDuration: null, stopwatchOffset: null, gapBelowRimCm: null },
  mistakes: [],
  graph: emptyGraph(),
  calc: emptyCalc(),
  viva: emptyViva(),
  record: null,
  saved: null,
  setupTried: [],
  mixFinished: false,
  reading: null,
  set: (p) => set(p),
}));

/** Record a mistake once per tag (the first occurrence keeps its stage and detail). */
export function addMistake(tag: MistakeTag, detail?: number): void {
  const g = useGame.getState();
  if (g.mistakes.some((m) => m.tag === tag)) return;
  const m: AttemptRecord['mistakes'][number] = { tag, stage: g.stage };
  if (detail !== undefined) m.detail = Math.round(detail * 100) / 100;
  useGame.setState({ mistakes: [...g.mistakes, m] });
}

export function hasMistake(tag: MistakeTag): boolean {
  return useGame.getState().mistakes.some((m) => m.tag === tag);
}

/** Ask a yes/no question in the panel (practice-mode safety nets). */
export function askConfirm(key: string, scope?: 'common'): Promise<boolean> {
  return askConfirmIn(useGame, key, scope);
}

export function setMass(which: 'm1' | 'm2' | 'm3', r: MassReading): void {
  const g = useGame.getState();
  useGame.setState({ readings: { ...g.readings, [which]: r } });
}

export function pushTimed(list: 'heating' | 'table', r: TimedReading): void {
  const g = useGame.getState();
  useGame.setState({ readings: { ...g.readings, [list]: [...g.readings[list], r] } });
}
