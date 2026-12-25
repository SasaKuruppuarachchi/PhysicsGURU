/** World layout of sheet 33 (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import {
  BRIDGE,
  BOX,
  CELL,
  COIL,
  GALVO,
  KEY,
  PROTECT,
  wireX,
} from '../../../apparatus/MetreBridge';
import type { TerminalId } from '../wiring';

export const LAYOUT = {
  bridge: new THREE.Vector3(0, 0, 0),
  box: new THREE.Vector3(-0.26, 0, -0.15),
  coil: new THREE.Vector3(0.26, 0, -0.15),
  cell: new THREE.Vector3(0.12, 0, -0.275),
  k2: new THREE.Vector3(-0.12, 0, -0.275),
  galvo: new THREE.Vector3(0.1, 0, 0.17),
  protect: new THREE.Vector3(0.27, 0, 0.17),
  /** where the jockey rests when it is not on the wire */
  jockey: new THREE.Vector3(0.45, 0, 0.17),
};

export const SNAP_ZONES = {
  cell: LAYOUT.cell,
  k2: LAYOUT.k2,
  box: LAYOUT.box,
  coil: LAYOUT.coil,
  galvo: LAYOUT.galvo,
  protect: LAYOUT.protect,
  jockey: LAYOUT.jockey,
} as const;
export type SetupItem = keyof typeof SNAP_ZONES;
export const SETUP_ITEMS = Object.keys(SNAP_ZONES) as SetupItem[];
/** The box and the coil go into the gaps: placed by choosing which goes in the left gap. */
export const GAP_ITEMS: readonly SetupItem[] = ['box', 'coil'];

export const TRAY: Record<SetupItem, THREE.Vector3> = {
  cell: new THREE.Vector3(-0.55, 0, 0.3),
  k2: new THREE.Vector3(-0.42, 0, 0.31),
  box: new THREE.Vector3(-0.22, 0, 0.3),
  coil: new THREE.Vector3(0.0, 0, 0.3),
  galvo: new THREE.Vector3(0.15, 0, 0.3),
  protect: new THREE.Vector3(0.31, 0, 0.31),
  jockey: new THREE.Vector3(0.45, 0, 0.31),
};

const up = (v: THREE.Vector3, x: number, y: number, z: number) =>
  v.clone().add(new THREE.Vector3(x, y, z));

/** Tops of the terminals, where the wires end (world). */
export const TERMINAL_POS: Record<TerminalId, THREE.Vector3> = {
  'cell.+': up(LAYOUT.cell, ...CELL.plus),
  'cell.-': up(LAYOUT.cell, ...CELL.minus),
  'k2.a': up(LAYOUT.k2, ...KEY.a),
  'k2.b': up(LAYOUT.k2, ...KEY.b),
  'bridge.A': up(LAYOUT.bridge, ...BRIDGE.posts.A),
  'bridge.B': up(LAYOUT.bridge, ...BRIDGE.posts.B),
  'bridge.O': up(LAYOUT.bridge, ...BRIDGE.posts.O),
  'galvo.a': up(LAYOUT.galvo, ...GALVO.a),
  'galvo.b': up(LAYOUT.galvo, ...GALVO.b),
  'prot.a': up(LAYOUT.protect, ...PROTECT.a),
  'prot.b': up(LAYOUT.protect, ...PROTECT.b),
  // the jockey's own wire end (moves with it: see Scene)
  jockey: up(LAYOUT.jockey, 0, 0.1, 0),
};

/** The gap posts and the box / coil terminals they are joined to by short copper straps. */
export const STRAPS: { from: THREE.Vector3; to: THREE.Vector3 }[] = [
  { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapL1), to: up(LAYOUT.box, ...BOX.left) },
  { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapL2), to: up(LAYOUT.box, ...BOX.right) },
  { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapR1), to: up(LAYOUT.coil, ...COIL.left) },
  { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapR2), to: up(LAYOUT.coil, ...COIL.right) },
];

/** "What if…?": the box in the right gap and the unknown in the left */
export const SWAPPED = {
  box: LAYOUT.coil,
  coil: LAYOUT.box,
  straps: [
    { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapL1), to: up(LAYOUT.box, ...COIL.left) },
    { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapL2), to: up(LAYOUT.box, ...COIL.right) },
    { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapR1), to: up(LAYOUT.coil, ...BOX.left) },
    { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapR2), to: up(LAYOUT.coil, ...BOX.right) },
  ],
};
/** "What if…?": a second cell in series, between the first one and A */
const CELL_2 = new THREE.Vector3(0.24, 0, -0.275);
export const SECOND_CELL = {
  at: CELL_2,
  plus: up(CELL_2, ...CELL.plus),
  minus: up(CELL_2, ...CELL.minus),
};

/** The jockey on the wire at x cm: its knife edge (world). */
export function jockeyOnWire(x: number, lifted: number): THREE.Vector3 {
  return new THREE.Vector3(wireX(x), BRIDGE.wireY + lifted, BRIDGE.wireZ);
}

export const LAYOUT_RULES: LayoutRules = {
  touching: [],
  supports: {
    bridge: 'bench',
    cell: 'bench',
    k2: 'bench',
    box: 'bench',
    coil: 'bench',
    galvo: 'bench',
    protect: 'bench',
    jockey: 'held',
  },
};

export { KEY };
