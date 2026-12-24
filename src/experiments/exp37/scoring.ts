/** Sheet 37 category scores. Weights and penalties live in content.ts CONFIG. */
import type { Exp37Attempt } from '../../storage/attempt';
import { ladderScore } from '../../engine/ladder';
import { clamp01, type CategoryScores } from '../../sim/scoring';
import type { MistakeTag } from '../../sim/mistakes';
import { CALC_STEPS, CONFIG, TABLE_STEPS } from './content';
import { lineScore } from './analysis';
import { readingGood } from './readings';

type Mistakes = Exp37Attempt['mistakes'];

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

/** Each balance counts once: l read right, with the jockey at the balance point. */
export function readingsScore(r: Exp37Attempt['readings']): number {
  const done = r.trials.filter((t) => t.l);
  if (done.length === 0) return 0;
  return done.filter((t) => readingGood(t)).length / done.length;
}

/** The first check counts: the table's column and the calculation's steps. */
export function calcScore(
  table: Exp37Attempt['table'],
  calc: Exp37Attempt['calc'],
  freePass = false,
): number {
  const hinted = ladderScore([table.help, calc.help], freePass);
  if (hinted !== null && calc.checks > 0) return hinted;
  if (calc.checks === 0) return 0;
  const tableRight = table.firstOk ? TABLE_STEPS.length : 0;
  return clamp01((tableRight + calc.firstCorrect) / (TABLE_STEPS.length + CALC_STEPS.length));
}

export function vivaScore(viva: Exp37Attempt['viva'], config = CONFIG): number {
  return clamp01(viva.correct / config.vivaCount);
}

export function scoresOf(
  g: {
    mistakes: Mistakes;
    hintsUsed: number;
    readings: Exp37Attempt['readings'];
    table: Exp37Attempt['table'];
    graph: Exp37Attempt['graph'];
    calc: Exp37Attempt['calc'];
    viva: Exp37Attempt['viva'];
  },
  freePass = false,
): Partial<CategoryScores> {
  return {
    procedure: procedureScore(g.mistakes, g.hintsUsed),
    readings: readingsScore(g.readings),
    graph: lineScore(g.graph.gradientError),
    calculation: calcScore(g.table, g.calc, freePass),
    viva: vivaScore(g.viva),
  };
}
