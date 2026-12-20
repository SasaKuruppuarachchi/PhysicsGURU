/**
 * Attempt state of sheet 27: the student's readings (with truths for scoring), mistakes, the
 * tangents, the calculation and viva, and the pending reading. The shared session slice (stage,
 * mode, hints, snapshots) is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp27Attempt, Exp27Run, MassReading } from '../../storage/attempt';
import type { CoolSnapshot } from '../../sim/coolLab';
import {
  askChoiceIn,
  askConfirmIn,
  notifyIn,
  sessionDefaults,
  type Notice,
  type SessionState,
} from '../../engine/session';
import { emptyViva } from '../../engine/viva';
import { CONFIG, type RunKind, type StageId } from './content';

export type MassWhich = 'm' | 'm1' | 'm2';

export type ReadingTask =
  { kind: 'mass'; which: MassWhich } | { kind: 'thermo'; purpose: 'room1' | 'room2' | RunKind };

export interface StageSnapshot {
  lab: CoolSnapshot;
  run: Record<string, unknown>;
  game: Pick<
    GameState,
    'readings' | 'procedure' | 'mistakes' | 'setupTried' | 'graph' | 'calc' | 'viva'
  >;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp27Attempt['readings'];
  procedure: Exp27Attempt['procedure'];
  mistakes: Exp27Attempt['mistakes'];
  graph: Exp27Attempt['graph'];
  calc: Exp27Attempt['calc'];
  viva: Exp27Attempt['viva'];
  record: Exp27Attempt | null;
  saved: boolean | null;
  setupTried: string[];
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyRun(): Exp27Run {
  return { fill: null, fan: null, readings: [], partnerFrom: null, mass: null };
}

export function emptyReadings(): Exp27Attempt['readings'] {
  return { m: null, room1: null, room2: null, water: emptyRun(), liquid: emptyRun() };
}

export function emptyProcedure(): Exp27Attempt['procedure'] {
  return { handReadings: CONFIG.handReadings, halfRange: CONFIG.halfRange };
}

export function emptyGraph(): Exp27Attempt['graph'] {
  return {
    tangents: CONFIG.thetas.map((theta) => ({ theta, w: null, l: null, wTrue: null, lTrue: null })),
    gradientError: null,
  };
}

export function emptyCalc(): Exp27Attempt['calc'] {
  return { entered: {}, firstWrong: -2, firstCorrect: 0, checks: 0, Ss: [], S: null, dS: null };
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
  const m: Exp27Attempt['mistakes'][number] = { tag, stage: g.stage };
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

export function patchRun(kind: RunKind, p: Partial<Exp27Run>): void {
  const r = useGame.getState().readings;
  useGame.setState({ readings: { ...r, [kind]: { ...r[kind], ...p } } });
}

export function setMass(which: MassWhich, m: MassReading): void {
  const r = useGame.getState().readings;
  if (which === 'm') useGame.setState({ readings: { ...r, m } });
  else patchRun(which === 'm1' ? 'water' : 'liquid', { mass: m });
}

export function massOf(which: MassWhich, g = useGame.getState()): MassReading | null {
  const r = g.readings;
  return which === 'm' ? r.m : which === 'm1' ? r.water.mass : r.liquid.mass;
}
