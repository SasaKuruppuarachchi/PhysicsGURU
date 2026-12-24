/** Sheet 22 category scores. Weights and penalties live in content.ts CONFIG. */
import type { Exp22Attempt } from '../../storage/attempt';
import { ladderScore } from '../../engine/ladder';
import { clamp01, type CategoryScores } from '../../sim/scoring';
import type { MistakeTag } from '../../sim/mistakes';
import { CALC_STEPS, CONFIG, TABLE_STEPS } from './content';
import { lineScore } from './analysis';
import { readingGood } from './readings';
import { trialDone } from './game';

type Mistakes = Exp22Attempt['mistakes'];

/** 1 − sum of per-tag penalties (each tag once) − hint penalty (capped). */
export function procedureScore(mistakes: Mistakes, hintsUsed: number, config = CONFIG): number {
  const seen = new Set<string>();
  let penalty = 0;
  for (const m of mistakes) {
    if (seen.has(m.tag)) continue;
    seen.add(m.tag);
    penalty += config.procedurePenalty[m.tag as MistakeTag] ?? 0;
  }
  penalty += Math.min(config.hintPenaltyMax, Math.max(0, hintsUsed) * config.hintPenalty);
  return clamp01(1 - penalty);
}

/** Each image counts once: no parallax left and every distance read right; the rough f too. */
export function readingsScore(r: Exp22Attempt['readings'], rough: Exp22Attempt['rough']): number {
  const done = r.trials.filter(trialDone);
  const roughOk =
    rough === null ? [] : [Math.abs(rough.value - rough.truth) <= Math.max(1, 0.08 * rough.truth)];
  const all = [...done.map(readingGood), ...roughOk];
  if (all.length === 0) return 0;
  return all.filter(Boolean).length / all.length;
}

/** The first check counts: the table's column and the calculation's steps. */
export function calcScore(
  table: Exp22Attempt['table'],
  calc: Exp22Attempt['calc'],
  freePass = false,
): number {
  const hinted = ladderScore([table.help, calc.help], freePass);
  if (hinted !== null && calc.checks > 0) return hinted;
  if (calc.checks === 0) return 0;
  const tableRight = table.firstOk ? TABLE_STEPS.length : 0;
  return clamp01((tableRight + calc.firstCorrect) / (TABLE_STEPS.length + CALC_STEPS.length));
}

export function vivaScore(viva: Exp22Attempt['viva'], config = CONFIG): number {
  return clamp01(viva.correct / config.vivaCount);
}

export function scoresOf(
  g: {
    mistakes: Mistakes;
    hintsUsed: number;
    rough: Exp22Attempt['rough'];
    readings: Exp22Attempt['readings'];
    table: Exp22Attempt['table'];
    graph: Exp22Attempt['graph'];
    calc: Exp22Attempt['calc'];
    viva: Exp22Attempt['viva'];
  },
  freePass = false,
): Partial<CategoryScores> {
  return {
    procedure: procedureScore(g.mistakes, g.hintsUsed),
    readings: readingsScore(g.readings, g.rough),
    graph: lineScore(g.graph.gradientError),
    calculation: calcScore(g.table, g.calc, freePass),
    viva: vivaScore(g.viva),
  };
}
