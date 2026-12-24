/** Sheet 33 category scores. Weights and penalties live in content.ts CONFIG. */
import type { Exp33Attempt } from '../../storage/attempt';
import { ladderScore } from '../../engine/ladder';
import { clamp01, type CategoryScores } from '../../sim/scoring';
import type { MistakeTag } from '../../sim/mistakes';
import { CALC_STEPS, CONFIG } from './content';
import { lineScore } from './analysis';
import { readingGood } from './readings';

type Mistakes = Exp33Attempt['mistakes'];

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

/** Each balance counts once: read right off the scale, with the jockey at the balance point. */
export function readingsScore(r: Exp33Attempt['readings']): number {
  const done = r.trials.filter((t) => t.l);
  if (done.length === 0) return 0;
  return done.filter((t) => readingGood(t.l!)).length / done.length;
}

/** The first check counts: the two table cells and the calculation steps. */
export function calcScore(
  table: Exp33Attempt['table'],
  calc: Exp33Attempt['calc'],
  freePass = false,
): number {
  const hinted = ladderScore([table.help, calc.help], freePass);
  if (hinted !== null && calc.checks > 0) return hinted;
  if (calc.checks === 0) return 0;
  const tableRight = table.firstOk ? 2 : 0;
  return clamp01((tableRight + calc.firstCorrect) / (2 + CALC_STEPS.length));
}

export function vivaScore(viva: Exp33Attempt['viva'], config = CONFIG): number {
  return clamp01(viva.correct / config.vivaCount);
}

export function scoresOf(
  g: {
    mistakes: Mistakes;
    hintsUsed: number;
    readings: Exp33Attempt['readings'];
    table: Exp33Attempt['table'];
    graph: Exp33Attempt['graph'];
    calc: Exp33Attempt['calc'];
    viva: Exp33Attempt['viva'];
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
