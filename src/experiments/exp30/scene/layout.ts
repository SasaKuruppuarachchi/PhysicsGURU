/** World layout of sheet 30 (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { CAL, CAL_HEIGHT } from '../../../apparatus/Calorimeter';
import { SUPPORTS } from '../../../apparatus/Ice';
import { thermometerLength } from '../../../apparatus/Thermometer';
import { DEW_THERMOMETER } from '../../../sim/dewProcedure';

/** The calorimeter with water (A) and the dry polished reference beside it (B). */
const A = new THREE.Vector3(0, 0, 0);
const B = new THREE.Vector3(-0.1, 0, 0);
const ON_SUPPORTS = SUPPORTS.height + 0.0005;

export const LAYOUT = {
  /** the supports item: two sets of cones, one under each calorimeter (origin under A) */
  supports: A.clone(),
  supportsB: B.clone().sub(A),
  calorimeter: A.clone().setY(ON_SUPPORTS),
  reference: B.clone().setY(ON_SUPPORTS),
  clampStand: new THREE.Vector3(0.1, 0, -0.06),
  iceBowl: new THREE.Vector3(-0.23, 0, 0.07),
  screen: new THREE.Vector3(-0.05, 0, 0.075),
  fan: new THREE.Vector3(0.3, 0, -0.04),
  beakerRest: new THREE.Vector3(0.14, 0.092, 0.16),
};

/** lip of the water beaker over the calorimeter */
export const BEAKER_POUR = new THREE.Vector3(
  0.022,
  LAYOUT.calorimeter.y + CAL_HEIGHT + 0.07,
  -0.012,
);

/** Thermometer bulb near the bottom when in the water; lifted out for the room readings. */
export const THERMO_IN = LAYOUT.calorimeter
  .clone()
  .add(new THREE.Vector3(CAL.thermoX, 0.012, 0.004));
export const THERMO_LIFT = 0.1;
export const CLAMP_Y = THERMO_IN.y + THERMO_LIFT + thermometerLength(DEW_THERMOMETER) - 0.07;

/** The piece's trip from the bowl to over the water. */
export const ICE_PATH = {
  bowl: LAYOUT.iceBowl.clone().add(new THREE.Vector3(0, 0.08, 0)),
  above: LAYOUT.calorimeter.clone().add(new THREE.Vector3(-0.008, CAL_HEIGHT + 0.03, 0.012)),
};

export const SNAP_ZONES = {
  supports: LAYOUT.supports,
  calorimeter: LAYOUT.calorimeter,
  reference: LAYOUT.reference,
  iceBowl: LAYOUT.iceBowl,
  screen: LAYOUT.screen,
} as const;
export type SetupItem = keyof typeof SNAP_ZONES;
export const SETUP_ITEMS = Object.keys(SNAP_ZONES) as SetupItem[];
/** Must be placed to go on; the others are asked about (practice) or optional. */
export const REQUIRED_ITEMS: readonly SetupItem[] = ['supports', 'calorimeter', 'iceBowl'];

export const TRAY: Record<SetupItem, THREE.Vector3> = {
  supports: new THREE.Vector3(0.0, 0, 0.3),
  calorimeter: new THREE.Vector3(0.16, 0, 0.3),
  reference: new THREE.Vector3(-0.07, 0, 0.32),
  iceBowl: new THREE.Vector3(-0.24, 0, 0.28),
  screen: new THREE.Vector3(0.05, 0, 0.42),
};

export const LAYOUT_RULES: LayoutRules = {
  touching: [
    ['clampStand', 'calThermo'], // the clamp holds the thermometer
    ['calorimeter', 'calThermo'], // the thermometer stands in the water
    ['calorimeter', 'supports'], // on the cones
    ['reference', 'supports'],
  ],
  supports: {
    supports: 'bench',
    calorimeter: ['supports', 'bench'],
    reference: ['supports', 'bench'],
    iceBowl: 'bench',
    screen: 'bench',
    fan: 'bench',
    clampStand: 'bench',
    calThermo: 'held',
    beaker: 'bench',
  },
};
