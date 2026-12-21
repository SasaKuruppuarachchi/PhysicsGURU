/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [-0.06, 0.18, -0.04], dir: [0, 0.45, 1], fit: { w: 0.95, h: 0.5 } },
  setup: { target: [0.0, 0.165, -0.04], dir: [0, 0.6, 1], fit: { w: 0.62, h: 0.5 } },
  callipers: { target: [-0.12, 0.02, 0.2], dir: [0, 1.4, 1], fit: { w: 0.22, h: 0.14 } },
  rod: { target: [-0.02, 0.16, -0.05], dir: [0, 0.35, 1], fit: { w: 0.34, h: 0.36 } },
  generator: { target: [-0.38, 0.3, -0.09], dir: [0.2, 0.18, 1], fit: { w: 0.3, h: 0.44 } },
  tank: { target: [0.16, 0.14, -0.06], dir: [0.15, 0.35, 1], fit: { w: 0.36, h: 0.3 } },
  beaker: { target: [0.0, 0.1, 0.1], dir: [0.05, 0.5, 1], fit: { w: 0.26, h: 0.2 } },
  // from higher up: the glass beaker on the pan stands against the bench, not the glass tank
  // from the pan to the pointer and its zero mark at the right end of the beams
  balance: { target: [0.37, 0.1, 0.16], dir: [0, 0.75, 1], fit: { w: 0.47, h: 0.24 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
