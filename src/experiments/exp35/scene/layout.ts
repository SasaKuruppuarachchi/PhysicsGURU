/** World layout of sheet 35 (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { BOX, GALVO, KEY, PROTECT, CELL } from '../../../apparatus/MetreBridge';
import { ACC, DANIELL, POT, TWO_WAY, potWirePos } from '../../../apparatus/Potentiometer';
import type { TerminalId } from '../wiring';

export const LAYOUT = {
  pot: new THREE.Vector3(0, 0, -0.03),
  /** the back row: driver, its key, (R₀ for the graph method), the two cells, the two-way key */
  acc: new THREE.Vector3(-0.5, 0, -0.29),
  k1: new THREE.Vector3(-0.33, 0, -0.29),
  box: new THREE.Vector3(-0.1, 0, -0.29),
  lecl: new THREE.Vector3(0.12, 0, -0.29),
  dan: new THREE.Vector3(0.25, 0, -0.29),
  q: new THREE.Vector3(0.42, 0, -0.29),
  /** the front row */
  galvo: new THREE.Vector3(0.02, 0, 0.23),
  protect: new THREE.Vector3(0.2, 0, 0.23),
  /** where the jockey rests when it is not on the wire */
  jockey: new THREE.Vector3(0.42, 0, 0.23),
};

export const SNAP_ZONES = {
  acc: LAYOUT.acc,
  k1: LAYOUT.k1,
  lecl: LAYOUT.lecl,
  dan: LAYOUT.dan,
  q: LAYOUT.q,
  galvo: LAYOUT.galvo,
  protect: LAYOUT.protect,
  jockey: LAYOUT.jockey,
} as const;
export type SetupItem = keyof typeof SNAP_ZONES;
export const SETUP_ITEMS = Object.keys(SNAP_ZONES) as SetupItem[];

export const TRAY: Record<SetupItem, THREE.Vector3> = {
  acc: new THREE.Vector3(-0.55, 0, 0.33),
  k1: new THREE.Vector3(-0.41, 0, 0.33),
  lecl: new THREE.Vector3(-0.27, 0, 0.33),
  dan: new THREE.Vector3(-0.14, 0, 0.33),
  q: new THREE.Vector3(-0.01, 0, 0.33),
  galvo: new THREE.Vector3(0.14, 0, 0.33),
  protect: new THREE.Vector3(0.3, 0, 0.33),
  jockey: new THREE.Vector3(0.45, 0, 0.33),
};

const up = (v: THREE.Vector3, x: number, y: number, z: number) =>
  v.clone().add(new THREE.Vector3(x, y, z));

/** Tops of the terminals, where the wires end (world). */
export const TERMINAL_POS: Record<TerminalId, THREE.Vector3> = {
  'acc.+': up(LAYOUT.acc, ...ACC.plus),
  'acc.-': up(LAYOUT.acc, ...ACC.minus),
  'k1.a': up(LAYOUT.k1, ...KEY.a),
  'k1.b': up(LAYOUT.k1, ...KEY.b),
  'pot.A': up(LAYOUT.pot, ...POT.posts.A),
  'pot.B': up(LAYOUT.pot, ...POT.posts.B),
  'L.+': up(LAYOUT.lecl, ...CELL.plus),
  'L.-': up(LAYOUT.lecl, ...CELL.minus),
  'D.+': up(LAYOUT.dan, ...DANIELL.plus),
  'D.-': up(LAYOUT.dan, ...DANIELL.minus),
  'q.C': up(LAYOUT.q, ...TWO_WAY.c),
  'q.D': up(LAYOUT.q, ...TWO_WAY.d),
  'q.com': up(LAYOUT.q, ...TWO_WAY.com),
  'galvo.a': up(LAYOUT.galvo, ...GALVO.a),
  'galvo.b': up(LAYOUT.galvo, ...GALVO.b),
  'prot.a': up(LAYOUT.protect, ...PROTECT.a),
  'prot.b': up(LAYOUT.protect, ...PROTECT.b),
  // the jockey's own wire end (moves with it: see Scene)
  jockey: up(LAYOUT.jockey, 0, 0.1, 0),
};

/** The graph method's box R₀: its terminals (world). */
export const BOX_POS = {
  a: up(LAYOUT.box, ...BOX.left),
  b: up(LAYOUT.box, ...BOX.right),
};

/** The jockey on the wire at x cm from A: its knife edge (world). */
export function jockeyOnWire(x: number, lifted: number): THREE.Vector3 {
  const [px, py, pz] = potWirePos(x);
  return up(LAYOUT.pot, px, py + lifted, pz);
}

export const LAYOUT_RULES: LayoutRules = {
  touching: [],
  supports: {
    pot: 'bench',
    acc: 'bench',
    k1: 'bench',
    box: 'bench',
    lecl: 'bench',
    dan: 'bench',
    q: 'bench',
    galvo: 'bench',
    protect: 'bench',
    jockey: 'held',
  },
};
