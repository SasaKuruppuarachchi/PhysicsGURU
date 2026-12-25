/**
 * Run store for one attempt of sheet 28: the simulation, time control, camera and the state of
 * the apparatus the student handles (riders, beaker, stirrer, the piece in the tongs).
 */
import { create } from 'zustand';
import { IceLab } from '../../sim/iceLab';
import { randomSeed } from '../../sim/rng';
import type { CameraPresetId } from './scene/cameras';
import { SETUP_ITEMS, type SetupItem } from './scene/layout';

export type Speed = 1 | 10 | 30 | 60;

/** The piece in the tongs: lifted from the bowl, on the paper, carried over the water, lowered. */
export interface HeldPiece {
  phase: 'none' | 'bowl' | 'paper' | 'above' | 'lowering';
  /** real seconds since this phase began */
  t: number;
  blotted: boolean;
  /** height above the water, m */
  height: number;
}

export const NO_PIECE: HeldPiece = { phase: 'none', t: 0, blotted: false, height: 0 };

export interface RunState {
  seed: number;
  lab: IceLab;
  speed: Speed;
  running: boolean;
  camera: CameraPresetId;
  /** zoomed thermometer reading view */
  zoom: boolean;
  /** eye height relative to the thread top in the reading view, m */
  eyeOffset: number;
  placed: Record<SetupItem, boolean>;
  calorimeterAt: 'supports' | 'balance';
  /** the thermometer is down in the water (else lifted into the air by the clamp) */
  thermoIn: boolean;
  riders: number[];
  pouring: boolean;
  stirUntil: number;
  held: HeldPiece;
  /** the lower button is held */
  lowering: boolean;
  splashCount: number;
  cut: { calorimeter: boolean };
  /** the "What if?" bench, which has no stages (D94): the cross-section, and the beaker pouring for
   * the picture only (its water is added by the test) */
  showInside: boolean;
  showPour: boolean;
  /** bumps ~10×/s so the HUD can re-render with fresh sim values */
  hudTick: number;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number) => void;
}

function fresh(seed: number) {
  return {
    seed,
    lab: new IceLab({ seed }),
    speed: 1 as Speed,
    running: true,
    camera: 'overview' as CameraPresetId,
    zoom: false,
    eyeOffset: 0,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, false])) as Record<SetupItem, boolean>,
    calorimeterAt: 'supports' as const,
    thermoIn: false,
    riders: [0, 0, 0, 0],
    pouring: false,
    stirUntil: -1,
    held: NO_PIECE,
    lowering: false,
    splashCount: 0,
    cut: { calorimeter: false },
    showInside: false,
    showPour: false,
    hudTick: 0,
  };
}

export const useRun = create<RunState>()((set) => ({
  ...fresh(randomSeed()),
  set: (p) => set(p),
  reset: (seed = randomSeed()) => set(fresh(seed)),
}));
