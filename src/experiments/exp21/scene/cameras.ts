/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  setup: { target: [-0.1, 0.11, 0.06], dir: [0, 0.75, 1], fit: { w: 0.78, h: 0.42 } },
  overview: { target: [-0.02, 0.13, 0], dir: [0, 0.8, 1], fit: { w: 0.66, h: 0.38 } },
  /** from above: the rays, the telescope's arm and the table */
  top: { target: [0, 0.15, 0.02], dir: [0, 1, 0.32], fit: { w: 0.66, h: 0.6 } },
  /** "What if…?": the light and the telescope's arm from above; close to the scale */
  whatIf: { target: [0.03, 0.15, 0], dir: [0, 1, 0.45], fit: { w: 0.62, h: 0.52 } },
  whatIfBend: { target: [0.075, 0.15, 0.03], dir: [0, 1, 0.45], fit: { w: 0.46, h: 0.42 } },
  whatIfScale: { target: [0, 0.12, 0], dir: [0, 1, 0.3], fit: { w: 0.26, h: 0.26 } },
  /** the prism table and its screws */
  table: { target: [0, 0.14, 0], dir: [0, 0.6, 1], fit: { w: 0.24, h: 0.15 } },
} satisfies Record<string, CameraPreset>;

/** the inset view beside the eyepiece: from straight above, the light, the prism and the arm */
export const INSET_FOV = 24;
export const INSET_PRESET: CameraPreset = {
  target: [0, 0.15, 0],
  dir: [0, 1, 0.12],
  fit: { w: 0.6, h: 0.6 },
};

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
