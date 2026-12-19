/**
 * Scripted procedures on the dew point model, for the accuracy tests and the stages' auto-fill:
 * the ideal one follows the sheet (fan off, stir all the time, one small piece at a time, stop
 * the ice when the film appears, stir until it clears). Options switch mistakes on.
 * Pure TypeScript.
 */
import { DewLab } from './dewLab';
import { readThermometer, type ThermometerSpec } from './instruments';

/** The sheet's thermometer: 0–50 °C, 0.5 °C divisions [sheet]. */
export const DEW_THERMOMETER: ThermometerSpec = {
  id: 'calorimeter',
  min: 0,
  max: 50,
  division: 0.5,
  mmPerDegree: 4,
  scaleGapMm: 1.5,
};

/** Stirring after a piece has melted before the next goes in, s [estimated: "a while"] */
export const DEW_SETTLE_S = 10;

export interface DewRunOptions {
  /** stir every this many seconds; null = never [ideal 1] */
  stirEvery?: number | null;
  fan?: boolean;
  /** pieces added at once [ideal 1] */
  piecesAtOnce?: number;
  /** the sheet: add the next piece only once the last has melted completely and the water has
   * been stirred a while (`settle` s) [ideal true]; false = as soon as most of it has melted */
  waitForMelt?: boolean;
  settle?: number;
  /** give up after this long, s */
  limit?: number;
}

export interface DewTrialResult {
  /** water temperature when the film appeared / cleared (true, not read) */
  appear: number | null;
  clear: number | null;
  /** thermometer readings at those moments */
  T2: number | null;
  T1: number | null;
  minTemp: number | null;
}

/** Stir (if `every`) and advance `seconds`, stopping early when `until()` is true. */
export function runDew(
  lab: DewLab,
  seconds: number,
  every: number | null,
  until?: () => boolean,
): boolean {
  const n = Math.round(seconds / lab.dt);
  for (let i = 0; i < n; i++) {
    if (every !== null && lab.state.t - lab.state.lastStirT >= every) lab.stir();
    lab.step();
    if (until?.()) return true;
  }
  return false;
}

/** Fill to `share` of the height with tap water. */
export function fillDew(lab: DewLab, share = 2 / 3): void {
  lab.pourWater(lab.waterMassForShare(share) - lab.state.waterMass);
}

/** Cool with ice until the film appears; returns when it is visible (or the limit). */
export function coolToFilm(lab: DewLab, o: DewRunOptions = {}): boolean {
  const every = o.stirEvery === undefined ? 1 : o.stirEvery;
  const limit = o.limit ?? 3600;
  const settle = o.settle ?? DEW_SETTLE_S;
  const t0 = lab.state.t;
  let meltedAt = lab.state.t - settle;
  while (lab.state.t - t0 < limit) {
    if (lab.state.log.appearT !== null) return true;
    const ready =
      o.waitForMelt === false
        ? !lab.lastPieceLeft()
        : lab.state.pieces.length === 0 && lab.state.t - meltedAt >= settle;
    if (ready) for (let i = 0; i < (o.piecesAtOnce ?? 1); i++) lab.addPiece();
    const had = lab.state.pieces.length > 0;
    if (runDew(lab, 1, every, () => lab.state.log.appearT !== null)) return true;
    if (had && lab.state.pieces.length === 0) meltedAt = lab.state.t;
  }
  return false;
}

/** No more ice; stir until the film clears. */
export function warmToClear(lab: DewLab, o: DewRunOptions = {}): boolean {
  const every = o.stirEvery === undefined ? 1 : o.stirEvery;
  return runDew(lab, o.limit ?? 3600, every, () => lab.state.log.clearT !== null);
}

/** One cooling–warming trial by the given procedure. */
export function runDewTrial(lab: DewLab, o: DewRunOptions = {}): DewTrialResult {
  lab.setFan(o.fan ?? false);
  coolToFilm(lab, o);
  const log = lab.state.log;
  const T2 = log.appearTemp === null ? null : readThermometer(DEW_THERMOMETER, log.appearTemp);
  warmToClear(lab, o);
  const T1 = log.clearTemp === null ? null : readThermometer(DEW_THERMOMETER, log.clearTemp);
  return { appear: log.appearTemp, clear: log.clearTemp, T2, T1, minTemp: log.minTemp };
}
