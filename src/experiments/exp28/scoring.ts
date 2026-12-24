/** Sheet 28 category scores. Weights and penalties live in content.ts CONFIG. */
import type { Exp28Attempt } from '../../storage/attempt';
import { ladderScore } from '../../engine/ladder';
import { clamp01, type CategoryScores } from '../../sim/scoring';
import { CONFIG, calcSteps } from './content';
import { massReadingOk, thermoReadingOk } from './truth';

type Mistakes = Exp28Attempt['mistakes'];
type Readings = Exp28Attempt['readings'];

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
 * Every reading counts once: masses balanced and within 0.01 g, temperatures within one division
 * of an eye-level reading; θ₂ also within 0.2 °C of the true lowest temperature. Missing counts
 * as wrong.
 */
export function readingTally(r: Readings): { ok: number; total: number } {
  let ok = 0;
  let total = 0;
  const mass = (m: Readings['m1']) => {
    total++;
    if (m && m.balanced && massReadingOk(m.value, m.truth)) ok++;
  };
  const temp = (x: Readings['room'], extra = true) => {
    total++;
    if (x && extra && thermoReadingOk(x.value, x.truth)) ok++;
  };
  mass(r.m1);
  temp(r.room);
  for (const t of r.trials) {
    mass(t.m2);
    temp(t.theta1);
    temp(
      t.theta2,
      t.theta2 !== null &&
        (t.trueTheta2 === null || Math.abs(t.theta2.value - t.trueTheta2) <= 0.2 + 1e-9),
    );
    mass(t.m3);
  }
  return { ok, total };
}

export function readingsScore(r: Readings): number {
  const { ok, total } = readingTally(r);
  return total > 0 ? ok / total : 0;
}

/** `trials`: the trials the calculation covers (fewer than configured if the student stopped). */
export function calcScore(
  calc: Exp28Attempt['calc'],
  trials = CONFIG.trials,
  freePass = false,
): number {
  const hinted = ladderScore([calc.help], freePass);
  if (hinted !== null && calc.checks > 0) return hinted;
  return calc.checks > 0 ? clamp01(calc.firstCorrect / calcSteps(trials).length) : 0;
}

export function vivaScore(viva: Exp28Attempt['viva'], config = CONFIG): number {
  return clamp01(viva.correct / config.vivaCount);
}

export function scoresOf(
  g: {
    mistakes: Mistakes;
    hintsUsed: number;
    readings: Readings;
    calc: Exp28Attempt['calc'];
    viva: Exp28Attempt['viva'];
  },
  freePass = false,
): Partial<CategoryScores> {
  return {
    procedure: procedureScore(g.mistakes, g.hintsUsed),
    readings: readingsScore(g.readings),
    calculation: calcScore(g.calc, g.readings.trials.length, freePass),
    viva: vivaScore(g.viva),
  };
}
