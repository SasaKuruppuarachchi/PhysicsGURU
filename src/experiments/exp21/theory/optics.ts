/**
 * The light in the intros of sheets 21(i) and 21(ii), seen from above: the prism as the bench shows
 * it, and where parallel rays go on its faces. Directions as in the simulation (0° along the
 * collimator's light, anticlockwise), lengths in metres. All angles from the laws of reflection and
 * refraction (src/sim/spectroCalc.ts).
 */
import * as THREE from 'three';
import { SPECTRO } from '../../../apparatus/Spectrometer';
import {
  deviationDeg,
  incidenceAtMinDeg,
  refractiveIndex,
  wrap180,
} from '../../../sim/spectroCalc';

/** The worked example, not the student's prism: A = 60° and d_m = 40° give n = 1.53. */
export const A = 60;
export const DM = 40;
export const N = refractiveIndex(A * 60, DM * 60);
export const I_MIN = incidenceAtMinDeg(A, N);

const RAD = Math.PI / 180;
/** the prism's side, and its axis to a face and to an edge (it stands on its middle) */
export const SIDE = 0.036;
const FACE = SIDE / (2 * Math.sqrt(3));
export const EDGE = 2 * FACE;
/** the light comes out of the collimator's lens here */
export const LENS_X = -SPECTRO.collimator.from - 0.003;

export type P2 = [number, number];
const dir = (deg: number): P2 => [Math.cos(deg * RAD), Math.sin(deg * RAD)];
const dot = (a: P2, b: P2) => a[0] * b[0] + a[1] * b[1];
const go = (p: P2, d: P2, s: number): P2 => [p[0] + d[0] * s, p[1] + d[1] * s];
/** from p along d to the face whose normal points along `n` */
const toFace = (p: P2, d: P2, n: P2) => (FACE - dot(p, n)) / dot(d, n);

/** A plan point as a world point at the height of the light. */
export const world = (p: P2, y: number = SPECTRO.axisY) => new THREE.Vector3(p[0], y, -p[1]);
export const polar = (deg: number, r: number, c: P2 = [0, 0]): P2 => go(c, dir(deg), r);
/** where two lines (point, direction in degrees) cross */
export function cross(p: P2, a: number, q: P2, b: number): P2 {
  const [u, v] = [dir(a), dir(b)];
  const d: P2 = [q[0] - p[0], q[1] - p[1]];
  return go(p, u, (d[0] * v[1] - d[1] * v[0]) / (u[0] * v[1] - u[1] * v[0]));
}

/** 21(i): apex towards the light; a ray at height y meets AB (y > 0) or AC and is reflected. */
export function reflected(y: number, out: number): { path: P2[]; at: number } {
  const normal = 180 - Math.sign(y) * (90 - A / 2);
  const start: P2 = [LENS_X, y];
  const hit = go(start, dir(0), toFace(start, dir(0), dir(normal)));
  // angle of incidence = angle of reflection
  const at = 2 * normal - 180;
  return { path: [start, hit, go(hit, dir(at), out)], at: wrap180(at) };
}

/** 21(ii): the apex's direction when the light falls on AB at `i` degrees. */
export const apexAt = (i: number) => 90 - i + A / 2;

/** 21(ii): a ray at height y through AB and AC, bent clockwise, towards the base. */
export function refracted(y: number, i: number, out: number) {
  const nIn = 180 - i;
  const nOut = nIn - 180 + A;
  const r = Math.asin(Math.sin(i * RAD) / N) / RAD;
  const d = deviationDeg(i, A, N)!;
  const start: P2 = [LENS_X, y];
  const hit = go(start, dir(0), toFace(start, dir(0), dir(nIn)));
  // inside, the ray makes r with the inward normal
  const inside = nIn - 180 + r;
  const leave = go(hit, dir(inside), toFace(hit, dir(inside), dir(nOut)));
  return { path: [start, hit, leave, go(leave, dir(-d), out)] as P2[], d, r, nIn, nOut, inside };
}

/** A ray that meets the telescope's lens goes into its tube: it is drawn no further. */
export function intoTelescope(path: P2[], telescope: number): P2[] {
  const t = SPECTRO.telescope;
  const [u, last, end] = [dir(telescope), path.at(-2)!, path.at(-1)!];
  const d: P2 = [end[0] - last[0], end[1] - last[1]];
  const s = (t.from + 0.004 - dot(last, u)) / dot(d, u);
  const at = go(last, d, s);
  const aside = Math.abs(at[0] * u[1] - at[1] * u[0]);
  return s > 0 && s < 1 && aside < 0.017 ? [...path.slice(0, -1), at] : path;
}
