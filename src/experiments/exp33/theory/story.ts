/**
 * Sheet 33's theory as pure functions of time: the current splits into two paths, the jockey tries
 * the wire near A and near B (the needle goes left, then right), and between them stands the one
 * point at the same potential as O. The circuit is the practical's own simulation, with values
 * that are not the student's: R′ = 2 Ω, R = 4 Ω, so l = 33.3 cm.
 */
import * as THREE from 'three';
import { MetreBridgeLab } from '../../../sim/bridgeLab';
import { BRIDGE_PARAMS } from '../../../sim/bridgeParams';
import { solveCircuit } from '../../../sim/circuit';
import { flight, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import {
  BOX,
  BRIDGE,
  CELL,
  COIL,
  GALVO,
  KEY,
  PROTECT,
  wireX,
} from '../../../apparatus/MetreBridge';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import { jockeyOnWire, LAYOUT, type SetupItem } from '../scene/layout';
import { jockey, record, Track, turned, wirePts, type Touch } from '../../../apparatus/filmWires';

export const DURATION = 18.6;
export const GUESS_AT = 6.9;
const BACK = 17;
export const BEATS = [
  { at: 0, still: 2.6 },
  { at: 3.3, still: 4.6 },
  { at: 5.2, still: 6.4 },
  { at: GUESS_AT, still: 10.6 },
  { at: 12, still: 14.2 },
  { at: 14.8, still: 16.6 },
  { at: BACK, still: DURATION },
] as const;

// ---------- the circuit ----------
export const R_BOX = 2;
export const R_COIL = 4;
export const L = (100 * R_BOX) / (R_BOX + R_COIL);
/** the box's plug of 2 Ω */
export const PLUG = BRIDGE_PARAMS.boxCoils.indexOf(2);

export const TOUCHES: Touch[] = [
  { x: 10, down: 3.6, up: 4.95 },
  { x: 85, down: 5.45, up: 7.1 },
  { x: L, down: 7.9, up: BACK - 0.1 },
];
export const jockeyAt = jockey(TOUCHES, (x) => jockeyOnWire(x, 0));
export const KEY_IN = 0.45;

const lab = new MetreBridgeLab({ seed: 1, unknownR: R_COIL });
Object.assign(lab.hidden, { rhoPerCm: 0.03, endA: 0, endB: 0, E0: 1.5, r: 0.8 });
lab.state.E = 1.5;
lab.setBoxTo(R_BOX);
/** Needle (divisions) and currents (A) at every moment of the film. */
export const now = record(DURATION, (t) => {
  lab.setK2(t >= KEY_IN && t < BACK);
  const j = jockeyAt(t);
  if (!j.pressed) lab.press(false);
  lab.moveJockey(j.x);
  if (j.pressed) lab.press(true);
  lab.step();
  const i = lab.state.k2
    ? solveCircuit(lab.lumpedNetlist({ pressed: false }), 'B').current
    : new Map<string, number>();
  const E = lab.state.E;
  return {
    needle: lab.state.needle,
    galvo: lab.galvoCurrent(),
    cell: -(i.get('cell') ?? 0) * E,
    wire: (i.get('wire') ?? 0) * E,
    gaps: (i.get('box') ?? 0) * E,
  };
});

// ---------- potential as height ----------
/** height of the potential at A above the conductor (B is 0), m */
export const TOP = 0.2;
export const foot = BRIDGE.wireY + 0.002;
export const heightAt = (cm: number) => TOP * (1 - cm / 100);
export const HEIGHT_O = (TOP * R_COIL) / (R_BOX + R_COIL);
export const slopes = (t: number) => pulse(t, 8.4, 9.4, 15.9, 16.6);

// ---------- apparatus ----------
/** the galvanometer stands where the camera reads it, its dial towards the camera */
export const GALVO_AT = new THREE.Vector3(-0.24, 0, 0.2);
/** it turns with the camera when that swings to the front (only while no current flows in it) */
export const galvoTurn = (t: number) => -1.25 + 0.6 * ramp(t, 8.2, 9.6) - 0.25 * ramp(t, 12, 13);
export const PROTECT_AT = new THREE.Vector3(0.05, 0, 0.2);

const up = (v: THREE.Vector3, p: readonly [number, number, number]) =>
  v.clone().add(new THREE.Vector3(...p));
const posts = BRIDGE.posts;
const at = (p: readonly [number, number, number]) => up(LAYOUT.bridge, p);
export const T = {
  cellPlus: up(LAYOUT.cell, CELL.plus),
  cellMinus: up(LAYOUT.cell, CELL.minus),
  k2a: up(LAYOUT.k2, KEY.a),
  k2b: up(LAYOUT.k2, KEY.b),
  A: at(posts.A),
  B: at(posts.B),
  O: at(posts.O),
  galvoA: turned(GALVO_AT, GALVO.a, galvoTurn(0)),
  galvoB: turned(GALVO_AT, GALVO.b, galvoTurn(0)),
  protA: up(PROTECT_AT, PROTECT.a),
  protB: up(PROTECT_AT, PROTECT.b),
};
export const JOCKEY_TOP = 0.095;

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const STRIP = 0.027;
const zb = posts.O[2];
const zw = BRIDGE.wireZ;
const box = (p: readonly [number, number, number]) => up(LAYOUT.box, p);
const coil = (p: readonly [number, number, number]) => up(LAYOUT.coil, p);

export const TRACKS = {
  toA: new Track(wirePts(T.cellPlus, T.A)),
  toCell: new Track([...wirePts(T.B, T.k2b), ...wirePts(T.k2a, T.cellMinus)]),
  wire: new Track([T.A, v(-0.515, STRIP, 0.01), v(-0.515, STRIP, zw), v(0.515, STRIP, zw), T.B]),
  gaps: new Track([
    T.A,
    v(-0.515, STRIP, zb),
    v(posts.gapL1[0], STRIP, zb),
    ...wirePts(at(posts.gapL1), box(BOX.left), 0.015, 8),
    box([-0.082, 0.054, -0.006]),
    box([0.082, 0.054, -0.006]),
    ...wirePts(box(BOX.right), at(posts.gapL2), 0.015, 8),
    v(posts.gapL2[0], STRIP, zb),
    v(posts.gapR1[0], STRIP, zb),
    ...wirePts(at(posts.gapR1), coil(COIL.left), 0.015, 8),
    // round and round the coil
    ...Array.from({ length: 49 }, (_, i) => {
      const a = (i / 48) * 4 * 2 * Math.PI;
      return coil([
        -0.023 + (0.046 * i) / 48,
        0.034 + 0.0205 * Math.cos(a),
        -0.008 + 0.0205 * Math.sin(a),
      ]);
    }),
    ...wirePts(coil(COIL.right), at(posts.gapR2), 0.015, 8),
    v(posts.gapR2[0], STRIP, zb),
    v(0.515, STRIP, zb),
    T.B,
  ]),
};
const branch = TOUCHES.map((c) => {
  const j = jockeyOnWire(c.x, 0);
  return new Track([
    ...wirePts(T.O, T.galvoA),
    ...wirePts(T.galvoB, T.protA),
    ...wirePts(T.protB, j.clone().setY(j.y + JOCKEY_TOP)),
    j,
  ]);
});
/** the galvanometer's branch, O → jockey, for the touch at this moment */
export const branchAt = (t: number) =>
  branch[
    Math.max(
      0,
      TOUCHES.findIndex((c) => t < c.up),
    )
  ]!;

/** Arrowhead speeds: the same metres a second for every ampere in the thick currents. */
export const SPEED = 0.45;
/** the galvanometer's current is a thousand times smaller: shown larger, in its own scale */
export const GALVO_SPEED = 900;

export const wired = (t: number) => 1 - ramp(t, BACK - 0.15, BACK + 0.45);
export const plugs = (t: number) => ({
  k2: 1 - pulse(t, 0.15, KEY_IN, BACK - 0.1, BACK + 0.3),
  box: 1 - ramp(t, BACK, BACK + 0.4),
});
const LEAVE: Record<SetupItem, number> = {
  box: 0.1,
  coil: 0.16,
  cell: 0.22,
  k2: 0.28,
  galvo: 0,
  protect: 0.05,
  jockey: 0,
};
export const away = (item: SetupItem, t: number) =>
  ramp(t, BACK + 0.1 + LEAVE[item], BACK + 0.95 + LEAVE[item]);
export const dark = (t: number) => pulse(t, 0.1, 1.1, BACK - 0.1, BACK + 1.1);

// ---------- camera ----------
/** how far behind the subject the bench stays lit, m */
export const depth = (t: number) => 0.55 + 0.45 * pulse(t, 2, 3.2, 8, 9) + 0.2 * ramp(t, 12, 13);

const KEYS: CameraKey[] = [
  { t: 0, target: [-0.36, 0.06, -0.06], dir: [-0.75, 0.8, 1], fit: { w: 0.42, h: 0.4 } },
  { t: 1.4, target: [-0.4, 0.04, -0.02], dir: [-0.95, 0.8, 0.7], fit: { w: 0.26, h: 0.3 } },
  { t: 3.2, target: [-0.12, 0.03, 0.045], dir: [-1, 0.95, 0.3], fit: { w: 0.42, h: 0.62 } },
  { t: 5, target: [-0.16, 0.03, 0.06], dir: [-1, 0.95, 0.28], fit: { w: 0.4, h: 0.55 } },
  { t: GUESS_AT, target: [0.12, 0.05, 0.02], dir: [-1, 0.85, 0.32], fit: { w: 0.56, h: 0.6 } },
  {
    t: 8.3,
    target: [-0.17, 0.06, 0.07],
    dir: [-1, 0.8, 0.5],
    fit: { w: 0.4, h: 0.4 },
    l: { fit: { w: 0.6, h: 0.5 } },
  },
  {
    t: 9.8,
    target: [-0.09, 0.09, 0],
    dir: [-0.8, 0.62, 0.95],
    fit: { w: 0.48, h: 0.4 },
    l: { target: [-0.06, 0.07, 0.04], fit: { w: 0.66, h: 0.52 } },
  },
  {
    t: 12,
    target: [-0.09, 0.09, 0],
    dir: [-0.7, 0.62, 1],
    fit: { w: 0.48, h: 0.4 },
    l: { target: [-0.06, 0.07, 0.04], fit: { w: 0.66, h: 0.52 } },
  },
  {
    t: 13,
    target: [-0.05, 0.05, -0.01],
    dir: [-0.95, 0.9, 0.7],
    fit: { w: 0.62, h: 0.6 },
    l: { fit: { w: 0.8, h: 0.68 } },
  },
  {
    t: BACK - 0.2,
    target: [-0.05, 0.05, -0.01],
    dir: [-0.85, 0.9, 0.8],
    fit: { w: 0.64, h: 0.6 },
    l: { fit: { w: 0.8, h: 0.68 } },
  },
];
export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
export const wireAt = (cm: number) => new THREE.Vector3(wireX(cm), foot, zw);
