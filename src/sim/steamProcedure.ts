/**
 * Scripted runs of the steam experiment (sheet 29), with a knob for each mistake. Used by the unit
 * tests (accuracy, mistake directions) and by the `?debug=1` auto-fill.
 */
import { SteamLab, type SteamLabConfig } from './steamLab';
import { STEAM_PARAMS } from './steamParams';
import { CALORIMETER_THERMOMETER, readThermometer, roundTo } from './instruments';
import { computeSteamL, type SteamReadings, type SteamSteps } from './steamCalc';
import { meanDeviation } from './trials';
import { S_COPPER_CALORIMETER, S_WATER } from './materials';
import type { GenFlame } from './steamGenerator';
import type { MistakeTag } from './mistakes';

export interface SteamProcedureOptions extends SteamLabConfig {
  trials?: number;
  /** water this far below the rim, m (sheet: 1 cm – 1.5 cm) */
  fillGap?: number;
  /** θ₁ this far below the room, °C (sheet 5) */
  startBelow?: number;
  /** stop the steam near this far above the room, °C (default: as far above as θ₁ was below,
   * the sheet's "5 °C below, 5 °C above") */
  endAbove?: number;
  flame?: GenFlame;
  /** stir this long in the jacket before reading θ₁ (the thermometer lags), s (ideal 10) */
  settleS?: number;
  /** wait for steady steam before the jet goes to the water (ideal true) */
  waitSteady?: boolean;
  /** jet tip this high above the water, m (ideal: just above it) */
  jetHeight?: number;
  /** wipe the tip every N simulated seconds; null = never */
  wipeEvery?: number | null;
  /** stir every N simulated seconds; null = never */
  stirEvery?: number | null;
  supports?: boolean;
  screen?: boolean;
  /** when θ₂ is read: at the highest point (ideal), as the steam stops, or minutes later */
  theta2At?: 'max' | 'early' | 'late';
}

export interface SteamTrialResult {
  readings: SteamReadings;
  room: number;
  steps: SteamSteps;
  tags: MistakeTag[];
  /** steam condensed in the water (true), g */
  steam: number;
}

export interface SteamProcedureResult {
  lab: SteamLab;
  trials: SteamTrialResult[];
  meanL: number;
  dL: number;
  tags: MistakeTag[];
}

export const STEAM_CONSTANTS = { Sw: S_WATER, Sc: S_COPPER_CALORIMETER, steam: 100 };

const read = (t: number) => readThermometer(CALORIMETER_THERMOMETER, t);
const grams = (kg: number) => roundTo(kg * 1000, 0.01);

/** Run `seconds` in 0.5 s steps, stirring every `stir` s and wiping every `wipe` s. */
export function runSteam(
  lab: SteamLab,
  seconds: number,
  stir: number | null,
  wipe: number | null = null,
): void {
  const n = Math.max(1, Math.round(seconds / 0.5));
  for (let i = 0; i < n; i++) {
    if (stir !== null && lab.state.t - lab.state.lastStirT >= stir) lab.stir();
    if (wipe !== null && lab.state.t - lab.state.lastWipeT >= wipe) lab.wipe();
    lab.advance(0.5);
  }
}

/** Stir in the ice container until the thermometer shows `temp`, then into the jacket. */
export function coolTo(lab: SteamLab, temp: number, stir: number | null = 2): void {
  lab.setPlace('ice');
  for (let i = 0; i < 20000 && lab.state.thermo > temp; i++) runSteam(lab, 0.5, stir);
  lab.setPlace('jacket');
}

/** Wait (stirring) until the steam is steady. */
export function waitSteady(lab: SteamLab, stir: number | null = 2): void {
  for (let i = 0; i < 20000 && !lab.steady; i++) runSteam(lab, 0.5, stir);
}

/** Stir until the thermometer has passed its highest point. */
export function stirToMax(lab: SteamLab, stir: number | null = 2): void {
  for (let i = 0; i < 2000; i++) {
    runSteam(lab, 0.5, stir);
    const max = lab.state.log.maxThermo ?? lab.state.thermo;
    if (lab.state.thermo < max - 0.005 && lab.state.t - (lab.state.log.maxThermoT ?? 0) > 3) break;
  }
}

export function runSteamTrial(
  lab: SteamLab,
  o: SteamProcedureOptions,
  m1: number,
): SteamTrialResult {
  const stir = o.stirEvery === undefined ? 2 : o.stirEvery;
  const wipe = o.wipeEvery === undefined ? 8 : o.wipeEvery;
  const room = lab.hidden.roomTemp;
  lab.setSupports(o.supports ?? true);
  lab.setScreen(o.screen ?? true);
  lab.pourWater(lab.waterMassForGap(o.fillGap ?? 0.0125));
  const m2 = grams(lab.massTotal);
  const roomReading = read(room);

  coolTo(lab, room - (o.startBelow ?? 5), stir);
  // stir a little in the jacket so the thermometer settles before θ₁ is read
  runSteam(lab, o.settleS ?? 10, stir);
  if (o.waitSteady ?? true) waitSteady(lab, stir);
  else for (let i = 0; i < 20000 && lab.state.gen.rate <= 0; i++) runSteam(lab, 0.5, stir);
  const theta1 = read(lab.state.thermo);

  lab.wipe();
  lab.setJet(o.jetHeight ?? 0.003);
  const target = room + (o.endAbove ?? roomReading - theta1);
  // stop a little early: the top layer and the thermometer's lag still carry it up
  for (let i = 0; i < 20000 && lab.state.thermo < target - 0.3; i++) runSteam(lab, 0.5, stir, wipe);
  lab.setJet(STEAM_PARAMS.jetStart);

  const at = o.theta2At ?? 'max';
  let theta2: number;
  if (at === 'early') theta2 = read(lab.state.thermo);
  else {
    stirToMax(lab, stir);
    if (at === 'late') runSteam(lab, 180, stir);
    theta2 = read(at === 'late' ? lab.state.thermo : (lab.state.log.maxThermo ?? lab.state.thermo));
  }
  lab.setPlace('bench');
  const wet = lab.wallWet;
  const m3 = grams(lab.massTotal);
  const readings: SteamReadings = { m1, m2, m3, theta1, theta2 };
  const tags = lab.mistakes();
  if (wet) tags.push('dew_on_wall');
  if (at === 'early') tags.push('theta2_early');
  if (at === 'late') tags.push('theta2_late');
  return {
    readings,
    room: roomReading,
    steps: computeSteamL(readings, STEAM_CONSTANTS),
    tags,
    steam: lab.state.log.steamIn,
  };
}

export function runSteamProcedure(o: SteamProcedureOptions): SteamProcedureResult {
  const lab = new SteamLab(o);
  lab.setFlame(o.flame ?? 'gentle');
  const m1 = grams(lab.massEmptyCalorimeter);
  const trials: SteamTrialResult[] = [];
  const n = o.trials ?? 1;
  for (let k = 0; k < n; k++) {
    if (k > 0) lab.newTrial();
    trials.push(runSteamTrial(lab, o, m1));
  }
  const md = meanDeviation(trials.map((t) => t.steps.L))!;
  const tags = [...new Set(trials.flatMap((t) => t.tags))];
  return { lab, trials, meanL: md.mean, dL: md.meanDeviation, tags };
}
