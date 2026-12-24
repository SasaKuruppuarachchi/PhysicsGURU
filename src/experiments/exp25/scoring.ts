/** Sheet 25 category scores. Weights and penalties live in content.ts CONFIG. */
import type { Exp25Attempt } from '../../storage/attempt';
import { ladderScore } from '../../engine/ladder';
import { clamp01, type CategoryScores } from '../../sim/scoring';
import type { MistakeTag } from '../../sim/mistakes';
import { CALC_STEPS, CONFIG } from './content';
import { lineScore } from './analysis';
import { readingGood } from './readings';

type Mistakes = Exp25Attempt['mistakes'];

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

/**
 * Each reading counts once: M and θ read right, with the mercury in C at P; less for reading
 * while the air lagged, the bath still moved or C was off the mark (each tag once), and for a
 * barometer or pointer misread.
 */
export function readingsScore(
  r: Exp25Attempt['readings'],
  mistakes: Mistakes = [],
  config = CONFIG,
): number {
  const done = r.trials.filter((t) => t.m && t.theta);
  if (done.length === 0) return 0;
  const marks = [r.atmosphere, r.pointer];
  const marksOk = marks.every(
    (m, i) =>
      m && Math.abs(m.value - m.truth) <= (i === 0 ? config.baroTol : config.readTol) + 1e-9,
  );
  const good = done.filter((t) => readingGood(t)).length / done.length - (marksOk ? 0 : 0.1);
  const tags = new Set(mistakes.map((m) => m.tag));
  let penalty = 0;
  for (const [tag, p] of Object.entries(config.readingPenalty))
    if (tags.has(tag as MistakeTag)) penalty += p!;
  return clamp01(good - penalty);
}

/** The first check counts: the table column (as three cells) and the calculation steps. */
export function calcScore(
  table: Exp25Attempt['table'],
  calc: Exp25Attempt['calc'],
  freePass = false,
): number {
  const hinted = ladderScore([table.help, calc.help], freePass);
  if (hinted !== null && calc.checks > 0) return hinted;
  if (calc.checks === 0) return 0;
  const tableRight = table.firstOk ? 3 : 0;
  return clamp01((tableRight + calc.firstCorrect) / (3 + CALC_STEPS.length));
}

export function vivaScore(viva: Exp25Attempt['viva'], config = CONFIG): number {
  return clamp01(viva.correct / config.vivaCount);
}

export function scoresOf(
  g: {
    mistakes: Mistakes;
    hintsUsed: number;
    readings: Exp25Attempt['readings'];
    table: Exp25Attempt['table'];
    graph: Exp25Attempt['graph'];
    calc: Exp25Attempt['calc'];
    viva: Exp25Attempt['viva'];
  },
  freePass = false,
): Partial<CategoryScores> {
  return {
    procedure: procedureScore(g.mistakes, g.hintsUsed),
    readings: readingsScore(g.readings, g.mistakes),
    graph: lineScore(g.graph.gradientError),
    calculation: calcScore(g.table, g.calc, freePass),
    viva: vivaScore(g.viva),
  };
}
