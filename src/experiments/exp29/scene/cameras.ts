/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [-0.02, 0.16, -0.02], dir: [0, 0.42, 1], fit: { w: 0.86, h: 0.5 } },
  setup: { target: [-0.1, 0.1, 0.08], dir: [0, 0.85, 1], fit: { w: 0.62, h: 0.48 } },
  generator: { target: [-0.27, 0.3, -0.11], dir: [0.2, 0.18, 1], fit: { w: 0.26, h: 0.44 } },
  thermo: { target: [0.1, 0.15, 0.18], dir: [0.05, 0.25, 1], fit: { w: 0.22, h: 0.34 } },
  // from the pan to the pointer and its zero mark at the right end of the beams
  balance: { target: [0.41, 0.1, 0.05], dir: [0, 0.3, 1], fit: { w: 0.47, h: 0.22 } },
  pour: { target: [0.12, 0.07, 0.18], dir: [0.05, 0.6, 1], fit: { w: 0.28, h: 0.24 } },
  ice: { target: [0.12, 0.08, 0.03], dir: [0.05, 0.55, 1], fit: { w: 0.32, h: 0.26 } },
  jacket: { target: [-0.06, 0.17, -0.02], dir: [0.1, 0.25, 1], fit: { w: 0.44, h: 0.4 } },
  /** "What if…?": the tip and what comes out of it */
  tip: { target: [-0.004, 0.088, 0.006], dir: [0.1, 1.05, 1], fit: { w: 0.088, h: 0.075 } },
  // from above, so the tip and the water inside the calorimeter both show
  jet: { target: [-0.008, 0.1, 0.007], dir: [0.12, 0.85, 1], fit: { w: 0.15, h: 0.15 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
