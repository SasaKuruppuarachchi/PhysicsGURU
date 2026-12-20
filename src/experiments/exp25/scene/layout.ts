/** World layout of sheet 25 (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { C_TOP } from '../../../apparatus/Manometer';
import { BATH_WATER_H } from '../../../apparatus/WaterBath';

/** the tripod's height (the burner fits under it), m */
export const BATH_TRIPOD_H = 0.18;
/** the constant-volume bulb's radius, m (about 60 cm³) */
export const BULB_R = 0.022;

export const LAYOUT = {
  /** the water bath: tripod and burner on the bench, beaker on the gauze */
  bath: new THREE.Vector3(-0.26, 0, -0.12),
  /** the heat screen between the bath and the manometer */
  screen: new THREE.Vector3(-0.12, 0, -0.12),
  manometer: new THREE.Vector3(0.06, 0, -0.14),
  barometer: new THREE.Vector3(0.3, 0, -0.2),
};

const up = (v: THREE.Vector3, x: number, y: number, z: number) =>
  v.clone().add(new THREE.Vector3(x, y, z));

/** the beaker's floor (world) */
export const BEAKER_BASE = up(LAYOUT.bath, 0, BATH_TRIPOD_H + 0.004, 0);
/** the bulb's centre, deep in the water, and lifted out of it before the set-up choice */
export const BULB_AT = up(BEAKER_BASE, -0.012, 0.032, 0.004);
export const BULB_LIFT = 0.16;
/** the refused "half in" choice: the bulb's centre at the water surface */
export const BULB_HALF_LIFT = BATH_WATER_H - (BULB_AT.y - BEAKER_BASE.y);
/** the top of the closed limb C, where the capillary ends (world) */
export const C_TOP_WORLD = LAYOUT.manometer.clone().add(C_TOP);
/** the thermometer's bulb in the water, beside the gas bulb */
export const THERMO_AT = up(BEAKER_BASE, 0.026, 0.03, -0.016);

export const SNAP_ZONES = {
  thermo: THERMO_AT,
  screen: LAYOUT.screen,
} as const;
export type PlaceItem = keyof typeof SNAP_ZONES;
export const PLACE_ITEMS = Object.keys(SNAP_ZONES) as PlaceItem[];
/** the set-up tasks that are choices, not placements: how deep the bulb goes, the set square */
export const CHOICE_ITEMS = ['bulb', 'vertical'] as const;
export type SetupItem = PlaceItem | (typeof CHOICE_ITEMS)[number];
export const SETUP_ITEMS: SetupItem[] = [...PLACE_ITEMS, ...CHOICE_ITEMS];

export const TRAY: Record<PlaceItem, THREE.Vector3> = {
  /** lying in the front row (it cannot stand on its bulb), the top towards +x */
  thermo: new THREE.Vector3(-0.4, 0, 0.16),
  screen: new THREE.Vector3(0.2, 0, 0.12),
};

/** The thermometer lies down about its bulb's edge in the tray. */
const THERMO_BULB_R = 0.0045;
export const TRAY_POSE: Partial<Record<PlaceItem, { turn: number; tilt: number; pivot: number }>> =
  { thermo: { turn: Math.PI, tilt: Math.PI / 2, pivot: THERMO_BULB_R } };

export const LAYOUT_RULES: LayoutRules = {
  touching: [
    ['bath', 'thermo'], // the thermometer stands in the beaker's water
    ['bath', 'bulb'], // the bulb is in the water
    ['bulb', 'manometer'], // the capillary ends in the top of C
  ],
  supports: {
    bath: 'bench',
    thermo: 'held',
    bulb: 'held',
    screen: 'bench',
    manometer: 'bench',
    barometer: 'bench',
  },
};
