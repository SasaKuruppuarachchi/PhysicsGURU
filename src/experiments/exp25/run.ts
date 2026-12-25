/**
 * Run store for one attempt of sheet 25: the bath-and-gas simulation, the time speed, the
 * camera, what stands on the bench and the zoomed views (the manometer's levels, the barometer).
 */
import { create } from 'zustand';
import { GasLab } from '../../sim/gasLab';
import { randomSeed } from '../../sim/rng';
import type { CameraPresetId } from './scene/cameras';
import { SETUP_ITEMS, type SetupItem } from './scene/layout';

/** how many times faster than real time the lab runs (only while waiting on the bath) */
export type Speed = 1 | 10 | 30 | 60;

export interface RunState {
  seed: number;
  lab: GasLab;
  running: boolean;
  speed: Speed;
  /** this point's bath has been above its temperature (a falling point starts from above) */
  wentAbove: boolean;
  /** lab seconds the bath has been held at this point's temperature (near and steady) */
  heldS: number;
  /** the student keeps stirring (always so at fast-forward) */
  stirOn: boolean;
  camera: CameraPresetId;
  placed: Record<SetupItem, boolean>;
  /** the zoomed view open over the scene */
  zoom: 'levels' | 'baro' | 'thermo' | null;
  /** the "What if?" bench (D94), which has no stages: the bulb half out of the water, or larger */
  bulbHalf: boolean;
  bulbScale: number;
  hudTick: number;
  /** bumped by every action on the apparatus, so panels redraw at once */
  ver: number;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number) => void;
}

function fresh(seed: number) {
  return {
    seed,
    lab: new GasLab({ seed }),
    running: true,
    speed: 1 as Speed,
    wentAbove: false,
    heldS: 0,
    stirOn: false,
    camera: 'overview' as CameraPresetId,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, false])) as Record<SetupItem, boolean>,
    zoom: null,
    bulbHalf: false,
    bulbScale: 1,
    hudTick: 0,
    ver: 0,
  };
}

/** Redraw the panels after an action on the lab (its state is not in the store). */
export function touch(): void {
  useRun.setState((s) => ({ ver: s.ver + 1 }));
}

export const useRun = create<RunState>()((set) => ({
  ...fresh(randomSeed()),
  set: (p) => set(p),
  reset: (seed = randomSeed()) => set(fresh(seed)),
}));
