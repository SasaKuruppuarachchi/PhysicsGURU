/**
 * Run store for one attempt of sheet 35: the potentiometer simulation, the camera, what stands on
 * the bench, the student's wires and the jockey in the hand.
 */
import { create } from 'zustand';
import { PotentiometerLab } from '../../sim/potLab';
import { randomSeed } from '../../sim/rng';
import { POT_PARAMS } from '../../sim/potParams';
import type { Wire } from '../../sim/wiring';
import type { CameraPresetId } from './scene/cameras';
import { SETUP_ITEMS, type SetupItem } from './scene/layout';
import type { TerminalId } from './wiring';

export interface RunState {
  seed: number;
  lab: PotentiometerLab;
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
  /** where the needle went on the last touch near each end of the wire (+1, −1, 0 = none yet) */
  endSides: { A: number; B: number };
  /** the graph method: the power pack instead of the accumulator, the box R₀ in the driver
   * circuit, and its plugs (pulled out) */
  pack: boolean;
  boxIn: boolean;
  r0Plugs: boolean[];
  /** "What if…?" has the bench (D94): the driver records nothing, the jockey is on the wire, the graph
   * has come this far along x */
  whatIf?: { far: number };
  hudTick: number;
  /** bumped by every action on the apparatus, so panels redraw at once */
  ver: number;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number) => void;
}

function fresh(seed: number) {
  return {
    seed,
    lab: new PotentiometerLab({ seed, kind: 'compare' }),
    running: true,
    camera: 'overview' as CameraPresetId,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, false])) as Record<SetupItem, boolean>,
    wires: [] as Wire[],
    wireFrom: null,
    diagram: false,
    holdFor: null,
    tapLeft: null,
    endSides: { A: 0, B: 0 },
    pack: false,
    boxIn: false,
    r0Plugs: POT_PARAMS.boxCoils.map(() => false),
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
