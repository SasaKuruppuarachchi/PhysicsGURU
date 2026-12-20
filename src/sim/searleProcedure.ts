/**
 * Scripted runs of Searle's method (sheet 31), with a knob for each mistake. Used by the unit
 * tests (accuracy, mistake directions) and by the `?debug=1` auto-fill.
 */
import { SearleLab, type SearleLabConfig } from './searleLab';
import { readThermometer, roundTo, STEAM_THERMOMETER } from './instruments';
import { computeSearleK, meanDiameter, type SearleReadings, type SearleSteps } from './searleCalc';
import { meanDeviation } from './trials';
import { S_WATER } from './materials';
import type { GenFlame } from './steamGenerator';
import type { MistakeTag } from './mistakes';

/** the heads of the four occasions, m (sheet note 6: 2 cm – 3 cm) */
export const SEARLE_HEADS = [0.02, 0.025, 0.03, 0.0225] as const;

export interface SearleProcedureOptions extends SearleLabConfig {
  trials?: number;
  heads?: readonly number[];
  flame?: GenFlame;
  mercury?: boolean;
  /** the tank's supply stays on while collecting (false: turned off as the collecting starts,
   * so the level and the flow fall) */
  supply?: boolean;
  /** wait until every thermometer is steady (ideal); otherwise read `earlyAfter` s after the
   * steam leaves the chamber (the first occasion) or after the head was changed */
  waitSteady?: boolean;
  earlyAfter?: number;
  /** collect for this long, s */
  collectS?: number;
  /** d measured with the metre rule (1 mm) instead of the vernier */
  dByRule?: boolean;
}

export interface SearleTrialResult {
  readings: SearleReadings;
  steps: SearleSteps;
  /** k from the true values at the moment of reading */
  trueK: number;
  tags: MistakeTag[];
}

export interface SearleProcedureResult {
  lab: SearleLab;
  /** the four diameters and d as read, mm */
  D: number[];
  d: number;
  trials: SearleTrialResult[];
  meanK: number;
  dK: number;
  tags: MistakeTag[];
}

const readT = (t: number) => readThermometer(STEAM_THERMOMETER, t);
const grams = (kg: number) => roundTo(kg * 1000, 0.01);

/** Vernier callipers: nearest 0.05 mm. */
export function readVernierMm(m: number): number {
  return roundTo(m * 1000, 0.05);
}
/** Metre rule: nearest 1 mm. */
export function readRuleMm(m: number): number {
  return roundTo(m * 1000, 1);
}

/** Run until the four thermometers are steady (or `maxS` s). */
export function waitSearleSteady(lab: SearleLab, maxS = 4 * 3600): boolean {
  // the trend needs a little while to show a change that has just been made
  lab.advance(60);
  for (let s = 0; s < maxS && !lab.steady; s += 5) lab.advance(5);
  // and a minute more, as a student watches that nothing moves
  lab.advance(60);
  return lab.steady;
}

/** Run until steam leaves the chamber (or `maxS` s). */
export function waitVenting(lab: SearleLab, maxS = 4 * 3600): boolean {
  for (let s = 0; s < maxS && !lab.venting; s += 5) lab.advance(5);
  return lab.venting;
}

/** One occasion at `head`: wait, read the four thermometers, collect for `collectS`, weigh. */
export function runSearleTrial(
  lab: SearleLab,
  head: number,
  o: Partial<SearleProcedureOptions> = {},
  first = false,
): SearleTrialResult {
  const waitSteady = o.waitSteady ?? true;
  const collectS = o.collectS ?? 120;
  lab.setHead(head);
  if (waitSteady) waitSearleSteady(lab);
  else {
    if (first) waitVenting(lab);
    lab.advance(o.earlyAfter ?? 60);
  }
  const shown = lab.state.thermo;
  lab.markRead();
  const trueK = lab.trueK();
  const theta = {
    t1: readT(shown.t1),
    t2: readT(shown.t2),
    t3: readT(shown.t3),
    t4: readT(shown.t4),
  };
  const m1 = grams(lab.hidden.beakerMass);
  if (o.supply === false) lab.setSupply(false);
  lab.startCollecting();
  lab.advance(collectS);
  lab.stopCollecting();
  lab.setSupply(true);
  const readings: SearleReadings = {
    m1,
    m2: grams(lab.beakerTotal),
    t: roundTo(lab.elapsed, 0.1),
    theta1: theta.t1,
    theta2: theta.t2,
    theta3: theta.t3,
    theta4: theta.t4,
  };
  return { readings, steps: { water: 0, flow: 0, heatRate: 0, k: 0 }, trueK, tags: lab.mistakes() };
}

export function runSearleProcedure(o: SearleProcedureOptions): SearleProcedureResult {
  const lab = new SearleLab(o);
  const n = o.trials ?? 4;
  const heads = o.heads ?? SEARLE_HEADS;
  lab.setMercury(o.mercury ?? true);
  lab.setFlame(o.flame ?? 'gentle');
  // sheet note 7: the tank and the beaker are set before the steam; the water flows from the start
  lab.setWater(true);
  const D = lab.hidden.diameters.map(readVernierMm);
  const d = o.dByRule ? readRuleMm(lab.hidden.holeSpacing) : readVernierMm(lab.hidden.holeSpacing);
  const Dm = meanDiameter(D);
  const trials: SearleTrialResult[] = [];
  const tags = new Set<MistakeTag>();
  if (o.dByRule) tags.add('d_metre_rule');
  for (let i = 0; i < n; i++) {
    if (i > 0) lab.newTrial();
    const r = runSearleTrial(lab, heads[i % heads.length]!, o, i === 0);
    r.steps = computeSearleK(r.readings, Dm, d, S_WATER);
    r.tags.forEach((t) => tags.add(t));
    trials.push(r);
  }
  const md = meanDeviation(trials.map((t) => t.steps.k))!;
  return { lab, D, d, trials, meanK: md.mean, dK: md.meanDeviation, tags: [...tags] };
}
