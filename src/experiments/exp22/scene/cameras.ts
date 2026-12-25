/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [0, 0.06, 0.02], dir: [0, 0.75, 1], fit: { w: 1.12, h: 0.42 } },
  setup: { target: [0, 0.05, 0.08], dir: [0, 1.1, 1], fit: { w: 1.16, h: 0.6 } },
  /** the bench from the front, a little above the axis: pins, lens, mirror and eye in a row */
  bench: { target: [-0.1, 0.08, 0], dir: [0, 0.45, 1], fit: { w: 1.0, h: 0.26 } },
  /** an image just found: the pins, the lens, the rays and the image itself */
  found: { target: [0.02, 0.085, 0], dir: [-0.12, 0.3, 1], fit: { w: 0.72, h: 0.2 } },
  /** "What if…?": the whole row of pins with the two distances in front of it */
  whatIf: { target: [0, 0.05, 0.02], dir: [0, 0.5, 1], fit: { w: 0.9, h: 0.24 } },
  whatIfNear: { target: [0, 0.05, 0.02], dir: [0, 0.5, 1], fit: { w: 0.62, h: 0.24 } },
  /** the same on an upright phone: along the row, so that it fills the picture from corner to corner */
  whatIfTall: { target: [-0.04, 0.05, 0.02], dir: [-1, 1.05, 0.72], fit: { w: 0.5, h: 0.56 } },
  whatIfNearTall: {
    target: [-0.04, 0.05, 0.02],
    dir: [-0.85, 0.9, 0.8],
    fit: { w: 0.42, h: 0.42 },
  },
  /** from the other side, to see the picture on the card */
  whatIfCard: { target: [-0.08, 0.06, 0.02], dir: [0.7, 0.55, 1], fit: { w: 0.62, h: 0.26 } },
  whatIfCardTall: { target: [-0.1, 0.05, 0.02], dir: [1, 0.85, 0.8], fit: { w: 0.4, h: 0.42 } },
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
