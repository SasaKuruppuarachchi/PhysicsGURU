/** World layout of sheet 31 (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { BALANCE } from '../../../apparatus/Balance';
import { BEAKER_R } from '../../../apparatus/Beaker';
import { GEN } from '../../../apparatus/SteamGenerator';
import { SEARLE, TANK } from '../../../apparatus/Searle';

export const LAYOUT = {
  generator: new THREE.Vector3(-0.42, 0, -0.1),
  searle: new THREE.Vector3(0, 0, -0.06),
  tank: new THREE.Vector3(0.24, 0, -0.1),
  balance: new THREE.Vector3(0.36, 0, 0.16),
  // the beaker's origin is its lip, 0.09 m above its floor (src/apparatus/Beaker.tsx), drawn at
  // BEAKER_SCALE: its floor on the bench
  beaker: new THREE.Vector3(0.0, 0.09 * 1.3, 0.12),
  callipers: new THREE.Vector3(-0.2, 0, 0.2),
};

/** the shared beaker drawn 1.3× (about 540 mL: two minutes' water) */
export const BEAKER_SCALE = 1.3;
/** water that fills it to its top mark, kg */
export const BEAKER_FULL = 0.46;

const up = (v: THREE.Vector3, x: number, y: number, z: number) =>
  v.clone().add(new THREE.Vector3(x, y, z));

/** the coil's inlet tee (T₄), world */
export const INLET = up(LAYOUT.searle, SEARLE.t4x + 0.05, SEARLE.teeTop - 0.012, 0);
/** the tank's floor for a head h of its level over the inlet */
export function tankFloorY(head: number): number {
  return INLET.y + head - TANK.level;
}
/** the outlet hose: over the beaker while collecting, else into the drain at the front */
export const HOSE_OVER_BEAKER = up(LAYOUT.beaker, 0, 0.03, 0);
export const HOSE_DRAIN = up(LAYOUT.searle, 0.0, 0.06, 0.13);
export const BEAKER_ON_BALANCE = LAYOUT.balance
  .clone()
  .add(BALANCE.pan)
  // the origin is the pouring lip, one radius to the side of the beaker's middle (Beaker.tsx):
  // the middle stands on the pan's middle (it stood 4 cm off: teen tester round 12)
  .add(new THREE.Vector3(-BEAKER_R * BEAKER_SCALE, 0.092 * BEAKER_SCALE + 0.003, 0));

/** the generator's steam outlet, and the glass tube over to the chamber's inlet */
export const GEN_OUTLET = up(LAYOUT.generator, GEN.outletX, GEN.top + 0.012, 0);
const CHAMBER_IN = up(
  LAYOUT.searle,
  SEARLE.chamber.x0 + 0.015,
  SEARLE.rodY + SEARLE.chamber.r + 0.04,
  0,
);
export const TUBE_HIGH_Y = GEN.top + 0.06;
export const TUBE_POINTS = [
  GEN_OUTLET,
  new THREE.Vector3(GEN_OUTLET.x, TUBE_HIGH_Y, GEN_OUTLET.z),
  new THREE.Vector3(CHAMBER_IN.x, TUBE_HIGH_Y, GEN_OUTLET.z),
  new THREE.Vector3(CHAMBER_IN.x, TUBE_HIGH_Y, CHAMBER_IN.z),
  CHAMBER_IN,
];

/** where the four thermometers' bulbs are (world), for the holes in the rod and the tees */
export function thermoAt(id: 't1' | 't2' | 't3' | 't4', spacing: number): THREE.Vector3 {
  const s = LAYOUT.searle;
  const rodTop = SEARLE.rodY + SEARLE.rodR - 0.008;
  if (id === 't1') return up(s, SEARLE.t1x, rodTop, 0);
  if (id === 't2') return up(s, SEARLE.t1x + spacing, rodTop, 0);
  return up(s, id === 't3' ? SEARLE.t3x : SEARLE.t4x, SEARLE.teeTop - 0.02, 0);
}

/** Set-up actions, in the sheet's order (note 7: the tank and the beaker before the steam). */
export const SETUP_ITEMS = ['tank', 'beaker', 'mercury', 'thermo12', 'thermo34'] as const;
export type SetupItem = (typeof SETUP_ITEMS)[number];

/**
 * What touches what, and what rests on what (checked on the real meshes by the e2e layout test
 * through ?debug=1 window.__pgLayout). Add a pair only for real contact, with the reason.
 */
export const LAYOUT_RULES: LayoutRules = {
  touching: [
    ['generator', 'genTube'], // the tubes go through the generator's stopper
    ['genTube', 'searle'], // the steam tube joins the chamber's inlet
    ['searle', 'thermo'], // the thermometers stand in the rod's holes and the coil's tees
    ['searle', 'hoses'], // the hoses join the coil's tees
    ['tank', 'hoses'], // the feed hose joins the tank's pipe
    ['tank', 'tankStand'], // the clamp holds the tank
    ['balance', 'balancePan'], // the pan's stem slides into the base
    ['beaker', 'balancePan'], // weighing: the beaker stands on the pan
  ],
  supports: {
    generator: 'bench',
    genTube: 'held',
    searle: 'bench',
    thermo: 'held',
    hoses: 'held',
    tank: 'held',
    tankStand: 'bench',
    balance: 'bench',
    balancePan: 'held',
    beaker: ['bench', 'balancePan'],
    callipers: 'bench',
  },
};
