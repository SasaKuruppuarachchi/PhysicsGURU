/**
 * Run store for one attempt of sheet 31: the simulation, time control, camera and the state of
 * the apparatus the student handles (what is set up, where the beaker is, the balance's riders,
 * the tool for d). The flame, the flow and the tank's head live in the simulation.
 */
import { create } from 'zustand';
import { SearleLab } from '../../sim/searleLab';
import { randomSeed } from '../../sim/rng';
import type { CameraPresetId } from './scene/cameras';
import { SETUP_ITEMS, type SetupItem } from './scene/layout';

export type Speed = 1 | 10 | 30 | 60;

/** Where the beaker is: under the coil's outlet, or on the balance. */
export type BeakerAt = 'outlet' | 'balance';

export interface RunState {
  seed: number;
  lab: SearleLab;
  speed: Speed;
  running: boolean;
  camera: CameraPresetId;
  placed: Record<SetupItem, boolean>;
  beakerAt: BeakerAt;
  riders: number[];
  /** where the callipers are on the rod (index into CONFIG.diameterAt), or −1 */
  calliperAt: number;
  /** the tool chosen for d */
  dTool: 'vernier' | 'rule' | null;
  /** "What if…?" (D94): the bench plays by itself; nothing is told or scored */
  playing?: boolean;
  /** and the rod is drawn as stainless steel */
  steelRod?: boolean;
  /** bumps ~10×/s so the HUD can re-render with fresh sim values */
  hudTick: number;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number) => void;
}

function fresh(seed: number) {
  const lab = new SearleLab({ seed });
  // set up by the student: mercury, flame, flow
  lab.setMercury(false);
  return {
    seed,
    lab,
    speed: 1 as Speed,
    running: true,
    camera: 'overview' as CameraPresetId,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, false])) as Record<SetupItem, boolean>,
    beakerAt: 'outlet' as BeakerAt,
    riders: [0, 0, 0, 0],
    calliperAt: -1,
    dTool: null as 'vernier' | 'rule' | null,
    hudTick: 0,
  };
}

export const useRun = create<RunState>()((set) => ({
  ...fresh(randomSeed()),
  set: (p) => set(p),
  reset: (seed = randomSeed()) => set(fresh(seed)),
}));

export function moveBeaker(at: BeakerAt): void {
  useRun.setState({ beakerAt: at });
}
