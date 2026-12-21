/** Camera presets per stage. Distance is computed so `fit` (w × h, metres) fits any aspect. */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export {
  insetFor,
  presetPose,
  type CameraPreset,
  type Inset,
} from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  // tall enough for the whole steam thermometer (top ≈ 0.61 m) below the header
  overview: { target: [0.03, 0.27, 0.02], dir: [0, 0.36, 1], fit: { w: 1.0, h: 0.84 } },
  setup: { target: [-0.03, 0.1, 0.1], dir: [0, 0.95, 1], fit: { w: 0.98, h: 0.66 } },
  // from the pan to the pointer and its zero mark at the right end of the beams
  balance: { target: [0.39, 0.1, 0.02], dir: [0, 0.3, 1], fit: { w: 0.47, h: 0.2 } },
  pour: { target: [0.02, 0.15, 0], dir: [0.05, 0.6, 1], fit: { w: 0.3, h: 0.28 } },
  // tall enough for the whole steam thermometer (top ≈ 0.61 m)
  heater: { target: [-0.17, 0.35, 0], dir: [0.2, 0.22, 1], fit: { w: 0.58, h: 0.76 } },
  transfer: { target: [-0.1, 0.17, 0], dir: [0, 0.35, 1], fit: { w: 0.55, h: 0.36 } },
  calorimeter: { target: [0.02, 0.15, 0], dir: [0.1, 0.5, 1], fit: { w: 0.32, h: 0.3 } },
  stopwatch: { target: [0.23, 0.04, 0.2], dir: [0, 0.35, 1], fit: { w: 0.14, h: 0.12 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
