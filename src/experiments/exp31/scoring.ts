/** Sheet 31 category scores. Weights and penalties live in content.ts CONFIG. */
import type { Exp31Attempt, Exp31Trial } from '../../storage/attempt';
import { ladderScore } from '../../engine/ladder';
import { clamp01, type CategoryScores } from '../../sim/scoring';
import { CONFIG, calcSteps } from './content';
import { lengthReadingOk, massReadingOk, thermoReadingOk, timeReadingOk } from './truth';

type Mistakes = Exp31Attempt['mistakes'];
type Readings = Exp31Attempt['readings'];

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
 * Every reading counts once: masses balanced and within 0.01 g, temperatures within one division,
 * lengths within the instrument's least count, the stopwatch within 0.25 s. Missing counts as
 * wrong.
 */
export function readingTally(r: Readings): { ok: number; total: number } {
  let ok = 0;
  let total = 0;
  const mass = (m: Readings['m1']) => {
    total++;
    if (m && m.balanced && massReadingOk(m.value, m.truth)) ok++;
  };
  const temp = (x: Exp31Trial['theta1']) => {
    total++;
    if (x && thermoReadingOk(x.value, x.truth)) ok++;
  };
  for (const D of r.D) {
    total++;
    if (D && lengthReadingOk(D.value, D.truth, 'vernier')) ok++;
  }
  total++;
  if (r.d && lengthReadingOk(r.d.value, r.d.truth, r.d.by)) ok++;
  mass(r.m1);
  for (const t of r.trials) {
    temp(t.theta1);
    temp(t.theta2);
    temp(t.theta3);
    temp(t.theta4);
    total++;
    if (t.t && timeReadingOk(t.t.value, t.t.truth)) ok++;
    mass(t.m2);
  }
  return { ok, total };
}

export function readingsScore(r: Readings): number {
  const { ok, total } = readingTally(r);
  return total > 0 ? ok / total : 0;
}

/** `trials`: the trials the calculation covers (fewer than configured if the student stopped). */
export function calcScore(
  calc: Exp31Attempt['calc'],
  trials = CONFIG.trials,
  freePass = false,
): number {
  const hinted = ladderScore([calc.help], freePass);
  if (hinted !== null && calc.checks > 0) return hinted;
  return calc.checks > 0 ? clamp01(calc.firstCorrect / calcSteps(trials).length) : 0;
}

export function vivaScore(viva: Exp31Attempt['viva'], config = CONFIG): number {
  return clamp01(viva.correct / config.vivaCount);
}

export function scoresOf(
  g: {
    mistakes: Mistakes;
    hintsUsed: number;
    readings: Readings;
    calc: Exp31Attempt['calc'];
    viva: Exp31Attempt['viva'];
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
