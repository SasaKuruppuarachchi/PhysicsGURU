/** Geometry helpers: merging static parts with vertex colours so a whole prop is one draw call. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface ColoredPart {
  geometry: THREE.BufferGeometry;
  color: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
}

export function mergeColored(parts: ColoredPart[]): THREE.BufferGeometry {
  const geoms = parts.map((p) => {
    const g = (
      p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone()
    ) as THREE.BufferGeometry;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...(p.position ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rotation ?? [0, 0, 0]))),
      new THREE.Vector3(...(p.scale ?? [1, 1, 1])),
    );
    g.applyMatrix4(m);
    const c = new THREE.Color(p.color);
    const n = g.getAttribute('position').count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    // keep only the attributes every part has
    for (const name of Object.keys(g.attributes))
      if (!['position', 'normal', 'color'].includes(name)) g.deleteAttribute(name);
    return g;
  });
  const merged = mergeGeometries(geoms, false);
  if (!merged) throw new Error('mergeColored failed');
  merged.computeBoundingSphere();
  return merged;
}

/** A leg from a to b as a thin cylinder part. */
export function rodBetween(
  a: [number, number, number],
  b: [number, number, number],
  radius: number,
  color: string,
  segments = 6,
): ColoredPart {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const g = new THREE.CylinderGeometry(radius, radius, len, segments);
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    vb.clone().sub(va).normalize(),
  );
  const e = new THREE.Euler().setFromQuaternion(q);
  return { geometry: g, color, position: [mid.x, mid.y, mid.z], rotation: [e.x, e.y, e.z] };
}
