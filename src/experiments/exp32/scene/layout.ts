/** World layout of sheet 32 (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { DRY_CELL, FIXED_R, METER, RHEOSTAT, TAP_KEY } from '../../../apparatus/CellMeters';
import type { TerminalId } from '../wiring';

export const LAYOUT = {
  cell: new THREE.Vector3(-0.32, 0, -0.16),
  key: new THREE.Vector3(-0.14, 0, -0.17),
  amm: new THREE.Vector3(0.06, 0, -0.17),
  r1: new THREE.Vector3(0.27, 0, -0.16),
  rheostat: new THREE.Vector3(-0.08, 0, 0.06),
  volt: new THREE.Vector3(0.26, 0, 0.07),
};

export const SNAP_ZONES = LAYOUT;
export type SetupItem = keyof typeof SNAP_ZONES;
export const SETUP_ITEMS = Object.keys(SNAP_ZONES) as SetupItem[];

export const TRAY: Record<SetupItem, THREE.Vector3> = {
  cell: new THREE.Vector3(-0.44, 0, 0.31),
  key: new THREE.Vector3(-0.31, 0, 0.31),
  amm: new THREE.Vector3(-0.17, 0, 0.31),
  r1: new THREE.Vector3(-0.04, 0, 0.31),
  rheostat: new THREE.Vector3(0.18, 0, 0.31),
  volt: new THREE.Vector3(0.42, 0, 0.31),
};

const up = (v: THREE.Vector3, p: readonly [number, number, number]) =>
  v.clone().add(new THREE.Vector3(p[0], p[1], p[2]));

/** Tops of the terminals, where the wires end (world). */
export const TERMINAL_POS: Record<TerminalId, THREE.Vector3> = {
  'cell.+': up(LAYOUT.cell, DRY_CELL.plus),
  'cell.-': up(LAYOUT.cell, DRY_CELL.minus),
  'key.a': up(LAYOUT.key, TAP_KEY.a),
  'key.b': up(LAYOUT.key, TAP_KEY.b),
  'amm.+': up(LAYOUT.amm, METER.plus),
  'amm.-': up(LAYOUT.amm, METER.minus),
  'r1.a': up(LAYOUT.r1, FIXED_R.a),
  'r1.b': up(LAYOUT.r1, FIXED_R.b),
  'rh.A': up(LAYOUT.rheostat, RHEOSTAT.A),
  'rh.B': up(LAYOUT.rheostat, RHEOSTAT.B),
  'rh.C': up(LAYOUT.rheostat, RHEOSTAT.C),
  'volt.+': up(LAYOUT.volt, METER.plus),
  'volt.-': up(LAYOUT.volt, METER.minus),
};

/** "What if…?" with two cells: the second stands behind the first, its terminals (world). */
export const SECOND_CELL = new THREE.Vector3(-0.32, 0, -0.27);
export const SECOND_CELL_POS = {
  'cell2.+': up(SECOND_CELL, DRY_CELL.plus),
  'cell2.-': up(SECOND_CELL, DRY_CELL.minus),
};

export const LAYOUT_RULES: LayoutRules = {
  touching: [],
  supports: {
    cell: 'bench',
    ['key']: 'bench', // (bracketed: not a text key)
    amm: 'bench',
    r1: 'bench',
    rheostat: 'bench',
    volt: 'bench',
  },
};
