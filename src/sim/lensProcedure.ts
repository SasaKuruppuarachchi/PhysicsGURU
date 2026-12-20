/**
 * The ideal procedure on the optical bench (for tests and auto-fill): put the object pin, find
 * the image by moving the search pin (or pin B with the mirror) to no parallax, and read the
 * index marks on the rule to the millimetre.
 */
import type { LensBench } from './lensBench';
import type { LensReading } from './lensCalc';
import { LENS_PARAMS as P } from './lensParams';

/** A mark on the rule read to its least count. */
export function readMark(x: number): number {
  return Math.round(x / P.readCm) * P.readCm;
}

const r1 = (x: number) => Math.round(x * 10) / 10;

/** A real image (convex lens, object beyond f): the search pin to no parallax; u and v read. */
export function realReading(b: LensBench, u: number): LensReading | null {
  b.setMirror(null);
  b.setPinB(null);
  b.setObject(b.state.lens + u);
  const at = b.idealMatch();
  if (at === null || at < 0 || at > P.ruleCm) return null;
  b.setSearch(at);
  const lens = readMark(b.state.lens);
  return {
    kind: 'real',
    u: r1(readMark(b.state.object) - lens),
    v: r1(readMark(b.state.search!) - lens),
  };
}

/**
 * A virtual image with the plane mirror at x from the lens (on the eye side): pin B moved until
 * its image in the mirror shows no parallax with the lens's image; u, x and y read.
 */
export function virtualReading(b: LensBench, u: number, x: number): LensReading | null {
  b.setSearch(null);
  b.setObject(b.state.lens + u);
  b.setMirror(b.state.lens - x);
  b.setPinB(b.state.lens - x - 1);
  const at = b.idealMatch();
  if (at === null || at < 0 || at > P.ruleCm) return null;
  b.setPinB(at);
  const lens = readMark(b.state.lens);
  const mirror = readMark(b.state.mirror!);
  return {
    kind: 'virtual',
    u: r1(readMark(b.state.object) - lens),
    x: r1(lens - mirror),
    y: r1(mirror - readMark(b.state.pinB!)),
  };
}
