/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [0.07, 0.14, 0.05], dir: [0, 0.45, 1], fit: { w: 0.78, h: 0.46 } },
  setup: { target: [-0.05, 0.03, 0.15], dir: [0, 0.95, 1], fit: { w: 0.52, h: 0.42 } },
  thermo: { target: [0.03, 0.2, 0], dir: [0.1, 0.3, 1], fit: { w: 0.22, h: 0.3 } },
  // from the pan to the pointer and its zero mark at the right end of the beams
  balance: { target: [0.37, 0.1, 0.02], dir: [0, 0.3, 1], fit: { w: 0.47, h: 0.2 } },
  pour: { target: [0.02, 0.12, 0], dir: [0.05, 0.6, 1], fit: { w: 0.3, h: 0.28 } },
  calorimeter: { target: [0.02, 0.12, 0], dir: [0.1, 0.5, 1], fit: { w: 0.32, h: 0.3 } },
  ice: { target: [-0.08, 0.09, 0.07], dir: [0, 0.65, 1], fit: { w: 0.3, h: 0.22 } },
  /** the ice in the cross-section, from near ("What if?", D94) */
  inside: { target: [0.01, 0.125, 0], dir: [0.05, 0.4, 1], fit: { w: 0.17, h: 0.25 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
