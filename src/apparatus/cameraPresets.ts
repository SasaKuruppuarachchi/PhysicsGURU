/** Camera presets: a target, a direction and a box that must fit any aspect ratio. */
import * as THREE from 'three';

export interface CameraPreset {
  target: [number, number, number];
  /** direction from target to camera (normalised in use) */
  dir: [number, number, number];
  fit: { w: number; h: number };
}

/** Part of the viewport covered by the stage panel (bottom in portrait, right in landscape). */
export interface Inset {
  bottom: number;
  right: number;
}

export function insetFor(
  width: number,
  height: number,
  sheet: 'low' | 'mid' | 'full' = 'low',
): Inset {
  if (width > height * 1.15) return { bottom: 0, right: 0.38 };
  // the sheet pulled half way (62 % of the height, lab.css) leaves the bench the top 38 %
  return { bottom: sheet === 'mid' ? 0.62 : 0.4, right: 0 };
}

/** The inset when a practical opens: the low sheet is never under 300 px (lab.css). */
export function firstInset(width: number, height: number): Inset {
  const i = insetFor(width, height);
  return i.bottom > 0 ? { ...i, bottom: Math.min(0.62, Math.max(i.bottom, 300 / height)) } : i;
}

/** Camera pose for a preset: distance so that `fit` (w × h, metres) fits beside the panel. */
export function presetPose(
  p: CameraPreset,
  aspect: number,
  out: { position: THREE.Vector3; target: THREE.Vector3 },
  inset: Inset = { bottom: 0, right: 0 },
  fov = 40,
) {
  const t = Math.tan(((fov / 2) * Math.PI) / 180);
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
