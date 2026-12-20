/** World layout of sheets 22(i)/(ii) (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { benchX } from '../../../apparatus/OpticalBench';
import { LENS_AT, MIRROR_X, SCREEN_AT } from '../content';

/** Where each item stands when it is first placed, cm on the rule. */
export const START_CM = {
  lens: LENS_AT,
  screen: SCREEN_AT,
  object: 80,
  search: 22,
  mirror: LENS_AT - MIRROR_X,
} as const;

const onRule = (cm: number) => new THREE.Vector3(benchX(cm), 0, 0);

export const SNAP_ZONES = {
  lens: onRule(START_CM.lens),
  screen: onRule(START_CM.screen),
  object: onRule(START_CM.object),
  search: onRule(START_CM.search),
  mirror: onRule(START_CM.mirror),
} as const;
export type SetupItem = keyof typeof SNAP_ZONES;
export const SETUP_ITEMS = Object.keys(SNAP_ZONES) as SetupItem[];

export const TRAY: Record<SetupItem, THREE.Vector3> = {
  lens: new THREE.Vector3(-0.3, 0, 0.22),
  screen: new THREE.Vector3(0.36, 0, 0.24),
  object: new THREE.Vector3(0.08, 0, 0.22),
  search: new THREE.Vector3(-0.12, 0, 0.22),
  mirror: new THREE.Vector3(-0.46, 0, 0.22),
};

export const LAYOUT_RULES: LayoutRules = {
  touching: [],
  supports: {
    rule: 'bench',
    lens: 'rule',
    screen: 'rule',
    object: 'rule',
    search: 'rule',
    mirror: 'rule',
    card: 'rule',
  },
};
