/**
 * Run store for one attempt of sheet 22(i) or 22(ii): the optical bench simulation, the camera,
 * what stands on the bench, the card of the rough focal length, and whether the eye has been
 * moved to both sides since a pin last moved (no parallax is only seen by moving the eye).
 */
import { create } from 'zustand';
import { LensBench } from '../../sim/lensBench';
import { randomSeed } from '../../sim/rng';
import type { CameraPresetId } from './scene/cameras';
import { SETUP_ITEMS, type SetupItem } from './scene/layout';
import { LENS_AT, kindOf } from './content';

/** What the scene shows for a "What if…?" test (D94), whatever stage the practical is in. */
export interface WhatIfShown {
  /** the picture of this step */
  show: 'rough' | 'real' | 'virtual';
  /** the image stands on the bench */
  image: boolean;
  /** the camera is in the student's eye */
  eye: boolean;
  /** how far the card has come over the upper half of the lens (0 … 1) */
  half: number;
  /** the lens as drawn: thicker or thinner than usual, and a second one that comes to it (0 … 1) */
  thick: number;
  second: number;
  /** apparatus that this test does not need */
  gone: readonly SetupItem[];
  /** where the image usually is, and where it is found now, cm on the rule */
  usual: number;
  changed: number | null;
}

export interface RunState {
  seed: number;
  bench: LensBench;
  camera: CameraPresetId;
  placed: Record<SetupItem, boolean>;
  /** the card of the rough focal length, cm on the rule (null: not on the bench) */
  card: number | null;
  /** the eye has been to the left and to the right since a pin last moved */
  swung: { left: boolean; right: boolean };
  /** bumped by every action on the apparatus, so panels redraw at once */
  ver: number;
  /** a "What if…?" test has borrowed the bench */
  whatIf?: WhatIfShown;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number) => void;
}

function fresh(seed: number) {
  const bench = new LensBench({ seed, kind: kindOf() });
  bench.setLens(LENS_AT);
  return {
    seed,
    bench,
    camera: 'overview' as CameraPresetId,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, false])) as Record<SetupItem, boolean>,
    card: null,
    swung: { left: false, right: false },
    ver: 0,
  };
}

/** Redraw the panels after an action on the bench (its state is not in the store). */
export function touch(): void {
  useRun.setState((s) => ({ ver: s.ver + 1 }));
}

export const useRun = create<RunState>()((set) => ({
  ...fresh(randomSeed()),
  set: (p) => set(p),
  reset: (seed = randomSeed()) => set(fresh(seed)),
}));
