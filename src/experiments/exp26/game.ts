/**
 * Procedure progress for one attempt: current stage, the student's readings (with truths for
 * scoring), mistakes, hints and the pending reading/confirmation UI.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { AttemptRecord, MassReading, TimedReading } from '../../storage/attempt';
import type { Mode } from '../../app/settings';
import type { StageId } from './content';
import type { ThermoId } from './truth';
import type { LabSnapshot } from '../../sim/mixturesLab';

export type ReadingTask =
  | { kind: 'thermo'; which: ThermoId; purpose: 'heating' | 'thetaR' | 'table' }
  | { kind: 'mass'; which: 'm1' | 'm2' | 'm3' };

export interface Feedback {
  key: string;
  tone: 'ok' | 'warn';
  vars?: Record<string, string | number>;
}

export interface StageSnapshot {
  lab: LabSnapshot;
  run: Record<string, unknown>;
  game: Pick<GameState, 'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'mixFinished'>;
}

export interface GameState {
  stage: StageId;
  mode: Mode;
  startedAt: string;
  readings: AttemptRecord['readings'];
  procedure: AttemptRecord['procedure'];
  mistakes: AttemptRecord['mistakes'];
  hintsUsed: number;
  restarts: number;
  hintOpen: boolean;
  /** items the student tried to place out of order (tag once) */
  setupTried: string[];
  mixFinished: boolean;
  reading: ReadingTask | null;
  feedback: Feedback | null;
  confirm: { key: string; resolve: (yes: boolean) => void } | null;
  snapshot: StageSnapshot | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyReadings(): AttemptRecord['readings'] {
  return { m1: null, m2: null, m3: null, thetaS: null, thetaR: null, heating: [], table: [] };
}

export const useGame = create<GameState>()((set) => ({
  stage: 'setup',
  mode: 'practice',
  startedAt: new Date().toISOString(),
  readings: emptyReadings(),
  procedure: { transferDuration: null, stopwatchOffset: null, gapBelowRimCm: null },
  mistakes: [],
  hintsUsed: 0,
  restarts: 0,
  hintOpen: false,
  setupTried: [],
  mixFinished: false,
  reading: null,
  feedback: null,
  confirm: null,
  snapshot: null,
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
export function askConfirm(key: string): Promise<boolean> {
  return new Promise((resolve) => useGame.setState({ confirm: { key, resolve } }));
}

export function setMass(which: 'm1' | 'm2' | 'm3', r: MassReading): void {
  const g = useGame.getState();
  useGame.setState({ readings: { ...g.readings, [which]: r } });
}

export function pushTimed(list: 'heating' | 'table', r: TimedReading): void {
  const g = useGame.getState();
  useGame.setState({ readings: { ...g.readings, [list]: [...g.readings[list], r] } });
}
