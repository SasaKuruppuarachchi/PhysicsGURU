/**
 * Run store for one attempt of Experiment 26: the simulation instance, time control, camera and
 * interaction state. The stage machine (milestone 4) builds on this.
 */
import { create } from 'zustand';
import { MixturesLab } from '../../sim/mixturesLab';
import { randomSeed } from '../../sim/rng';
import type { CameraPresetId } from './scene/cameras';
import type { SetupItem } from './scene/layout';
import { SETUP_ITEMS } from './scene/layout';

export type Speed = 1 | 10 | 30;
export type ZoomTarget = 'steam' | 'calorimeter' | null;

export interface RunState {
  seed: number;
  lab: MixturesLab;
  speed: Speed;
  /** sim runs only when true */
  running: boolean;
  camera: CameraPresetId;
  zoom: ZoomTarget;
  /** eye height relative to the thread top in the reading view, m */
  eyeOffset: number;
  placed: Record<SetupItem, boolean>;
  lidOpen: boolean;
  calorimeterAt: 'stand' | 'balance';
  riders: number[];
  beakerTilt: number;
  pouring: boolean;
  stopperOpen: number;
  pieces: { where: 'heater' | 'falling' | 'calorimeter'; progress: number };
  stirUntil: number;
  splashCount: number;
  /** stopwatch: sim time it was started at */
  stopwatchStart: number | null;
  /** practice-mode target water level (water only), m, or null */
  ghostLevel: number | null;
  /** cross-section switched on per part (eye buttons; only shown in the steps that use them) */
  cut: { heater: boolean; calorimeter: boolean };
  /** sim time the heater water started boiling */
  boilT: number | null;
  /** the active stage's next reading mark (sim time), or null; the driver pauses there */
  nextMark: (() => number | null) | null;
  /** paused at a reading mark */
  atMark: boolean;
  /** frame time was poor for several seconds: offer lite mode */
  suggestLite: boolean;
  /** the student has moved the camera away from the stage's view (shows the reset button) */
  viewChanged: boolean;
  /** bumps ~10×/s so the HUD can re-render with fresh sim values */
  hudTick: number;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number, altitudeM?: number) => void;
}

function fresh(seed: number, altitudeM: number) {
  return {
    seed,
    lab: new MixturesLab({ seed, altitudeM }),
    speed: 1 as Speed,
    running: true,
    camera: 'overview' as CameraPresetId,
    zoom: null as ZoomTarget,
    eyeOffset: 0,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, false])) as Record<SetupItem, boolean>,
    lidOpen: false,
    calorimeterAt: 'stand' as const,
    riders: [0, 0, 0, 0],
    beakerTilt: 0,
    pouring: false,
    stopperOpen: 0,
    pieces: { where: 'heater' as const, progress: 0 },
    stirUntil: -1,
    splashCount: 0,
    stopwatchStart: null,
    hudTick: 0,
    suggestLite: false,
    viewChanged: false,
    boilT: null as number | null,
    ghostLevel: null as number | null,
    cut: { heater: false, calorimeter: false },
    nextMark: null as (() => number | null) | null,
    atMark: false,
  };
}

export const useRun = create<RunState>()((set) => ({
  ...fresh(randomSeed(), 0),
  set: (p) => set(p),
  reset: (seed = randomSeed(), altitudeM = 0) => set(fresh(seed, altitudeM)),
}));
