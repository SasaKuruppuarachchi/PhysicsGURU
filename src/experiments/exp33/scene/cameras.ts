/** Camera presets per stage (distance computed so `fit` fits any aspect). */
import type { CameraPreset } from '../../../apparatus/cameraPresets';

export const CAMERA_PRESETS = {
  overview: { target: [0, 0.04, -0.06], dir: [0, 0.95, 1], fit: { w: 1.2, h: 0.55 } },
  setup: { target: [0, 0.03, 0.04], dir: [0, 1.25, 1], fit: { w: 1.22, h: 0.72 } },
  /** the resistance box and its plugs */
  box: { target: [-0.26, 0.05, -0.13], dir: [0, 1.0, 1], fit: { w: 0.3, h: 0.18 } },
  /** the whole wire and its scale, from the front */
  wire: { target: [0, 0.02, 0.04], dir: [0, 0.9, 1], fit: { w: 1.12, h: 0.22 } },
  /** the left half of the wire, where the jockey is dragged ("What if…?") */
  scrape: { target: [-0.2, 0.03, 0.03], dir: [0, 0.9, 1], fit: { w: 0.66, h: 0.24 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;
