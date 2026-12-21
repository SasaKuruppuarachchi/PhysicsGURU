/**
 * The film's bench (a compact loop that fills a phone's screen) and the way the charges take round
 * it, wire by wire and part by part, in the direction of the current: the cell, the ammeter, R₁, the rheostat from end A to its slider, the key, the cell.
 */
import * as THREE from 'three';
import {
  DRY_CELL,
  FIXED_R,
  METER,
  RHEOSTAT,
  sliderX,
  TAP_KEY,
} from '../../../apparatus/CellMeters';
import type { SetupItem } from '../scene/layout';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** where the parts stand in the film, and how far they are turned */
export const FILM: Record<SetupItem, { at: THREE.Vector3; turn: number }> = {
  cell: { at: v(0, 0, 0.16), turn: 0 },
  amm: { at: v(-0.106, 0, 0.055), turn: 0 },
  r1: { at: v(-0.12, 0, -0.05), turn: Math.PI / 2 },
  rheostat: { at: v(0, 0, -0.15), turn: 0 },
  key: { at: v(0.137, 0, -0.02), turn: Math.PI / 2 },
  volt: { at: v(0.038, 0, -0.02), turn: 0 },
};
const top = (item: SetupItem, p: readonly [number, number, number]) =>
  v(...(p as [number, number, number]))
    .applyAxisAngle(v(0, 1, 0), FILM[item].turn)
    .add(FILM[item].at);

const T = {
  plus: top('cell', DRY_CELL.plus),
  minus: top('cell', DRY_CELL.minus),
  ammIn: top('amm', METER.plus),
  ammOut: top('amm', METER.minus),
  rIn: top('r1', FIXED_R.a),
  rOut: top('r1', FIXED_R.b),
  A: top('rheostat', RHEOSTAT.A),
  keyIn: top('key', TAP_KEY.b),
  keyOut: top('key', TAP_KEY.a),
  vPlus: top('volt', METER.plus),
  vMinus: top('volt', METER.minus),
};
/** the slider's bar: its free right end is joined on */
const BAR = { y: 0.095, z: FILM.rheostat.at.z - 0.012, end: 0.145 };
const barEnd = v(BAR.end, BAR.y, BAR.z);
const COIL = { x0: -0.12, y: 0.05, z: BAR.z + 0.024 };

/** the cell's inside: its axis, its mix between the two ends */
export const CELL = { x: 0.028, y: 0.03, z: FILM.cell.at.z - 0.006, r: 0.016 };

const WIRES: { color: string; points: THREE.Vector3[] }[] = [
  { color: '#d0453a', points: [T.plus, v(-0.085, 0.03, 0.168), v(-0.148, 0.045, 0.13), T.ammIn] },
  {
    color: '#d0453a',
    points: [
      T.ammOut,
      v(-0.04, 0.062, 0.07),
      v(-0.036, 0.03, 0.005),
      v(-0.075, 0.032, -0.012),
      T.rIn,
    ],
  },
  { color: '#d0453a', points: [T.rOut, v(-0.125, 0.036, -0.1), T.A] },
  { color: '#4a6b8f', points: [barEnd, v(0.172, 0.08, -0.12), v(0.166, 0.04, -0.075), T.keyIn] },
  { color: '#4a6b8f', points: [T.keyOut, v(0.146, 0.03, 0.08), v(0.09, 0.03, 0.155), T.minus] },
  // the voltmeter's two leads, to the two ends of the rheostat: no beads run here
  {
    color: '#8d6bd1',
    points: [T.vPlus, v(-0.026, 0.062, -0.01), v(-0.05, 0.05, -0.085), v(-0.12, 0.05, -0.1), T.A],
  },
  {
    color: '#8d6bd1',
    points: [T.vMinus, v(0.1, 0.062, -0.01), v(0.106, 0.075, -0.09), barEnd],
  },
];
const curve = (points: THREE.Vector3[]) => new THREE.CatmullRomCurve3(points, false, 'centripetal');
export const WIRE_TUBES = WIRES.map((w) => ({
  color: w.color,
  geometry: new THREE.TubeGeometry(curve(w.points), 28, 0.0019, 6, false),
}));

type Part = 'wire' | 'cell' | 'coil';
interface Stop {
  p: THREE.Vector3;
  part: Part;
  /** 0 … 1 through the cell; the rheostat: x along its length, m */
  f: number;
}
const DS = 0.002;
/** in the cell the charges are slower and stand closer, so as many pass in a second */
const SLOW = 2.8;
const stops: Stop[] = [];
function add(points: THREE.Vector3[], part: Part = 'wire', slow = 1) {
  const c = points.length > 2 ? curve(points) : new THREE.LineCurve3(points[0]!, points[1]!);
  const n = Math.max(1, Math.round((c.getLength() * slow) / DS));
  for (let i = 0; i < n; i++) stops.push({ p: c.getPointAt(i / n), part, f: i / n });
}
const plate = (x: number) => v(x, CELL.y, CELL.z);
add([T.minus, plate(CELL.x)]);
add([plate(CELL.x), plate(-CELL.x)], 'cell', SLOW);
add([plate(-CELL.x), v(-0.034, 0.03, CELL.z), T.plus]);
add(WIRES[0]!.points);
add([T.ammIn, T.ammOut]);
add(WIRES[1]!.points);
const lead = (z: number) => v(FILM.r1.at.x - 0.008, 0.018, z);
add([T.rIn, lead(T.rIn.z - 0.012)]);
add([lead(T.rIn.z - 0.012), lead(T.rOut.z + 0.012)]);
add([lead(T.rOut.z + 0.012), T.rOut]);
add(WIRES[2]!.points);
add([T.A, v(COIL.x0, COIL.y, COIL.z)]);
for (let x = COIL.x0; x < BAR.end; x += DS)
  stops.push({ p: v(x, COIL.y, COIL.z), part: 'coil', f: x });
add(WIRES[3]!.points);
add([T.keyIn, T.keyOut]);
add(WIRES[4]!.points);

/** the loop's length, m (the cell counted SLOW times) */
export const LENGTH = stops.length * DS;

export interface Spot {
  p: THREE.Vector3;
  part: Part;
  f: number;
}
/** The place at distance `d` from the cell's − terminal, for a place of the slider. */
export function spotAt(d: number, slide: number, out: Spot): Spot {
  const n = stops.length;
  const x = (((d / DS) % n) + n) % n;
  const i = Math.floor(x);
  const a = stops[i]!;
  out.p.lerpVectors(a.p, stops[(i + 1) % n]!.p, x - i);
  if (a.part === 'coil') {
    // along the coil to the slider, up through it, and away along the bar
    const xs = sliderX(slide);
    const u = THREE.MathUtils.smoothstep(a.f + (x - i) * DS, xs - 0.002, xs + 0.006);
    out.p.y += (BAR.y - COIL.y) * u;
    out.p.z += (BAR.z - COIL.z) * u;
  }
  out.part = a.part;
  out.f = a.f;
  return out;
}
