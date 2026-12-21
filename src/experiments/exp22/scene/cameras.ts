/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [0, 0.06, 0.02], dir: [0, 0.75, 1], fit: { w: 1.12, h: 0.42 } },
  setup: { target: [0, 0.05, 0.08], dir: [0, 1.1, 1], fit: { w: 1.16, h: 0.6 } },
  /** the bench from the front, a little above the axis: pins, lens, mirror and eye in a row */
  bench: { target: [-0.1, 0.08, 0], dir: [0, 0.45, 1], fit: { w: 1.0, h: 0.26 } },
  /** an image just found: the pins, the lens, the rays and the image itself */
  found: { target: [0.02, 0.085, 0], dir: [-0.12, 0.3, 1], fit: { w: 0.72, h: 0.2 } },
  /** the lens and the card (rough focal length) */
  card: { target: [-0.05, 0.08, 0], dir: [0.15, 0.4, 1], fit: { w: 0.5, h: 0.22 } },
} satisfies Record<string, CameraPreset>;

/** a long lens for the inset view: the bench side on, with little perspective */
export const INSET_FOV = 14;
/** the whole bench in the inset view, side on, while the main view is close up */
export const INSET_PRESETS = {
  bench: { target: [0.02, 0.075, 0], dir: [0, 0.22, 1], fit: { w: 1.04, h: 0.17 } },
  rough: { target: [-0.02, 0.085, 0], dir: [0, 0.22, 1], fit: { w: 0.8, h: 0.13 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
