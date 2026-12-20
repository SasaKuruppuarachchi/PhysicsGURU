/** World layout of sheet 27 (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { CAL, CAL_HEIGHT } from '../../../apparatus/Calorimeter';
import { BALANCE } from '../../../apparatus/Balance';

/** the calorimeter hangs with its bottom this high above the bench */
export const HANG_Y = 0.11;
/** the two stands' clamps, where the threads are tied */
export const STAND_X = 0.17;
export const STAND_Z = -0.03;
export const CLAMP_Y = HANG_Y + CAL_HEIGHT + 0.085;
export const ARM = STAND_X - CAL.innerRadius - 0.012;

export const LAYOUT = {
  stands: new THREE.Vector3(0, 0, STAND_Z),
  calorimeter: new THREE.Vector3(0, HANG_Y, 0),
  fan: new THREE.Vector3(-0.34, 0, 0),
  balance: new THREE.Vector3(0.4, 0, 0.06),
  waterBeaker: new THREE.Vector3(0.15, 0.092, 0.17),
  oilBeaker: new THREE.Vector3(0.23, 0.092, 0.17),
};

/** lip of a beaker over the calorimeter, clear of the thermometer and stirrer */
export const BEAKER_POUR = new THREE.Vector3(0.022, HANG_Y + CAL_HEIGHT + 0.07, -0.012);

export const CAL_ON_BALANCE = LAYOUT.balance
  .clone()
  .add(BALANCE.pan)
  .add(new THREE.Vector3(0, 0.003, 0));

/** Thermometer bulb in the middle of the contents; lifted into the air for θ′ and θ″. */
export const THERMO_IN = LAYOUT.calorimeter
  .clone()
  .add(new THREE.Vector3(CAL.thermoX, 0.02, 0.004));
export const THERMO_LIFT = 0.12;

/** The threads: from each clamp (its pad is 2 cm behind the stand's base) down to the rim. */
export const THREADS: readonly [THREE.Vector3, THREE.Vector3][] = [-1, 1].map((side) => [
  new THREE.Vector3(side * (STAND_X - ARM), CLAMP_Y, STAND_Z - 0.02),
  new THREE.Vector3(side * (CAL.innerRadius + 0.002), HANG_Y + CAL_HEIGHT - 0.004, 0),
]) as [THREE.Vector3, THREE.Vector3][];

/** Snap zones for the set-up stage. */
export const SNAP_ZONES = {
  stands: LAYOUT.stands,
  calorimeter: LAYOUT.calorimeter,
  fan: LAYOUT.fan,
} as const;
export type SetupItem = keyof typeof SNAP_ZONES;
export const SETUP_ITEMS = Object.keys(SNAP_ZONES) as SetupItem[];

/** Where unplaced items wait at the front of the bench. */
export const TRAY: Record<SetupItem, THREE.Vector3> = {
  // the stands' boxes reach in to their arms' tips, so the calorimeter waits outside them
  stands: new THREE.Vector3(-0.02, 0, 0.3),
  calorimeter: new THREE.Vector3(0.25, 0, 0.3),
  fan: new THREE.Vector3(-0.34, 0, 0.27),
};

/**
 * What touches what, and what rests on what (checked on the real meshes by the e2e layout test
 * through ?debug=1 window.__pgLayout). Add a pair only for real contact, with the reason.
 */
export const LAYOUT_RULES: LayoutRules = {
  touching: [
    ['calorimeter', 'calThermo'], // the thermometer stands in the calorimeter through the lid
    ['balance', 'balancePan'], // the pan's stem slides into the base
  ],
  supports: {
    stands: 'bench',
    calorimeter: ['held', 'balancePan'],
    fan: 'bench',
    balancePan: 'held',
    calThermo: 'held',
    balance: 'bench',
    waterBeaker: 'bench',
    oilBeaker: 'bench',
  },
};
