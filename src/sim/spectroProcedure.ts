/**
 * The ideal procedure on the spectrometer (for tests and auto-fill): focus the eyepiece, the
 * telescope for parallel light and the collimator, narrow the slit, level the table, set the
 * cross-wires on an image, and turn the table to minimum deviation.
 */
import type { ImageKind, Spectrometer } from './spectrometer';
import { SPECTRO_PARAMS as P } from './spectroParams';
import { incidenceAtMinDeg, vernierOf, wrap360 } from './spectroCalc';

export function focusAll(b: Spectrometer): void {
  b.setEyepiece(b.hidden.eyeStar);
  b.setObjective(b.hidden.telStar);
  b.setCollimator(b.hidden.colStar);
  b.setSlit(0.1);
}

export function lightSlit(b: Spectrometer): void {
  b.setLampAtSlit(true);
  b.setLamp(true);
}

/** Level the table (the screws to the heights that square both faces). */
export function level(b: Spectrometer): void {
  const h = b.levelScrews();
  for (const k of ['D', 'E', 'F'] as const) b.setScrew(k, h[k]);
}

/** The telescope exactly on an image, clamped. Returns false when there is no such image. */
export function pointAt(b: Spectrometer, kind: ImageKind): boolean {
  const im = b.images().find((i) => i.kind === kind);
  if (!im) return false;
  b.setTelescope(im.at);
  b.clampTelescope(true);
  return true;
}

/** Turn the table (refraction placement) to minimum deviation and clamp it. */
export function toMinDeviation(b: Spectrometer): void {
  const want = incidenceAtMinDeg(b.hidden.A, b.hidden.n);
  const now = b.incidence();
  if (now === null) return;
  b.clampTable(false);
  // turning the table anticlockwise lowers the incidence on AB (21(ii) placement)
  b.turnTable(now - want);
  b.clampTable(true);
}

/** Both verniers as the student reads them (to the least count), minutes. */
export function readBoth(b: Spectrometer): { v1: number; v2: number } {
  return { v1: vernierOf(b.reading(1)).totalMin, v2: vernierOf(b.reading(2)).totalMin };
}

/** The table's turn for a wanted incidence on AB, from the current one, degrees. */
export function turnForIncidence(b: Spectrometer, iDeg: number): number {
  const now = b.incidence();
  return now === null ? 0 : wrap360(now - iDeg + 180) - 180;
}

export const LEVEL_TOL_DEG = P.levelTolMin / 60;
