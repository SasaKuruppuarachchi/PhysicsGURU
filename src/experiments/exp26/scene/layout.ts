/** World layout of Experiment 26 (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { chuteOutlet, HEATER } from '../../../apparatus/Heater';
import { CAL, CAL_HEIGHT } from '../../../apparatus/Calorimeter';
import { BALANCE } from '../../../apparatus/Balance';
import { thermometerLength } from '../../../apparatus/Thermometer';
import { CALORIMETER_THERMOMETER, STEAM_THERMOMETER } from '../../../sim/instruments';

export const HEATER_TRIPOD_H = 0.18;
export const CAL_TRIPOD_H = 0.06;

export const LAYOUT = {
  heaterTripod: new THREE.Vector3(-0.27, 0, 0),
  heater: new THREE.Vector3(-0.27, HEATER_TRIPOD_H + 0.003, 0),
  burner: new THREE.Vector3(-0.27, 0, 0),
  screen: new THREE.Vector3(-0.115, 0, 0),
  calTripod: new THREE.Vector3(0, 0, 0),
  calorimeterStand: new THREE.Vector3(0, CAL_TRIPOD_H + 0.0015, 0),
  balance: new THREE.Vector3(0.38, 0, 0.02),
  // right of the beaker (radius 3.2 cm), clear of it and of the balance pan
  stopwatch: new THREE.Vector3(0.23, 0.0412, 0.2), // its stand on the bench (layout check)
  beakerRest: new THREE.Vector3(0.12, 0.092, 0.17),
  // lip over the inside of the calorimeter (inner radius 3.1 cm), clear of the thermometer
  // (x 1.3 cm) and the stirrer (x −1.7 cm): the stream lands in the water, not beside the wall
  beakerPour: new THREE.Vector3(0.022, CAL_TRIPOD_H + CAL_HEIGHT + 0.07, -0.012),
  clampStand: new THREE.Vector3(0.1, 0, -0.06),
};

/** Calorimeter position on the balance pan. */
export const CAL_ON_BALANCE = LAYOUT.balance
  .clone()
  .add(BALANCE.pan)
  .add(new THREE.Vector3(0, 0.003, 0));

export const CHUTE_OUTLET_WORLD = LAYOUT.heater.clone().add(chuteOutlet());

/** Steam thermometer: through the heater's top cork, bulb among the pieces. */
export const STEAM_THERMO_POS = LAYOUT.heater
  .clone()
  .add(new THREE.Vector3(0, HEATER.thermoBulbY, 0));

/** Calorimeter thermometer: held by the clamp, bulb near the calorimeter bottom (when it is on its stand). */
export const CAL_THERMO_POS = LAYOUT.calorimeterStand
  .clone()
  .add(new THREE.Vector3(CAL.thermoX, 0.012, 0.004));

export const CLAMP_Y = CAL_THERMO_POS.y + thermometerLength(CALORIMETER_THERMOMETER) - 0.07;

export const STEAM_THERMO_LENGTH = thermometerLength(STEAM_THERMOMETER);

/** Snap zones for the set-up stage (tap-to-place targets). */
export const SNAP_ZONES = {
  heaterTripod: LAYOUT.heaterTripod,
  burner: LAYOUT.burner,
  heater: LAYOUT.heater,
  screen: LAYOUT.screen,
  calTripod: LAYOUT.calTripod,
  calorimeter: LAYOUT.calorimeterStand,
} as const;
export type SetupItem = keyof typeof SNAP_ZONES;
export const SETUP_ITEMS = Object.keys(SNAP_ZONES) as SetupItem[];

/** Where unplaced items wait at the front of the bench. */
export const TRAY: Record<SetupItem, THREE.Vector3> = {
  heaterTripod: new THREE.Vector3(-0.42, 0, 0.24),
  burner: new THREE.Vector3(-0.24, 0, 0.27),
  // in the gap between the screen and calorimeter-tripod zones: its chute points back along it
  heater: new THREE.Vector3(-0.072, 0, 0.26),
  screen: new THREE.Vector3(0.08, 0, 0.27),
  // forward of the stopwatch (they overlapped)
  calTripod: new THREE.Vector3(0.22, 0, 0.3),
  calorimeter: new THREE.Vector3(0.34, 0, 0.27),
};

/**
 * Items that wait in the tray in another pose (turned by `turn` about y, then tilted by `tilt`
 * about the base edge at x = -pivot). The heater's chute reaches below its base: standing upright
 * on the bench it went through the bench top, so in the tray it leans on its chute tip.
 */
export const TRAY_POSE: Partial<Record<SetupItem, { turn: number; tilt: number; pivot: number }>> =
  {
    heater: {
      turn: Math.PI / 2,
      tilt: Math.atan2(-chuteOutlet().y + 0.012 + 0.006, chuteOutlet().x + HEATER.radius),
      pivot: HEATER.radius,
    },
  };

/**
 * What touches what, and what rests on what (checked on the real meshes by the e2e layout test
 * through ?debug=1 window.__pgLayout). Add a pair only for real contact, with the reason.
 */
export const LAYOUT_RULES: LayoutRules = {
  touching: [
    ['clampStand', 'calThermo'], // the clamp holds the thermometer
    ['calorimeter', 'calThermo'], // the thermometer stands in the calorimeter's water
    ['balance', 'balancePan'], // the pan's stem slides into the base
  ],
  supports: {
    heaterTripod: 'bench',
    burner: 'bench',
    heater: ['heaterTripod', 'bench'],
    screen: 'bench',
    calTripod: 'bench',
    calorimeter: ['calTripod', 'bench', 'balancePan'],
    balancePan: 'held', // hangs on the beams
    clampStand: 'bench',
    calThermo: 'held',
    balance: 'bench',
    stopwatch: 'bench',
    beaker: 'bench',
  },
};
