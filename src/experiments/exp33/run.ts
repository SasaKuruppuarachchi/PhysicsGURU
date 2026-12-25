/**
 * Run store for one attempt of sheet 33: the bridge simulation, the camera, what stands on the
 * bench, the student's wires and the jockey in the hand.
 */
import { create } from 'zustand';
import { MetreBridgeLab } from '../../sim/bridgeLab';
import { randomSeed } from '../../sim/rng';
import type { Wire } from '../../sim/wiring';
import type { CameraPresetId } from './scene/cameras';
import { SETUP_ITEMS, type SetupItem } from './scene/layout';
import type { TerminalId } from './wiring';

/** The bench as "What if…?" (D94) shows it, outside every stage: the jockey is on the wire. */
export interface WhatIfBench {
  /** equal cells in series */
  cells: 1 | 2;
  /** the box in the right gap, the unknown in the left */
  swapped: boolean;
  /** the camera stays with the jockey and the galvanometer */
  follow: boolean;
  /** the farthest place touched so far, cm */
  reached: number;
}

export interface RunState {
  seed: number;
  lab: MetreBridgeLab;
  running: boolean;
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
    lab: new MetreBridgeLab({ seed }),
    running: true,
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
