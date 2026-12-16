/** Camera presets per stage. Distance is computed so `fit` (w × h, metres) fits any aspect. */
import * as THREE from 'three';

export interface CameraPreset {
  target: [number, number, number];
  /** direction from target to camera (normalised in use) */
  dir: [number, number, number];
  fit: { w: number; h: number };
}

export const CAMERA_PRESETS = {
  // tall enough for the whole steam thermometer (top ≈ 0.61 m) below the header
  overview: { target: [0.03, 0.27, 0.02], dir: [0, 0.36, 1], fit: { w: 1.0, h: 0.84 } },
  setup: { target: [-0.03, 0.1, 0.1], dir: [0, 0.95, 1], fit: { w: 0.98, h: 0.66 } },
  balance: { target: [0.33, 0.1, 0.02], dir: [0, 0.3, 1], fit: { w: 0.4, h: 0.2 } },
  pour: { target: [0.02, 0.15, 0], dir: [0.05, 0.6, 1], fit: { w: 0.3, h: 0.28 } },
  // tall enough for the whole steam thermometer (top ≈ 0.61 m)
  heater: { target: [-0.17, 0.35, 0], dir: [0.2, 0.22, 1], fit: { w: 0.58, h: 0.76 } },
  transfer: { target: [-0.1, 0.17, 0], dir: [0, 0.35, 1], fit: { w: 0.55, h: 0.36 } },
  calorimeter: { target: [0.02, 0.15, 0], dir: [0.1, 0.5, 1], fit: { w: 0.32, h: 0.3 } },
  stopwatch: { target: [0.16, 0.04, 0.2], dir: [0, 0.35, 1], fit: { w: 0.14, h: 0.12 } },
} satisfies Record<string, CameraPreset>;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;

export const FOV = 40;

/** Part of the viewport covered by the stage panel (bottom in portrait, right in landscape). */
export interface Inset {
  bottom: number;
  right: number;
}

export function insetFor(width: number, height: number): Inset {
  return width > height * 1.15 ? { bottom: 0, right: 0.38 } : { bottom: 0.4, right: 0 };
}

export function presetPose(
  p: CameraPreset,
  aspect: number,
  out: { position: THREE.Vector3; target: THREE.Vector3 },
  inset: Inset = { bottom: 0, right: 0 },
) {
  const t = Math.tan(((FOV / 2) * Math.PI) / 180);
  const dH = p.fit.h / 2 / (t * (1 - inset.bottom));
  const dW = p.fit.w / 2 / (t * aspect * (1 - inset.right));
  const d = Math.max(dH, dW);
  out.target.set(...p.target);
  out.position
    .set(...p.dir)
    .normalize()
    .multiplyScalar(d)
    .add(out.target);
}
