/**
 * "What if…?" on a metre bridge (D94; sheets 33 and 34): the camera stays with the jockey and the
 * galvanometer, closer as the two come together, so the needle can be read while the balance point
 * is looked for.
 */
import * as THREE from 'three';
import type { Pose } from './CameraRig';
import { insetFor, presetPose, type CameraPreset } from './cameraPresets';
import { BRIDGE, wireX } from './MetreBridge';
import { panelBox } from '../engine/labView';

/** how fast the frame moves on, s */
const TAU = 0.45;
/** room at each side of the jockey and of the dial, m */
const SIDE = 0.07;
const DIAL = 0.055;

export function createFollow(galvo: THREE.Vector3, fov: number) {
  const at = { x: 0, y: 0, z: 0, w: 1 };
  let last = 0;
  /** fills the pose while `on`; else gets ready to leave from the view that is `from` */
  return (
    out: Pose,
    on: boolean,
    l: number,
    size: { width: number; height: number },
    from: CameraPreset,
  ): boolean => {
    const now = performance.now();
    const k = 1 - Math.exp(-Math.min(0.1, (now - last) / 1000) / TAU);
    last = now;
    if (!on) {
      const [x, y, z] = from.target;
      Object.assign(at, { x, y, z, w: from.fit.w });
      return false;
    }
    const x = wireX(l);
    const a = Math.min(x, galvo.x - DIAL) - SIDE;
    const b = Math.max(x, galvo.x + DIAL) + SIDE;
    at.x += ((a + b) / 2 - at.x) * k;
    at.y += (0.035 - at.y) * k;
    at.z += ((BRIDGE.wireZ + galvo.z) / 2 - 0.02 - at.z) * k;
    at.w += (b - a - at.w) * k;
    const inset = insetFor(size.width, size.height);
    if (inset.bottom > 0 && panelBox.h > 0)
      inset.bottom = Math.min(0.62, Math.max(0.4, panelBox.h / size.height));
    presetPose(
      { target: [at.x, at.y, at.z], dir: [0, 1.15, 1], fit: { w: at.w, h: 0.27 } },
      size.width / Math.max(1, size.height),
      out,
      inset,
      fov,
    );
    return true;
  };
}
