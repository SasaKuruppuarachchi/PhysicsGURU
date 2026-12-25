/**
 * Run store for one attempt of sheet 30: the simulation, time control, camera and the state of
 * the apparatus the student handles (stirrer, jug, the piece in the tongs, the comparison view).
 */
import { create } from 'zustand';
import { DewLab } from '../../sim/dewLab';
import { randomSeed } from '../../sim/rng';
import type { CameraPresetId } from './scene/cameras';
import { SETUP_ITEMS, type SetupItem } from './scene/layout';
import { CONFIG } from './content';

/** 5 is for "What if…?" only */
export type Speed = 1 | 5 | 10 | 30 | 60;

/** How the student looks at the walls: not at all, side by side, or leaning in close. */
export type Look = 'none' | 'walls' | 'close';

export interface RunState {
  seed: number;
  lab: DewLab;
  speed: Speed;
  running: boolean;
  camera: CameraPresetId;
  /** zoomed thermometer reading view */
  zoom: boolean;
  eyeOffset: number;
  look: Look;
  placed: Record<SetupItem, boolean>;
  /** the thermometer is down in the water (else lifted into the room air) */
  thermoIn: boolean;
  pouring: boolean;
  stirUntil: number;
  /** a piece on its way to the water in the tongs: real seconds since it was picked up */
  piece: number | null;
  /** real seconds since the last breath while looking closely */
  breathClock: number;
  /** add the next ice piece by itself once the last has melted */
  autoIce: boolean;
  /** "What if…?" (D94): asked before every step instead of the student; nothing is told or scored */
  script?: (lab: DewLab) => void;
  hudTick: number;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number) => void;
}

function fresh(seed: number) {
  const lab = new DewLab({ seed });
  lab.setFan(CONFIG.fanOnAtStart);
  lab.setReference(false);
  return {
    seed,
    lab,
    speed: 1 as Speed,
    running: true,
    camera: 'overview' as CameraPresetId,
    zoom: false,
    eyeOffset: 0,
    look: 'none' as Look,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, false])) as Record<SetupItem, boolean>,
    thermoIn: false,
    pouring: false,
    stirUntil: -1,
    piece: null,
    breathClock: 0,
    autoIce: false,
    hudTick: 0,
  };
}

export const useRun = create<RunState>()((set) => ({
  ...fresh(randomSeed()),
  set: (p) => set(p),
  reset: (seed = randomSeed()) => set(fresh(seed)),
}));
