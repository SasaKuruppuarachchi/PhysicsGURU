/**
 * Run store for one attempt of sheet 27: the simulation, time control, camera and the state of
 * the apparatus the student handles (riders, the thermometer, the stopwatch, the pour).
 */
import { create } from 'zustand';
import { CoolLab } from '../../sim/coolLab';
import { randomSeed } from '../../sim/rng';
import type { CameraPresetId } from './scene/cameras';
import { SETUP_ITEMS, type SetupItem } from './scene/layout';

export type Speed = 1 | 10 | 30 | 60;

export interface RunState {
  seed: number;
  lab: CoolLab;
  speed: Speed;
  running: boolean;
  camera: CameraPresetId;
  /** zoomed thermometer reading view */
  zoom: boolean;
  /** eye height relative to the thread top in the reading view, m */
  eyeOffset: number;
  placed: Record<SetupItem, boolean>;
  /** hanging from the stands' threads, or on the balance pan */
  calorimeterAt: 'stand' | 'balance';
  /** the thermometer is down in the calorimeter (else in the room air, for θ′ and θ″) */
  thermoIn: boolean;
  riders: number[];
  /** the pour button is held */
  pouring: boolean;
  /** sim time when the stopwatch started (null = not started) */
  stopwatchStart: number | null;
  /** time stopped at a half-minute mark, waiting for the reading */
  atMark: boolean;
  /** the lab partner records the readings from here on */
  partner: boolean;
  /** the offer to let the partner read was answered in this run */
  partnerAsked: boolean;
  /** the cross-section: only on the "What if?" bench, which has no stages (D94) */
  showInside: boolean;
  /** the tangent the student is turning, °C/min (graph stage; drawn on the overlay) */
  tangentDraft: number | null;
  /** bumps ~10×/s so the HUD can re-render with fresh sim values */
  hudTick: number;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number) => void;
}

function fresh(seed: number) {
  return {
    seed,
    lab: new CoolLab({ seed }),
    speed: 1 as Speed,
    running: true,
    camera: 'overview' as CameraPresetId,
    zoom: false,
    eyeOffset: 0,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, false])) as Record<SetupItem, boolean>,
    calorimeterAt: 'stand' as const,
    thermoIn: false,
    riders: [0, 0, 0, 0],
    pouring: false,
    stopwatchStart: null,
    atMark: false,
    partner: false,
    partnerAsked: false,
    showInside: false,
    tangentDraft: null,
    hudTick: 0,
  };
}

export const useRun = create<RunState>()((set) => ({
  ...fresh(randomSeed()),
  set: (p) => set(p),
  reset: (seed = randomSeed()) => set(fresh(seed)),
}));
