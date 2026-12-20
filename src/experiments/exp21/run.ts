/**
 * Run store for one attempt of sheet 21(i) or 21(ii): the spectrometer simulation, the camera,
 * whether the lamp has been set at the slit, what the telescope view and the vernier view show,
 * and a counter bumped by every action so panels redraw at once (the sim's state is not in the
 * store).
 */
import { create } from 'zustand';
import { Spectrometer, type ImageKind } from '../../sim/spectrometer';
import { randomSeed } from '../../sim/rng';
import type { CameraPresetId } from './scene/cameras';
import { variant, type VernierId } from './content';

export interface RunState {
  seed: number;
  spectro: Spectrometer;
  camera: CameraPresetId;
  /** the telescope view magnified (fine setting of the cross-wire) */
  magnify: boolean;
  /** which vernier the magnified scale view shows */
  vernier: VernierId;
  /** the images already cheered when they first came into view */
  found: Partial<Record<ImageKind, boolean>>;
  ver: number;
  set: (p: Partial<RunState>) => void;
  reset: (seed?: number) => void;
}

function fresh(seed: number) {
  return {
    seed,
    spectro: new Spectrometer({ seed, sheet: variant() }),
    camera: 'setup' as CameraPresetId,
    magnify: false,
    vernier: 1 as VernierId,
    found: {},
    ver: 0,
  };
}

/** Redraw the panels after an action on the spectrometer. */
export function touch(): void {
  useRun.setState((s) => ({ ver: s.ver + 1 }));
}

export const useRun = create<RunState>()((set) => ({
  ...fresh(randomSeed()),
  set: (p) => set(p),
  reset: (seed = randomSeed()) => set(fresh(seed)),
}));

/** The spectrometer of this attempt (outside React). */
export const spectro = () => useRun.getState().spectro;
