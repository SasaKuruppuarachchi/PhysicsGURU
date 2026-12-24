/** Sheet 32 category scores. Weights and penalties live in content.ts CONFIG. */
import type { Exp32Attempt } from '../../storage/attempt';
import { ladderScore } from '../../engine/ladder';
import { clamp01, type CategoryScores } from '../../sim/scoring';
import type { MistakeTag } from '../../sim/mistakes';
import { CALC_STEPS, CONFIG } from './content';
import { lineScore } from './analysis';
import { readingGood } from './readings';

type Mistakes = Exp32Attempt['mistakes'];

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

/** Each point counts once: both meters read to half a division; uneven steps cost a little. */
export function readingsScore(r: Exp32Attempt['readings'], mistakes: Mistakes): number {
  const done = r.trials.filter((t) => t.V && t.I);
  if (done.length === 0) return 0;
  const good = done.filter(readingGood).length / done.length;
  return clamp01(good - (mistakes.some((m) => m.tag === 'uneven_steps') ? 0.1 : 0));
}

/** The first check counts. */
export function calcScore(calc: Exp32Attempt['calc'], freePass = false): number {
  const hinted = ladderScore([calc.help], freePass);
  if (hinted !== null && calc.checks > 0) return hinted;
  if (calc.checks === 0) return 0;
  return clamp01(calc.firstCorrect / CALC_STEPS.length);
}

export function vivaScore(viva: Exp32Attempt['viva'], config = CONFIG): number {
  return clamp01(viva.correct / config.vivaCount);
}

export function scoresOf(
  g: {
    mistakes: Mistakes;
    hintsUsed: number;
    readings: Exp32Attempt['readings'];
    graph: Exp32Attempt['graph'];
    calc: Exp32Attempt['calc'];
    viva: Exp32Attempt['viva'];
  },
  freePass = false,
): Partial<CategoryScores> {
  return {
    procedure: procedureScore(g.mistakes, g.hintsUsed),
    readings: readingsScore(g.readings, g.mistakes),
    graph: lineScore(g.graph.gradientError),
    calculation: calcScore(g.calc, freePass),
    viva: vivaScore(g.viva),
  };
}
