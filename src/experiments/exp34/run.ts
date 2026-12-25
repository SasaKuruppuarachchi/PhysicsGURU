/**
 * Run store for one attempt of sheet 34: the bridge-and-bath simulation, the time speed, the
 * camera, what stands on the bench, the student's wires and the jockey in the hand.
 */
import { create } from 'zustand';
import { AlphaLab } from '../../sim/alphaLab';
import { randomSeed } from '../../sim/rng';
import type { Wire } from '../../sim/wiring';
import type { CameraPresetId } from './scene/cameras';
import { SETUP_ITEMS, type SetupItem } from './scene/layout';
import type { TerminalId } from './wiring';

/** how many times faster than real time the lab runs (only while waiting on the bath) */
export type Speed = 1 | 10 | 30 | 60;

/** The bench as "What if…?" (D94) shows it, outside every stage: the jockey is on the wire. */
export interface WhatIfBench {
  /** the leads to the coil are very long */
  longLeads: boolean;
  /** the camera stays with the jockey and the galvanometer */
  follow: boolean;
  /** the last temperature read so far, °C */
  theta: number;
  /** the lab's next step, instead of its plain one */
  step?: () => void;
}

export interface RunState {
  seed: number;
  lab: AlphaLab;
  running: boolean;
  speed: Speed;
  /** this point's bath has been above its temperature (a falling point starts from above) */
  wentAbove: boolean;
  /** the student keeps stirring (always so at fast-forward) */
  stirOn: boolean;
  camera: CameraPresetId;
  placed: Record<SetupItem, boolean>;
  wires: Wire[];
  /** the first terminal of a wire being made */
  wireFrom: TerminalId | null;
  /** the wiring step shows the finished circuit diagram instead of the board */
  diagram: boolean;
  /** the jockey is held down on the wire by the student (real seconds since it went down) */
  holdFor: number | null;
  /** a tap: lift the jockey when this many real seconds are left */
  tapLeft: number | null;
  /** zoomed scale under the jockey */
  scaleZoom: boolean;
  hudTick: number;
  /** bumped by every action on the apparatus, so panels redraw at once */
  ver: number;
  whatIf?: WhatIfBench;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number) => void;
}

function fresh(seed: number) {
  return {
    seed,
    lab: new AlphaLab({ seed }),
    running: true,
    speed: 1 as Speed,
    wentAbove: false,
    stirOn: false,
    camera: 'overview' as CameraPresetId,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, false])) as Record<SetupItem, boolean>,
    wires: [] as Wire[],
    wireFrom: null,
    diagram: false,
    holdFor: null,
    tapLeft: null,
    scaleZoom: false,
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
