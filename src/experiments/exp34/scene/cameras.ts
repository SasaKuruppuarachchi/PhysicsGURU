/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [-0.02, 0.06, -0.1], dir: [0, 0.95, 1], fit: { w: 1.24, h: 0.66 } },
  setup: { target: [-0.02, 0.04, 0.0], dir: [0, 1.25, 1], fit: { w: 1.26, h: 0.82 } },
  /** the resistance box and its plugs */
  box: { target: [0.26, 0.05, -0.13], dir: [0, 1.0, 1], fit: { w: 0.3, h: 0.18 } },
  /** the water bath on its tripod with the burner under it, and the coil's leads to the bridge */
  bath: { target: [-0.33, 0.17, -0.27], dir: [0.3, 0.42, 1], fit: { w: 0.44, h: 0.4 } },
  /** the same with the whole thermometer, to see it rise ("What if…?") */
  heat: { target: [-0.38, 0.24, -0.27], dir: [0.3, 0.3, 1], fit: { w: 0.34, h: 0.6 } },
  /** the whole wire and its scale, from the front */
  wire: { target: [0, 0.02, 0.04], dir: [0, 0.9, 1], fit: { w: 1.12, h: 0.22 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
