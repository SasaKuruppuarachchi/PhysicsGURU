/** Sheet 30 category scores. Weights and penalties live in content.ts CONFIG. */
import type { Exp30Attempt } from '../../storage/attempt';
import { ladderScore } from '../../engine/ladder';
import { clamp01, type CategoryScores } from '../../sim/scoring';
import type { MistakeTag } from '../../sim/mistakes';
import { CALC_STEPS, CONFIG } from './content';
import { thermoReadingOk } from './truth';

type Mistakes = Exp30Attempt['mistakes'];
type Readings = Exp30Attempt['readings'];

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
 * Every reading counts once: within one division of an eye-level reading; T₂ and T₁ also
 * within CONFIG.catchTol of the water temperature when the film truly appeared / cleared.
 */
export function readingTally(r: Readings): { ok: number; total: number } {
  let ok = 0;
  let total = 0;
  const temp = (x: Readings['theta1'], extra = true) => {
    total++;
    if (x && extra && thermoReadingOk(x.value, x.truth)) ok++;
  };
  const near = (x: number, truth: number | null) =>
    truth === null || Math.abs(x - truth) <= CONFIG.catchTol + 1e-9;
  temp(r.theta1);
  for (const t of r.trials) {
    temp(t.T2, t.T2 !== null && near(t.T2.value, t.trueAppear));
    temp(t.T1, t.T1 !== null && near(t.T1.value, t.trueClear));
  }
  temp(r.theta2);
  return { ok, total };
}

export function readingsScore(r: Readings): number {
  const { ok, total } = readingTally(r);
  return total > 0 ? ok / total : 0;
}

export function calcScore(calc: Exp30Attempt['calc'], freePass = false): number {
  const hinted = ladderScore([calc.help], freePass);
  if (hinted !== null && calc.checks > 0) return hinted;
  return calc.checks > 0 ? clamp01(calc.firstCorrect / CALC_STEPS.length) : 0;
}

export function vivaScore(viva: Exp30Attempt['viva'], config = CONFIG): number {
  return clamp01(viva.correct / config.vivaCount);
}

export function scoresOf(
  g: {
    mistakes: Mistakes;
    hintsUsed: number;
    readings: Readings;
    calc: Exp30Attempt['calc'];
    viva: Exp30Attempt['viva'];
  },
  freePass = false,
): Partial<CategoryScores> {
  return {
    procedure: procedureScore(g.mistakes, g.hintsUsed),
    readings: readingsScore(g.readings),
    calculation: calcScore(g.calc, freePass),
    viva: vivaScore(g.viva),
  };
}
