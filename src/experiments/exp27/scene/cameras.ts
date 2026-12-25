/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [0.02, 0.15, 0.04], dir: [0, 0.4, 1], fit: { w: 0.9, h: 0.42 } },
  setup: { target: [-0.05, 0.05, 0.14], dir: [0, 0.9, 1], fit: { w: 0.74, h: 0.42 } },
  thermo: { target: [0.013, 0.3, 0], dir: [0.1, 0.25, 1], fit: { w: 0.22, h: 0.3 } },
  // from the pan to the pointer and its zero mark at the right end of the beams
  balance: { target: [0.41, 0.1, 0.06], dir: [0, 0.3, 1], fit: { w: 0.47, h: 0.2 } },
  calorimeter: { target: [-0.08, 0.16, 0], dir: [0.15, 0.3, 1], fit: { w: 0.5, h: 0.3 } },
  /** the whole fan with the calorimeter; the contents in the cross-section, and the thread of the thermometer ("What if?", D94) */
  wind: { target: [-0.15, 0.17, 0], dir: [0.12, 0.25, 1], fit: { w: 0.5, h: 0.26 } },
  inside: { target: [0.01, 0.215, 0], dir: [0.1, 0.25, 1], fit: { w: 0.17, h: 0.24 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
