/** Sheet 27 category scores. Weights and penalties live in content.ts CONFIG. */
import type { Exp27Attempt } from '../../storage/attempt';
import { ladderScore } from '../../engine/ladder';
import { clamp01, type CategoryScores } from '../../sim/scoring';
import { CALC_STEPS, CONFIG } from './content';
import { graphScore } from './analysis';
import { massReadingOk, thermoReadingOk } from './truth';

type Mistakes = Exp27Attempt['mistakes'];
type Readings = Exp27Attempt['readings'];

/** 1 − sum of per-tag penalties (each tag once) − hint penalty (capped). */
export function procedureScore(mistakes: Mistakes, hintsUsed: number, config = CONFIG): number {
  const seen = new Set<string>();
  let penalty = 0;
  for (const m of mistakes) {
    if (seen.has(m.tag)) continue;
    seen.add(m.tag);
    penalty += config.procedurePenalty[m.tag] ?? 0;
  }
  penalty += Math.min(config.hintPenaltyMax, Math.max(0, hintsUsed) * config.hintPenalty);
  return clamp01(1 - penalty);
}

/**
 * Every reading the student took counts once: the three masses balanced and within 0.01 g, θ′,
 * θ″ and their own half-minute readings within one division. The partner's readings do not
 * count. Missing counts as wrong.
 */
export function readingTally(r: Readings): { ok: number; total: number } {
  let ok = 0;
  let total = 0;
  for (const m of [r.m, r.water.mass, r.liquid.mass]) {
    total++;
    if (m && m.balanced && massReadingOk(m.value, m.truth)) ok++;
  }
  const temps = [r.room1, r.room2];
  for (const run of [r.water, r.liquid])
    temps.push(...run.readings.slice(0, run.partnerFrom ?? run.readings.length));
  for (const x of temps) {
    total++;
    if (x && thermoReadingOk(x.value, x.truth)) ok++;
  }
  return { ok, total };
}

export function readingsScore(r: Readings): number {
  const { ok, total } = readingTally(r);
  return total ? ok / total : 0;
}

export function calcScore(calc: Exp27Attempt['calc'], freePass = false): number {
  const hinted = ladderScore([calc.help], freePass);
  if (hinted !== null && calc.checks > 0) return hinted;
  return calc.checks === 0 ? 0 : clamp01(calc.firstCorrect / CALC_STEPS.length);
}

export function scoresOf(
  g: {
    mistakes: Mistakes;
    hintsUsed: number;
    readings: Readings;
    graph: Exp27Attempt['graph'];
    calc: Exp27Attempt['calc'];
    viva: Exp27Attempt['viva'];
  },
  freePass = false,
): Partial<CategoryScores> {
  return {
    procedure: procedureScore(g.mistakes, g.hintsUsed),
    readings: readingsScore(g.readings),
    graph: graphScore(g.graph.gradientError),
    calculation: calcScore(g.calc, freePass),
    viva: clamp01(g.viva.correct / CONFIG.vivaCount),
  };
}
