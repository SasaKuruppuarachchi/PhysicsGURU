/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [-0.02, 0.05, -0.04], dir: [0, 1.1, 1], fit: { w: 1.24, h: 0.72 } },
  setup: { target: [-0.02, 0.04, 0.02], dir: [0, 1.3, 1], fit: { w: 1.26, h: 0.86 } },
  /** the cell, the box R and the load key k₁ */
  box: { target: [0.15, 0.05, -0.27], dir: [0, 1.1, 1], fit: { w: 0.82, h: 0.3 } },
  /** the four wires and their scales, from above the front */
  wire: { target: [0, 0.02, -0.03], dir: [0, 1.6, 1], fit: { w: 1.14, h: 0.4 } },
  /** the galvanometer with the left, the middle or the right part of the wires ("What if…?") */
  needleL: { target: [-0.2, 0.02, 0.06], dir: [0, 1.6, 1], fit: { w: 0.66, h: 0.48 } },
  needleM: { target: [0, 0.02, 0.06], dir: [0, 1.6, 1], fit: { w: 0.54, h: 0.48 } },
  needleR: { target: [0.26, 0.02, 0.06], dir: [0, 1.6, 1], fit: { w: 0.64, h: 0.48 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
