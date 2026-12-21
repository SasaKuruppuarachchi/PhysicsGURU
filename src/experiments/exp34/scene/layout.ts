/** World layout of sheet 34 (metres; bench top at y = 0, +z towards the student). */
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
import { BATH_H } from '../../../apparatus/WaterBath';

/** the tripod's height (the burner fits under it), m */
export const BATH_TRIPOD_H = 0.18;

export const LAYOUT = {
  bridge: new THREE.Vector3(0, 0, 0),
  /** the coil's lead block in the left gap (the coil itself is in the bath), the box on the right */
  coil: new THREE.Vector3(-0.26, 0, -0.15),
  box: new THREE.Vector3(0.26, 0, -0.15),
  /** the water bath: tripod and burner on the bench, beaker on the gauze */
  bath: new THREE.Vector3(-0.42, 0, -0.27),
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
  thermo: LAYOUT.bath,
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
  /** lying in the front row (it cannot stand on its bulb), the top towards +x */
  thermo: new THREE.Vector3(-0.12, 0, 0.372),
};

/** The bulb radius: the thermometer lies down about the bulb's edge in the tray. */
const BULB_R = 0.0045;
export const TRAY_POSE: Partial<Record<SetupItem, { turn: number; tilt: number; pivot: number }>> =
  { thermo: { turn: Math.PI, tilt: Math.PI / 2, pivot: BULB_R } };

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
  { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapL1), to: up(LAYOUT.coil, ...COIL.left) },
  { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapL2), to: up(LAYOUT.coil, ...COIL.right) },
  { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapR1), to: up(LAYOUT.box, ...BOX.left) },
  { from: up(LAYOUT.bridge, ...BRIDGE.posts.gapR2), to: up(LAYOUT.box, ...BOX.right) },
];

/** where the coil sits in the beaker, and the two leads from it to the lead block (world) */
export const BEAKER_BASE = up(LAYOUT.bath, 0, BATH_TRIPOD_H + 0.004, 0);
/** the thermometer's bulb in the water, beside the coil */
export const THERMO_AT = up(BEAKER_BASE, 0.024, 0.03, -0.014);
export const COIL_LEADS: { from: THREE.Vector3; to: THREE.Vector3 }[] = [
  { from: up(BEAKER_BASE, -0.014, BATH_H + 0.012, 0.012), to: up(LAYOUT.coil, ...COIL.left) },
  { from: up(BEAKER_BASE, -0.002, BATH_H + 0.012, 0.012), to: up(LAYOUT.coil, ...COIL.right) },
];

/** The jockey on the wire at x cm: its knife edge (world). */
export function jockeyOnWire(x: number, lifted: number): THREE.Vector3 {
  return new THREE.Vector3(wireX(x), BRIDGE.wireY + lifted, BRIDGE.wireZ);
}

export const LAYOUT_RULES: LayoutRules = {
  touching: [
    ['bath', 'thermo'], // the thermometer stands in the beaker's water (2.8 cm from the axis, wall at 4.5 cm)
  ],
  supports: {
    bridge: 'bench',
    cell: 'bench',
    k2: 'bench',
    box: 'bench',
    coil: 'bench',
    galvo: 'bench',
    protect: 'bench',
    jockey: 'held',
    thermo: 'held',
    bath: 'bench',
  },
};

export { KEY };
