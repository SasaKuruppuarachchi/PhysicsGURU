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

/**
 * One merged geometry's pieces, each as its local box and placement: the layout check tests
 * these oriented boxes (a tripod leg, a clamp arm), not the box around the whole prop.
 */
export interface GeometryPiece {
  min: [number, number, number];
  max: [number, number, number];
  /** Matrix4 elements: the piece's placement inside the merged geometry */
  matrix: number[];
}

export function mergeColored(parts: ColoredPart[]): THREE.BufferGeometry {
  const pieces: GeometryPiece[] = [];
  const geoms = parts.map((p) => {
    const g = (
      p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone()
    ) as THREE.BufferGeometry;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...(p.position ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rotation ?? [0, 0, 0]))),
      new THREE.Vector3(...(p.scale ?? [1, 1, 1])),
    );
    if (!p.geometry.boundingBox) p.geometry.computeBoundingBox();
    const b = p.geometry.boundingBox!;
    pieces.push({ min: b.min.toArray(), max: b.max.toArray(), matrix: m.elements.slice() });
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
  merged.userData.pieces = pieces;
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
