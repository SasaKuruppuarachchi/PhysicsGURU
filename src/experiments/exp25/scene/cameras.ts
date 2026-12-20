/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [0.0, 0.34, -0.12], dir: [0, 0.35, 1], fit: { w: 0.86, h: 0.78 } },
  setup: { target: [-0.04, 0.24, 0.0], dir: [0, 0.55, 1], fit: { w: 0.8, h: 0.66 } },
  /** the water bath on its tripod with the burner under it, the bulb and the thermometer */
  bath: { target: [-0.22, 0.25, -0.12], dir: [0.15, 0.3, 1], fit: { w: 0.4, h: 0.4 } },
  /** the manometer's two limbs, the pointer and the rule */
  manometer: { target: [0.0, 0.42, -0.14], dir: [0, 0.05, 1], fit: { w: 0.3, h: 0.46 } },
  /** the barometer on its stand, and the manometer */
  baro: { target: [0.1, 0.5, -0.16], dir: [0, 0.12, 1], fit: { w: 0.5, h: 0.86 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
