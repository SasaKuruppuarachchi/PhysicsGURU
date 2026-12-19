/**
 * Scripted runs of the ice experiment, with a knob for each mistake. Used by the unit tests
 * (accuracy, mistake directions) and by the `?debug=1` auto-fill.
 */
import { IceLab, type IceLabConfig } from './iceLab';
import { ICE_PARAMS } from './iceParams';
import { CALORIMETER_THERMOMETER, readThermometer, roundTo } from './instruments';
import { computeL, type IceReadings, type IceSteps } from './iceCalc';
import { meanDeviation } from './trials';
import { S_COPPER_CALORIMETER, S_WATER } from './materials';
import type { MistakeTag } from './mistakes';

export interface IceProcedureOptions extends IceLabConfig {
  trials?: number;
  /** water filled to this share of the inner height (sheet: about two thirds) */
  fillShare?: number;
  /** θ₁ this far above room temperature, °C (sheet 5; 0 = start at room temperature, as NIE) */
  startAbove?: number;
  /** stop adding ice near this far below room temperature, °C (sheet 5) */
  endBelow?: number;
  /** blot every piece (ideal true) */
  blot?: boolean;
  /** let go of each piece this high above the water, m (ideal: close to the surface) */
  releaseHeight?: number;
  /** stir every N simulated seconds; null = never (the pieces float) */
  stirEvery?: number | null;
  /** add the next piece only once the one before has melted (ideal true) */
  waitForMelt?: boolean;
  lidOn?: boolean;
  supports?: boolean;
  /** when θ₂ is read: at the lowest point (ideal), while ice is left, or minutes later */
  theta2At?: 'min' | 'early' | 'late';
  /** let any dew dry off before weighing m₃ (ideal true) */
  dryBeforeM3?: boolean;
}

export interface IceTrialResult {
  readings: IceReadings;
  /** room temperature reading, °C */
  room: number;
  steps: IceSteps;
  tags: MistakeTag[];
  pieces: number;
}

export interface IceProcedureResult {
  lab: IceLab;
  trials: IceTrialResult[];
  meanL: number;
  /** mean deviation of the trials' L */
  dL: number;
  tags: MistakeTag[];
}

export const ICE_CONSTANTS = { Sw: S_WATER, Sc: S_COPPER_CALORIMETER };

const read = (t: number) => readThermometer(CALORIMETER_THERMOMETER, t);
const grams = (kg: number) => roundTo(kg * 1000, 0.01);

/** Run the lab forward `seconds`, stirring every `every` s (null: no stirring). */
export function runStirred(lab: IceLab, seconds: number, every: number | null): void {
  const n = Math.max(1, Math.round(seconds / 0.5));
  for (let i = 0; i < n; i++) {
    if (every !== null && lab.state.t - lab.state.lastStirT >= every) lab.stir();
    lab.advance(0.5);
  }
}

/** Expected fall of θ once a piece of mass m has melted, °C. */
export function dropFor(lab: IceLab, m: number): number {
  const theta = lab.state.waterTemp;
  return (m * (ICE_PARAMS.latentHeat + S_WATER * theta)) / (lab.heatCapacity + m * S_WATER);
}

/** Stir (and wait) until the water has cooled to `temp`. */
export function coolToward(lab: IceLab, temp: number, every: number | null = 2): void {
  for (let i = 0; i < 20000 && lab.state.waterTemp > temp; i++) runStirred(lab, 1, every);
}

/**
 * Add pieces one at a time (or without waiting) until the ones in the water will take θ to
 * about `target`: the next piece would take it more than half its fall below.
 */
export function addIceToward(
  lab: IceLab,
  target: number,
  o: { blot: boolean; releaseHeight: number; waitForMelt: boolean; every: number | null },
): void {
  for (let i = 0; i < 4000; i++) {
    const pending = lab.state.pieces.reduce((a, p) => a + dropFor(lab, p.mass), 0);
    const next = dropFor(lab, lab.nextPieceMass);
    if (lab.state.waterTemp - pending - next / 2 <= target) break;
    if (!o.waitForMelt || lab.state.pieces.length === 0) {
      lab.addPiece({ blotted: o.blot, releaseHeight: o.releaseHeight });
      runStirred(lab, o.waitForMelt ? 1 : 3, o.every);
    } else runStirred(lab, 1, o.every);
  }
}

/** Stir until the ice has melted and θ has passed its lowest point. */
export function meltToLowest(lab: IceLab, every: number | null = 2): void {
  for (let i = 0; i < 20000 && lab.state.pieces.length > 0; i++) runStirred(lab, 0.5, every);
  for (let i = 0; i < 2000; i++) {
    const min = lab.state.log.minTemp ?? lab.state.waterTemp;
    if (lab.state.waterTemp > min + 0.005) break;
    runStirred(lab, 0.5, every);
  }
}

export function runIceTrial(lab: IceLab, o: IceProcedureOptions, m1: number): IceTrialResult {
  const every = o.stirEvery === undefined ? 2 : o.stirEvery;
  const room = lab.hidden.roomTemp;
  lab.setLid(o.lidOn ?? true);
  lab.setSupports(o.supports ?? true);
  const startAbove = o.startAbove ?? 5;
  if (startAbove <= 0) lab.state.jugTemp = room + startAbove; // water from the tap
  lab.pourWater(lab.waterMassForShare(o.fillShare ?? 2 / 3));
  const m2 = grams(lab.massTotal);
  const roomReading = read(room);

  coolToward(lab, room + startAbove, every);
  const theta1 = read(lab.state.waterTemp);
  addIceToward(lab, room - (o.endBelow ?? 5), {
    blot: o.blot ?? true,
    releaseHeight: o.releaseHeight ?? 0.005,
    waitForMelt: o.waitForMelt ?? true,
    every,
  });

  // θ₂: the lowest temperature once the ice has melted
  const at = o.theta2At ?? 'min';
  if (at === 'early') {
    for (let i = 0; i < 4000; i++) {
      if (lab.state.pieces.length === 0 || !lab.lastPieceLeft(0.5)) break;
      runStirred(lab, 0.5, every);
    }
  } else {
    meltToLowest(lab, every);
    if (at === 'late') runStirred(lab, 180, every);
  }
  const theta2 = read(lab.state.waterTemp);

  if (o.dryBeforeM3 ?? true)
    for (let i = 0; i < 7200 && lab.wallWet; i++) runStirred(lab, 1, every);
  const wet = lab.wallWet;
  const m3 = grams(lab.massTotal);

  const readings: IceReadings = { m1, m2, m3, theta1, theta2 };
  const tags = lab.mistakes();
  if (wet) tags.push('dew_on_wall');
  const min = lab.state.log.minTemp;
  if (at === 'early') tags.push('theta2_early');
  else if (min !== null && theta2 - read(min) > 0.25) tags.push('theta2_late');
  return {
    readings,
    room: roomReading,
    steps: computeL(readings, ICE_CONSTANTS),
    tags,
    pieces: lab.state.log.piecesAdded,
  };
}

export function runIceProcedure(o: IceProcedureOptions): IceProcedureResult {
  const lab = new IceLab(o);
  const m1 = grams(lab.massEmptyCalorimeter);
  const trials: IceTrialResult[] = [];
  const n = o.trials ?? 1;
  for (let k = 0; k < n; k++) {
    if (k > 0) lab.newTrial();
    trials.push(runIceTrial(lab, o, m1));
  }
  const md = meanDeviation(trials.map((t) => t.steps.L))!;
  const tags = [...new Set(trials.flatMap((t) => t.tags))];
  return { lab, trials, meanL: md.mean, dL: md.meanDeviation, tags };
}
