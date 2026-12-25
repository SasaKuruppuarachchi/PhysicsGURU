/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [0.03, 0.12, 0.04], dir: [0, 0.45, 1], fit: { w: 0.7, h: 0.42 } },
  setup: { target: [0.02, 0.05, 0.16], dir: [0, 0.95, 1], fit: { w: 0.64, h: 0.46 } },
  thermo: { target: [0.03, 0.2, 0], dir: [0.1, 0.3, 1], fit: { w: 0.22, h: 0.3 } },
  pour: { target: [0.02, 0.1, 0], dir: [0.05, 0.6, 1], fit: { w: 0.3, h: 0.26 } },
  cool: { target: [-0.06, 0.08, 0.03], dir: [0, 0.5, 1], fit: { w: 0.42, h: 0.26 } },
  /** "What if…?": into the water from above, with the ice in it */
  ice: { target: [0, 0.075, 0.01], dir: [0.05, 2, 1], fit: { w: 0.15, h: 0.13 } },
  /** both walls side by side, at eye level: the film shows against the reference */
  walls: { target: [-0.05, 0.05, 0.03], dir: [0, 0.12, 1], fit: { w: 0.2, h: 0.1 } },
  /** leaning in: closer, and (without the glass sheet) close enough to breathe on the wall */
  close: { target: [-0.05, 0.045, 0.03], dir: [0, 0.08, 1], fit: { w: 0.1, h: 0.05 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
