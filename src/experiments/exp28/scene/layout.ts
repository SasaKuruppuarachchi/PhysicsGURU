/** World layout of sheet 28 (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { CAL, CAL_HEIGHT } from '../../../apparatus/Calorimeter';
import { BALANCE } from '../../../apparatus/Balance';
import { ICE_BOWL, SUPPORTS } from '../../../apparatus/Ice';
import { thermometerLength } from '../../../apparatus/Thermometer';
import { CALORIMETER_THERMOMETER } from '../../../sim/instruments';

export const LAYOUT = {
  supports: new THREE.Vector3(0, 0, 0),
  calorimeter: new THREE.Vector3(0, SUPPORTS.height + 0.0005, 0),
  balance: new THREE.Vector3(0.36, 0, 0.02),
  clampStand: new THREE.Vector3(0.1, 0, -0.06),
  iceBowl: new THREE.Vector3(-0.17, 0, 0.05),
  paper: new THREE.Vector3(-0.1, 0, 0.16),
  beakerRest: new THREE.Vector3(0.12, 0.092, 0.17),
};

/** lip of the warm-water beaker over the calorimeter, clear of the thermometer and stirrer */
export const BEAKER_POUR = new THREE.Vector3(
  0.022,
  LAYOUT.calorimeter.y + CAL_HEIGHT + 0.07,
  -0.012,
);

export const CAL_ON_BALANCE = LAYOUT.balance
  .clone()
  .add(BALANCE.pan)
  .add(new THREE.Vector3(0, 0.003, 0));

/** Thermometer bulb near the bottom when in the water; lifted out (room reading, weighing). */
export const THERMO_IN = LAYOUT.calorimeter
  .clone()
  .add(new THREE.Vector3(CAL.thermoX, 0.012, 0.004));
export const THERMO_LIFT = 0.1;
export const CLAMP_Y =
  THERMO_IN.y + THERMO_LIFT + thermometerLength(CALORIMETER_THERMOMETER) - 0.07;

/** The held piece's path: over the bowl, on the paper, over the water (between the thermometer
 * and the stirrer rod). */
export const ICE_PATH = {
  bowl: LAYOUT.iceBowl.clone().add(new THREE.Vector3(0, ICE_BOWL.height + 0.02, 0)),
  paper: LAYOUT.paper.clone().add(new THREE.Vector3(0.01, 0.008, 0)),
  above: LAYOUT.calorimeter.clone().add(new THREE.Vector3(-0.008, CAL_HEIGHT + 0.06, 0.012)),
};

/** Snap zones for the set-up stage. */
export const SNAP_ZONES = {
  supports: LAYOUT.supports,
  calorimeter: LAYOUT.calorimeter,
  iceBowl: LAYOUT.iceBowl,
  paper: LAYOUT.paper,
} as const;
export type SetupItem = keyof typeof SNAP_ZONES;
export const SETUP_ITEMS = Object.keys(SNAP_ZONES) as SetupItem[];

/** Where unplaced items wait at the front of the bench. */
export const TRAY: Record<SetupItem, THREE.Vector3> = {
  supports: new THREE.Vector3(0.03, 0, 0.29),
  calorimeter: new THREE.Vector3(0.14, 0, 0.3),
  iceBowl: new THREE.Vector3(-0.25, 0, 0.27),
  paper: new THREE.Vector3(-0.12, 0, 0.3),
};

/**
 * What touches what, and what rests on what (checked on the real meshes by the e2e layout test
 * through ?debug=1 window.__pgLayout). Add a pair only for real contact, with the reason.
 */
export const LAYOUT_RULES: LayoutRules = {
  touching: [
    ['clampStand', 'calThermo'], // the clamp holds the thermometer
    ['calorimeter', 'calThermo'], // the thermometer stands in the calorimeter's water
    ['calorimeter', 'supports'], // the calorimeter rests on the cones
    ['balance', 'balancePan'], // the pan's stem slides into the base
  ],
  supports: {
    supports: 'bench',
    calorimeter: ['supports', 'bench', 'balancePan'],
    iceBowl: 'bench',
    paper: 'bench',
    balancePan: 'held',
    clampStand: 'bench',
    calThermo: 'held',
    balance: 'bench',
    beaker: 'bench',
  },
};
