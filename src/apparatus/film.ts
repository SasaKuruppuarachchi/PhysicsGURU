/**
 * Time and camera of a theory intro (D72), shared by every sheet's story: eased ramps, and one
 * unbroken flight through camera keys written like a scene's presets. Pure functions of time.
 */
import * as THREE from 'three';
import type { Shot } from '../engine/theory';
import { firstInset, presetPose, type CameraPreset } from './cameraPresets';

/** 0 → 1 between a and b, eased at both ends. */
export const ramp = (t: number, a: number, b: number) => THREE.MathUtils.smootherstep(t, a, b);
/** 0 → 1 between a and b, back to 0 between c and d. */
export const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  ramp(t, a, b) - ramp(t, c, d);
/** 0 → 1 at constant speed. */
export const linear = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));

export interface CameraKey extends CameraPreset {
  t: number;
  /** landscape: other framing (the right 40 % is kept free for words) */
  l?: Partial<CameraPreset>;
}

const FREE = 0.4;

/**
 * The flight through `keys`, ending on `end` (the practical's first camera preset) at `duration`;
 * it arrives a quarter of a second early and holds. The subject has the whole portrait screen (or
 * the left 60 % in landscape) until the last leg, which makes room for the step panel.
 */
export function flight(
  keys: readonly CameraKey[],
  end: CameraPreset,
  duration: number,
  fov: number,
): (t: number, w: number, h: number) => Shot {
  const all: CameraKey[] = [...keys, { t: duration - 0.25, ...end }, { t: duration, ...end }];
  const n = all.length;
  const params = (k: CameraKey, last: boolean, w: number, h: number): number[] => {
    const land = w > h * 1.15;
    const inset = last ? firstInset(w, h) : { bottom: 0, right: land ? FREE : 0 };
    const pose = { position: new THREE.Vector3(), target: new THREE.Vector3() };
    presetPose({ ...k, ...(land ? k.l : {}) }, w / h, pose, inset, fov);
    const s = new THREE.Spherical().setFromVector3(pose.position.sub(pose.target));
    return [
      ...pose.target.toArray(),
      s.theta,
      s.phi,
      Math.log(s.radius),
      inset.bottom,
      inset.right,
    ];
  };
  // the keys only change with the screen
  let cached = '';
  let v: number[][] = [];
  return (t, w, h) => {
    if (cached !== `${w}x${h}`) {
      cached = `${w}x${h}`;
      v = all.map((k, i) => params(k, i >= n - 2, w, h));
      // turn the short way between two keys
      for (let i = 1; i < n; i++) {
        const d = v[i]![3]! - v[i - 1]![3]!;
        v[i]![3]! -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
      }
    }
    let i = 0;
    while (i < n - 2 && t > all[i + 1]!.t) i++;
    // monotone cubic: smooth, and never swings past a key
    const slope = (j: number, c: number): number => {
      if (j === 0 || j >= n - 2) return 0;
      const a = (v[j]![c]! - v[j - 1]![c]!) / (all[j]!.t - all[j - 1]!.t);
      const b = (v[j + 1]![c]! - v[j]![c]!) / (all[j + 1]!.t - all[j]!.t);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    };
    const dt = all[i + 1]!.t - all[i]!.t;
    const u = Math.min(1, Math.max(0, (t - all[i]!.t) / dt));
    const u2 = u * u;
    const u3 = u2 * u;
    const q = v[0]!.map(
      (_, c) =>
        (2 * u3 - 3 * u2 + 1) * v[i]![c]! +
        (u3 - 2 * u2 + u) * dt * slope(i, c) +
        (-2 * u3 + 3 * u2) * v[i + 1]![c]! +
        (u3 - u2) * dt * slope(i + 1, c),
    );
    const target = new THREE.Vector3(q[0], q[1], q[2]);
    const dist = Math.exp(q[5]!);
    const position = new THREE.Vector3()
      .setFromSpherical(new THREE.Spherical(dist, q[4], q[3]))
      .add(target);
    return { position, target, dist, offX: (q[7]! * w) / 2, offY: (q[6]! * h) / 2 };
  };
}
