/**
 * Exp26 category scores for the procedure (stages 1–7) and readings. Graph, calculation and viva
 * scores come from their own stages. All weights and penalties live in content.ts CONFIG.
 */
import type { Exp26Attempt } from '../../storage/attempt';
import { ladderScore } from '../../engine/ladder';
import { clamp01 } from '../../sim/scoring';
import { CALC_STEPS, CONFIG } from './content';
import { massReadingOk, thermoReadingOk } from './truth';

type Mistakes = Exp26Attempt['mistakes'];
type Readings = Exp26Attempt['readings'];

/** 1 − sum of per-tag penalties (each tag counted once) − hint penalty (capped). */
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

export interface ReadingTally {
  ok: number;
  total: number;
}

/**
 * Every reading the student took counts once: masses must be balanced and within 0.01 g, scale
 * readings within one division of an eye-level reading. A missing mass or θR counts as wrong.
 */
export function readingTally(r: Readings): ReadingTally {
  let ok = 0;
  let total = 0;
  for (const m of [r.m1, r.m2, r.m3]) {
    total++;
    if (m && m.balanced && massReadingOk(m.value, m.truth)) ok++;
  }
  total++;
  if (r.thetaR && thermoReadingOk(r.thetaR.value, r.thetaR.truth, 'calorimeter')) ok++;
  for (const h of r.heating) {
    total++;
    if (thermoReadingOk(h.value, h.truth, 'steam')) ok++;
  }
  for (const p of r.table) {
    total++;
    if (thermoReadingOk(p.value, p.truth, 'calorimeter')) ok++;
  }
  return { ok, total };
}

export function readingsScore(r: Readings): number {
  const { ok, total } = readingTally(r);
  return total > 0 ? ok / total : 0;
}

/** 1 − graph penalties (tags) − a wrong first θm entry (unless that was θ₁, already tagged). */
export function graphScore(
  mistakes: Mistakes,
  graph: Exp26Attempt['graph'],
  config = CONFIG,
): number {
  const tags = new Set(mistakes.map((m) => m.tag));
  let penalty = 0;
  for (const t of tags) penalty += config.graphPenalty[t] ?? 0;
  if (graph.thetaMFirstOk === false && !tags.has('no_cooling_correction'))
    penalty += config.thetaMWrongPenalty;
  return clamp01(1 - penalty);
}

/** Share of calculation steps right at the first check. */
export function calcScore(calc: Exp26Attempt['calc'], freePass = false): number {
  const hinted = ladderScore([calc.help], freePass);
  if (hinted !== null && calc.checks > 0) return hinted;
  return calc.checks > 0 ? clamp01(calc.firstCorrect / CALC_STEPS.length) : 0;
}

export function vivaScore(viva: Exp26Attempt['viva'], config = CONFIG): number {
  return clamp01(viva.correct / config.vivaCount);
}
