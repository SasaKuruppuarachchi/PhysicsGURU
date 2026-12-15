/**
 * Scripted runs of the whole procedure, with knobs for each mistake. Used by the unit tests
 * (accuracy, mistake directions) and by the `?debug=1` auto-fill.
 */

import { MixturesLab, type LabConfig } from './mixturesLab';
import {
  CALORIMETER_THERMOMETER,
  STEAM_THERMOMETER,
  readThermometer,
  roundTo,
  isParallaxAngle,
} from './instruments';
import {
  computeS,
  correctedFinal,
  fitLine,
  observedMax,
  type Intermediates,
  type Readings,
} from './calc';
import { S_WATER } from './materials';
import { PARAMS } from './params';
import type { MistakeTag } from './mistakes';

export interface ProcedureOptions extends LabConfig {
  screen?: boolean;
  /** water level below the rim once the sample is in, m (ideal 0.0125) */
  fillGap?: number;
  /** transfer this many minutes after the heater water boils, ignoring steadiness */
  transferAfterBoilMin?: number;
  /** pour duration, s (ideal 1.0: quick, but not a splashing dump) */
  transferDuration?: number;
  /** stopwatch started this many seconds after the stopper opened */
  stopwatchDelay?: number;
  /** stir every N simulated seconds after the transfer (ideal 3) */
  stirEvery?: number;
  lidOn?: boolean;
  /** eye angle when reading θR, degrees */
  eyeAngleThetaR?: number;
  /** eye angle for every calorimeter reading in the table, degrees */
  eyeAngleTable?: number;
  /** apply the (θ₁ + θ₂)/2 cooling correction (ideal true) */
  coolingCorrection?: boolean;
  /** keep reading this many minutes after the observed peak (sheet: 4–5) */
  minutesAfterPeak?: number;
  /** cooling-line points start this many seconds after the observed peak */
  fitStartAfterPeak?: number;
}

export interface ProcedureResult {
  lab: MixturesLab;
  readings: Readings;
  theta1: number;
  theta2: number;
  thetaM: number;
  result: Intermediates;
  tags: MistakeTag[];
  /** minute readings of the sample thermometer during heating */
  heatingLog: { t: number; theta: number }[];
}

const g = (kg: number) => roundTo(kg * 1000, 0.01);

export function runProcedure(o: ProcedureOptions): ProcedureResult {
  const lab = new MixturesLab(o);
  const tags: MistakeTag[] = [];
  lab.setScreen(o.screen ?? true);
  lab.setLid(o.lidOn ?? true);

  // Stage 2–3: weigh m1, pour, weigh m2
  const m1 = g(lab.massEmptyCalorimeter);
  lab.pourWater(lab.waterMassForGap(o.fillGap ?? 0.0125));
  const m2 = g(lab.massWithWater);

  // Stage 4: heat; read the sample thermometer every minute
  lab.setBurner(true);
  const heatingLog: { t: number; theta: number }[] = [];
  let boilT: number | null = null;
  for (let minute = 0; minute < 60; minute++) {
    lab.advance(60);
    const theta = readThermometer(STEAM_THERMOMETER, lab.state.sampleThermoTemp);
    heatingLog.push({ t: lab.state.t, theta });
    if (boilT === null && lab.state.heaterWaterTemp >= lab.hidden.steamTemp) boilT = lab.state.t;
    if (o.transferAfterBoilMin !== undefined) {
      if (boilT !== null && lab.state.t - boilT >= o.transferAfterBoilMin * 60) break;
    } else {
      const n = heatingLog.length;
      if (n >= 2 && heatingLog[n - 1]!.theta === heatingLog[n - 2]!.theta && boilT !== null) break;
    }
  }
  const thetaS = heatingLog[heatingLog.length - 1]!.theta;

  // Stage 5: θR, stopwatch, transfer
  const eyeR = o.eyeAngleThetaR ?? 0;
  const thetaR = readThermometer(CALORIMETER_THERMOMETER, lab.state.waterTemp, eyeR);
  if (isParallaxAngle(eyeR)) tags.push('parallax');
  const tOpen = lab.state.t;
  const delay = o.stopwatchDelay ?? 0;
  if (delay > PARAMS.lateStopwatchS) tags.push('late_stopwatch');
  lab.transfer(o.transferDuration ?? 1.0);
  const tStart = tOpen + delay;

  // Stage 6: stir and read every 15 s on the stopwatch
  const stirEvery = o.stirEvery ?? 3;
  const eyeT = o.eyeAngleTable ?? 0;
  if (isParallaxAngle(eyeT) && !tags.includes('parallax')) tags.push('parallax');
  const table: { t: number; theta: number }[] = [];
  let nextStir = lab.state.t;
  const afterPeak = (o.minutesAfterPeak ?? 5) * 60;
  for (let k = 1; k <= 200; k++) {
    const target = tStart + 15 * k;
    while (lab.state.t < target - 1e-9) {
      if (lab.state.t >= nextStir - 1e-9) {
        lab.stir();
        nextStir += stirEvery;
      }
      const until = Math.min(target, nextStir);
      lab.advance(Math.max(lab.dt, until - lab.state.t));
    }
    table.push({
      t: 15 * k,
      theta: readThermometer(CALORIMETER_THERMOMETER, lab.state.waterTemp, eyeT),
    });
    const peak = observedMax(table)!;
    if (15 * k - peak.t >= afterPeak) break;
  }

  // Stage 7: weigh m3 after cooling
  const m3 = g(lab.massWithSample);

  // Stage 8: graph
  const peak = observedMax(table)!;
  const fitStart = peak.t + (o.fitStartAfterPeak ?? 60);
  const coolingPts = table.filter((p) => p.t >= fitStart);
  const fit = fitLine(coolingPts.length >= 2 ? coolingPts : table.filter((p) => p.t >= peak.t));
  const theta1 = peak.theta;
  const theta2 = fit ? fit.intercept : theta1;
  const coolingCorrection = o.coolingCorrection ?? true;
  if (!coolingCorrection) tags.push('no_cooling_correction');
  const thetaM = coolingCorrection ? correctedFinal(theta1, theta2) : theta1;

  // Stage 9: calculate
  const readings: Readings = { m1, m2, m3, thetaR, thetaS, table };
  const result = computeS(readings, thetaM, { Sw: S_WATER, Sc: lab.hidden.calorimeterS });

  for (const t of lab.mistakes()) if (!tags.includes(t)) tags.push(t);
  return { lab, readings, theta1, theta2, thetaM, result, tags, heatingLog };
}
