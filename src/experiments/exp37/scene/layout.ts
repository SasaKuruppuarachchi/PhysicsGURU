/** World layout of sheet 37 (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { BOX, GALVO, KEY, PROTECT, CELL } from '../../../apparatus/MetreBridge';
import { ACC, POT, potWirePos } from '../../../apparatus/Potentiometer';
import type { TerminalId } from '../wiring';

export const LAYOUT = {
  pot: new THREE.Vector3(0, 0, -0.03),
  /** the back row: the driver and its key k₃; the Leclanché cell, the box R and the load key k₁ */
  acc: new THREE.Vector3(-0.5, 0, -0.29),
  k3: new THREE.Vector3(-0.33, 0, -0.29),
  lecl: new THREE.Vector3(-0.08, 0, -0.29),
  box: new THREE.Vector3(0.14, 0, -0.29),
  k1: new THREE.Vector3(0.38, 0, -0.29),
  /** the front row */
  galvo: new THREE.Vector3(0.02, 0, 0.23),
  protect: new THREE.Vector3(0.2, 0, 0.23),
  /** where the jockey rests when it is not on the wire */
  jockey: new THREE.Vector3(0.42, 0, 0.23),
};

export const SNAP_ZONES = {
  acc: LAYOUT.acc,
  k3: LAYOUT.k3,
  lecl: LAYOUT.lecl,
  box: LAYOUT.box,
  k1: LAYOUT.k1,
  galvo: LAYOUT.galvo,
  protect: LAYOUT.protect,
  jockey: LAYOUT.jockey,
} as const;
export type SetupItem = keyof typeof SNAP_ZONES;
export const SETUP_ITEMS = Object.keys(SNAP_ZONES) as SetupItem[];

export const TRAY: Record<SetupItem, THREE.Vector3> = {
  acc: new THREE.Vector3(-0.55, 0, 0.33),
  k3: new THREE.Vector3(-0.42, 0, 0.33),
  lecl: new THREE.Vector3(-0.3, 0, 0.33),
  box: new THREE.Vector3(-0.13, 0, 0.33),
  k1: new THREE.Vector3(0.03, 0, 0.33),
  galvo: new THREE.Vector3(0.15, 0, 0.33),
  protect: new THREE.Vector3(0.3, 0, 0.33),
  jockey: new THREE.Vector3(0.45, 0, 0.33),
};

const up = (v: THREE.Vector3, x: number, y: number, z: number) =>
  v.clone().add(new THREE.Vector3(x, y, z));

/** Tops of the terminals, where the wires end (world). */
export const TERMINAL_POS: Record<TerminalId, THREE.Vector3> = {
  'acc.+': up(LAYOUT.acc, ...ACC.plus),
  'acc.-': up(LAYOUT.acc, ...ACC.minus),
  'k3.a': up(LAYOUT.k3, ...KEY.a),
  'k3.b': up(LAYOUT.k3, ...KEY.b),
  'pot.A': up(LAYOUT.pot, ...POT.posts.A),
  'pot.B': up(LAYOUT.pot, ...POT.posts.B),
  'L.+': up(LAYOUT.lecl, ...CELL.plus),
  'L.-': up(LAYOUT.lecl, ...CELL.minus),
  'box.a': up(LAYOUT.box, ...BOX.left),
  'box.b': up(LAYOUT.box, ...BOX.right),
  'k1.a': up(LAYOUT.k1, ...KEY.a),
  'k1.b': up(LAYOUT.k1, ...KEY.b),
  'galvo.a': up(LAYOUT.galvo, ...GALVO.a),
  'galvo.b': up(LAYOUT.galvo, ...GALVO.b),
  'prot.a': up(LAYOUT.protect, ...PROTECT.a),
  'prot.b': up(LAYOUT.protect, ...PROTECT.b),
  // the jockey's own wire end (moves with it: see Scene)
  jockey: up(LAYOUT.jockey, 0, 0.1, 0),
};

/** The jockey on the wire at x cm from A: its knife edge (world). */
export function jockeyOnWire(x: number, lifted: number): THREE.Vector3 {
  const [px, py, pz] = potWirePos(x);
  return up(LAYOUT.pot, px, py + lifted, pz);
}

/** "What if…?" with two cells side by side: the second, and its terminals (world). */
export const SECOND_CELL = new THREE.Vector3(-0.2, 0, -0.29);
export const SECOND_CELL_POS = {
  'L2.+': up(SECOND_CELL, ...CELL.plus),
  'L2.-': up(SECOND_CELL, ...CELL.minus),
};

export const LAYOUT_RULES: LayoutRules = {
  touching: [],
  supports: {
    pot: 'bench',
    acc: 'bench',
    k3: 'bench',
    lecl: 'bench',
    box: 'bench',
    k1: 'bench',
    galvo: 'bench',
    protect: 'bench',
    jockey: 'held',
  },
};
