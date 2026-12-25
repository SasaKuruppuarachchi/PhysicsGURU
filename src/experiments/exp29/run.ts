/**
 * Run store for one attempt of sheet 29: the simulation, time control, camera and the state of
 * the apparatus the student handles (where the calorimeter is, riders, the tap water, stirrer).
 * The jet's height, the flame and the drop on the jet tip live in the simulation.
 */
import { create } from 'zustand';
import { SteamLab } from '../../sim/steamLab';
import { randomSeed } from '../../sim/rng';
import type { CameraPresetId } from './scene/cameras';
import { SETUP_ITEMS, type SetupItem } from './scene/layout';

export type Speed = 1 | 5 | 10 | 30;

/** Where the calorimeter is: on the bench, on the balance pan, in the ice, in the jacket. */
export type CalAt = 'bench' | 'balance' | 'ice' | 'jacket';

export interface RunState {
  seed: number;
  lab: SteamLab;
  speed: Speed;
  running: boolean;
  camera: CameraPresetId;
  /** zoomed thermometer reading view */
  zoom: boolean;
  /** eye height relative to the thread top in the reading view, m */
  eyeOffset: number;
  placed: Record<SetupItem, boolean>;
  /** the pressure tube's lower end is under the generator's water (set-up choice) */
  tubeDeep: boolean;
  calAt: CalAt;
  riders: number[];
  pouring: boolean;
  stirUntil: number;
  /** "What if…?" (D94): asked before every step instead of the student; nothing is told or scored */
  script?: (lab: SteamLab) => void;
  /** and boiling water comes out of the jet, not steam */
  drip?: boolean;
  /** bumps ~10×/s so the HUD can re-render with fresh sim values */
  hudTick: number;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number) => void;
}

function fresh(seed: number) {
  return {
    seed,
    lab: new SteamLab({ seed }),
    speed: 1 as Speed,
    running: true,
    camera: 'overview' as CameraPresetId,
    zoom: false,
    eyeOffset: 0,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, false])) as Record<SetupItem, boolean>,
    tubeDeep: false,
    calAt: 'bench' as CalAt,
    riders: [0, 0, 0, 0],
    pouring: false,
    stirUntil: -1,
    hudTick: 0,
  };
}

export const useRun = create<RunState>()((set) => ({
  ...fresh(randomSeed()),
  set: (p) => set(p),
  reset: (seed = randomSeed()) => set(fresh(seed)),
}));

/** Move the calorimeter (the lab knows bench, ice or jacket; the balance pan is the bench). */
export function moveCalorimeter(at: CalAt): void {
  useRun.getState().lab.setPlace(at === 'balance' ? 'bench' : at);
  useRun.setState({ calAt: at, pouring: false });
}
