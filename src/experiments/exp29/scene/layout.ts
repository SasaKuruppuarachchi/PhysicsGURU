/** World layout of sheet 29 (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { CAL, CAL_HEIGHT } from '../../../apparatus/Calorimeter';
import { BALANCE } from '../../../apparatus/Balance';
import { SUPPORTS } from '../../../apparatus/Ice';
import { GEN } from '../../../apparatus/SteamGenerator';
import { ICE_BOX, JACKET, TRAP } from '../../../apparatus/SteamTrap';

/** the small calorimeter is the shared can at this scale (sheet: "කුඩා කැලරිමීටරය") */
export const CAL_SCALE = 0.8;
export const SMALL_CAL_HEIGHT = CAL_HEIGHT * CAL_SCALE;

export const LAYOUT = {
  generator: new THREE.Vector3(-0.3, 0, -0.12),
  screen: new THREE.Vector3(-0.17, 0, -0.06),
  jacket: new THREE.Vector3(0, 0, 0),
  trapStand: new THREE.Vector3(-0.05, 0, -0.13),
  // the ice box clear of the balance pan (it reached 2.6 cm into it: D61)
  iceBox: new THREE.Vector3(0.13, 0, 0.03),
  balance: new THREE.Vector3(0.4, 0, 0.04),
  bench: new THREE.Vector3(0.1, 0, 0.18),
  // the beaker's origin is its lip (src/apparatus/Beaker.tsx)
  beakerRest: new THREE.Vector3(0.2, 0.092, 0.22),
};

const up = (v: THREE.Vector3, x: number, y: number, z: number) =>
  v.clone().add(new THREE.Vector3(x, y, z));

/** where the wedges stand, and the calorimeter on them, in the jacket */
export const SUPPORTS_AT = up(LAYOUT.jacket, 0, JACKET.floor, 0);
export const CAL_IN_JACKET = up(SUPPORTS_AT, 0, SUPPORTS.height + 0.0005, 0);
export const CAL_IN_ICE = up(LAYOUT.iceBox, 0, ICE_BOX.floor, 0);
export const CAL_ON_BENCH = LAYOUT.bench.clone();
export const CAL_ON_BALANCE = LAYOUT.balance
  .clone()
  .add(BALANCE.pan)
  .add(new THREE.Vector3(0, 0.003, 0));

/** the thermometer stands in the calorimeter (calorimeter-local, before the scale) */
export const THERMO_LOCAL = new THREE.Vector3(CAL.thermoX * CAL_SCALE, 0.006, 0.004);
/** while the calorimeter is weighed the thermometer lies on the bench */
export const THERMO_REST = up(LAYOUT.balance, -0.12, 0.004, 0.13);

/** the jet's vertical part (world x, z): between the thermometer and the stirrer rod */
export const JET_XZ = new THREE.Vector2(LAYOUT.jacket.x - 0.008, LAYOUT.jacket.z + 0.007);

/** the water surface of the calorimeter in the jacket, world y, for a water level (m) */
export function surfaceInJacket(level: number): number {
  return CAL_IN_JACKET.y + (CAL.bottom + level) * CAL_SCALE;
}

/** the generator's steam outlet, and where the glass delivery tube ends over the jacket */
export const GEN_OUTLET = up(LAYOUT.generator, GEN.outletX, GEN.top + 0.012, 0);
export const TUBE_HIGH_Y = GEN.top + 0.07;
export const TUBE_END = new THREE.Vector3(
  LAYOUT.jacket.x - 0.008 + TRAP.dx - 0.03,
  TUBE_HIGH_Y,
  LAYOUT.jacket.z,
);
/** the delivery tube: up from the outlet, over the screen, then forward to above the trap */
export const TUBE_POINTS = [
  GEN_OUTLET,
  new THREE.Vector3(GEN_OUTLET.x, TUBE_HIGH_Y, GEN_OUTLET.z),
  new THREE.Vector3(TUBE_END.x, TUBE_HIGH_Y, GEN_OUTLET.z),
  TUBE_END,
];
/** the trap stand's arm reaches from its rod to the trap */
export const TRAP_ARM = LAYOUT.jacket.z + 0.007 + TRAP.dz - LAYOUT.trapStand.z;

/** Placed in the set-up stage (the jacket before its wedges). */
export const SNAP_ZONES = {
  screen: LAYOUT.screen,
  jacket: LAYOUT.jacket,
  supports: SUPPORTS_AT,
} as const;
export type SetupItem = keyof typeof SNAP_ZONES;
export const SETUP_ITEMS = Object.keys(SNAP_ZONES) as SetupItem[];

/** Where unplaced items wait at the front of the bench. */
export const TRAY: Record<SetupItem, THREE.Vector3> = {
  screen: new THREE.Vector3(-0.2, 0, 0.22),
  jacket: new THREE.Vector3(-0.04, 0, 0.26),
  supports: new THREE.Vector3(0.04, 0, 0.3),
};

/**
 * What touches what, and what rests on what (checked on the real meshes by the e2e layout test
 * through ?debug=1 window.__pgLayout). Add a pair only for real contact, with the reason.
 */
export const LAYOUT_RULES: LayoutRules = {
  touching: [
    ['calorimeter', 'calThermo'], // the thermometer stands in the calorimeter's water
    ['calorimeter', 'supports'], // the calorimeter rests on the wedges
    ['jacket', 'supports'], // the wedges stand on the jacket's floor
    ['jacket', 'calorimeter'], // the calorimeter stands inside the jacket
    ['jacket', 'calThermo'], // its thermometer, in the calorimeter, is inside the jacket too
    ['calorimeter', 'trap'], // the jet's tip goes down into the calorimeter
    ['jacket', 'trap'], // the jet goes down into the jacket
    ['trapStand', 'trap'], // the clamp holds the trap
    ['generator', 'genTube'], // the tubes go through the generator's stopper
    ['genTube', 'trap'], // the delivery tube joins the trap
    ['iceBox', 'calorimeter'], // cooling: the calorimeter stands in the ice container
    ['balance', 'balancePan'], // the pan's stem slides into the base
  ],
  supports: {
    screen: 'bench',
    jacket: 'bench',
    supports: ['jacket', 'bench'],
    calorimeter: ['supports', 'bench', 'balancePan', 'iceBox'],
    calThermo: 'held',
    generator: 'bench',
    genTube: 'held',
    trap: 'held',
    trapStand: 'bench',
    iceBox: 'bench',
    balancePan: 'held',
    balance: 'bench',
    beaker: 'bench',
  },
};
