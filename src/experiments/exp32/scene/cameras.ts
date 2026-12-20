/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [0, 0.04, -0.04], dir: [0, 0.95, 1], fit: { w: 0.95, h: 0.5 } },
  setup: { target: [0, 0.03, 0.06], dir: [0, 1.25, 1], fit: { w: 1.1, h: 0.66 } },
  /** the rheostat and both meters, for the readings */
  read: { target: [0.04, 0.04, -0.02], dir: [0, 1.1, 1], fit: { w: 0.62, h: 0.38 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
