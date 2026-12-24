/** Sheet 21 category scores. Weights and penalties live in content.ts CONFIG. */
import type { Exp21Attempt } from '../../storage/attempt';
import { clamp01, type CategoryScores } from '../../sim/scoring';
import { stepMark } from '../../engine/ladder';
import type { MistakeTag } from '../../sim/mistakes';
import { CALC_STEPS, CONFIG, COUNT_STEPS, type Variant } from './content';
import { entryOk } from './readings';

type Mistakes = Exp21Attempt['mistakes'];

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

/** Each of the four vernier readings: read right, and half when the cross-wire was off. */
export function readingsScore(r: Exp21Attempt['readings']): number {
  let sum = 0;
  for (const pos of ['Q', 'P'] as const) {
    const at = r[pos];
    const on = at.offMin !== null && Math.abs(at.offMin) <= CONFIG.crosswireTolMin;
    for (const e of [at.v1, at.v2]) if (entryOk(e)) sum += on ? 1 : 0.5;
  }
  return sum / 4;
}

/**
 * The first check counts: the least count (21(i)) and the calculation's steps. With the hints of
 * practice (D87) each step counts by its wrong tries instead, an unlocked one nothing. `freePass`:
 * as for the XP, where a free pass makes good for the unlocked step.
 */
export function calcScore(
  count: Exp21Attempt['count'],
  calc: Exp21Attempt['calc'],
  v: Variant,
  freePass = false,
): number {
  if (calc.checks === 0) return 0;
  const n = CALC_STEPS[v].length + (v === 'i' ? COUNT_STEPS.length : 0);
  if (v === 'i' && calc.help) {
    let sum = 0;
    for (const s of CALC_STEPS.i) sum += stepMark(calc.help[s], freePass);
    for (const s of COUNT_STEPS) sum += stepMark(count.help?.[s], freePass);
    return clamp01(sum / n);
  }
  return clamp01((calc.firstCorrect + (v === 'i' ? count.firstCorrect : 0)) / n);
}

export function vivaScore(viva: Exp21Attempt['viva'], config = CONFIG): number {
  return clamp01(viva.correct / config.vivaCount);
}

export function scoresOf(
  g: {
    mistakes: Mistakes;
    hintsUsed: number;
    readings: Exp21Attempt['readings'];
    count: Exp21Attempt['count'];
    calc: Exp21Attempt['calc'];
    viva: Exp21Attempt['viva'];
  },
  v: Variant,
  freePass = false,
): Partial<CategoryScores> {
  return {
    procedure: procedureScore(g.mistakes, g.hintsUsed),
    readings: readingsScore(g.readings),
    calculation: calcScore(g.count, g.calc, v, freePass),
    viva: vivaScore(g.viva),
  };
}
