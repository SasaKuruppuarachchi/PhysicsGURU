/**
 * Attempt state of sheets 21(i)/(ii): the readings at Q and P on both verniers, how each
 * adjustment was left, the least count worked out, the calculation, viva, mistakes and the
 * vernier being read. The shared session slice is spread in.
 */
import { create } from 'zustand';
import type { MistakeTag } from '../../sim/mistakes';
import type { Exp21Attempt, Exp21Position, VernierEntry } from '../../storage/attempt';
import type { SpectroSnapshot } from '../../sim/spectrometer';
import {
  askChoiceIn,
  askConfirmIn,
  notifyIn,
  sessionDefaults,
  type Notice,
  type SessionState,
} from '../../engine/session';
import { emptyViva } from '../../engine/viva';
import type { Position, StageId, VernierId } from './content';

/** A vernier being read on the number pad: first the main scale, then the division. */
export type ReadingTask = { pos: Position; v: VernierId; step: 'main' | 'div'; main?: number };

export interface StageSnapshot {
  spectro: SpectroSnapshot;
  run: Record<string, unknown>;
  game: Pick<
    GameState,
    'readings' | 'procedure' | 'mistakes' | 'count' | 'calc' | 'viva' | 'trace'
  >;
}

export interface GameState extends SessionState<StageId, StageSnapshot> {
  readings: Exp21Attempt['readings'];
  procedure: Exp21Attempt['procedure'];
  mistakes: Exp21Attempt['mistakes'];
  count: Exp21Attempt['count'];
  calc: Exp21Attempt['calc'];
  viva: Exp21Attempt['viva'];
  /** 21(ii): the angle of incidence and the deviation at each step while finding the minimum,
   * degrees */
  trace: { i: number; dev: number }[];
  record: Exp21Attempt | null;
  saved: boolean | null;
  reading: ReadingTask | null;
  set: (p: Partial<GameState>) => void;
}

export function emptyPosition(): Exp21Position {
  return { v1: null, v2: null, offMin: null };
}

export function emptyReadings(): Exp21Attempt['readings'] {
  return { Q: emptyPosition(), P: emptyPosition() };
}

export function emptyProcedure(): Exp21Attempt['procedure'] {
  return {
    eyepiece: null,
    telescope: null,
    collimator: null,
    slit: null,
    levelled: null,
    pastMinMin: null,
    givenA: null,
  };
}

export function emptyCount(): Exp21Attempt['count'] {
  return { entered: {}, checks: 0, firstCorrect: 0 };
}

export function emptyCalc(): Exp21Attempt['calc'] {
  return { entered: {}, firstWrong: -2, firstCorrect: 0, checks: 0, result: null };
}

export const useGame = create<GameState>()((set) => ({
  ...sessionDefaults<StageId, StageSnapshot>('setup'),
  readings: emptyReadings(),
  procedure: emptyProcedure(),
  mistakes: [],
  count: emptyCount(),
  calc: emptyCalc(),
  viva: emptyViva(),
  trace: [],
  record: null,
  saved: null,
  reading: null,
  set: (p) => set(p),
}));

/** Record a mistake once per tag (the first occurrence keeps its stage and detail). */
export function addMistake(tag: MistakeTag, detail?: number): void {
  const g = useGame.getState();
  if (g.mistakes.some((m) => m.tag === tag)) return;
  const m: Exp21Attempt['mistakes'][number] = { tag, stage: g.stage };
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

export function patchProcedure(p: Partial<Exp21Attempt['procedure']>): void {
  useGame.setState({ procedure: { ...useGame.getState().procedure, ...p } });
}

export function setEntry(
  pos: Position,
  v: VernierId,
  e: VernierEntry | null,
  offMin?: number | null,
) {
  const g = useGame.getState();
  const at = { ...g.readings[pos], [v === 1 ? 'v1' : 'v2']: e };
  if (offMin !== undefined) at.offMin = offMin;
  useGame.setState({ readings: { ...g.readings, [pos]: at } });
}

/** Both verniers read at a position. */
export function positionDone(pos: Position, g = useGame.getState()): boolean {
  return !!g.readings[pos].v1 && !!g.readings[pos].v2;
}
