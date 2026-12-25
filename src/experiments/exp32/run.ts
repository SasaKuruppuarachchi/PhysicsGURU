/**
 * Run store for one attempt of sheet 32: the cell-and-meters simulation, the camera, what stands
 * on the bench, the student's wires, and the needles as last seen with the key down.
 */
import { create } from 'zustand';
import { ViLab } from '../../sim/viLab';
import { randomSeed } from '../../sim/rng';
import type { Wire } from '../../sim/wiring';
import type { CameraPresetId } from './scene/cameras';
import { SETUP_ITEMS, type SetupItem } from './scene/layout';
import type { TerminalId } from './wiring';
import type { Seen } from './game';

export interface RunState {
  seed: number;
  lab: ViLab;
  running: boolean;
  camera: CameraPresetId;
  placed: Record<SetupItem, boolean>;
  wires: Wire[];
  /** the first terminal of a wire being made */
  wireFrom: TerminalId | null;
  /** the wiring step shows the finished circuit diagram instead of the board */
  diagram: boolean;
  /** the needles at the last moment the key was down long enough to settle (null: not yet) */
  seen: Seen | null;
  /** meters seen reading backwards, until their leads are swapped */
  backwards: ('amm' | 'volt')[];
  /** the longest press of the key for this point, s */
  pressS: number;
  /** "What if…?" has the bench (D94): the driver records nothing, and a second cell may stand on it */
  whatIf?: { secondCell: boolean };
  hudTick: number;
  /** bumped by every action on the apparatus, so panels redraw at once */
  ver: number;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number) => void;
}

function fresh(seed: number) {
  return {
    seed,
    lab: new ViLab({ seed }),
    running: true,
    camera: 'overview' as CameraPresetId,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, false])) as Record<SetupItem, boolean>,
    wires: [] as Wire[],
    wireFrom: null,
    diagram: false,
    seen: null,
    backwards: [] as ('amm' | 'volt')[],
    pressS: 0,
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
