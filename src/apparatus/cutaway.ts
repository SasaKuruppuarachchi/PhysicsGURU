import * as THREE from 'three';

/**
 * Cross-section ("cutaway") support: a world-space clipping plane that removes the half of an
 * apparatus facing the camera (z > c). `amount` 0 → nothing cut, 1 → cut at the apparatus axis.
 * The plane sweeps in from the front, so the cut opens like a wipe. Needs
 * `renderer.localClippingEnabled`.
 */
export interface Cut {
  plane: THREE.Plane;
  planes: THREE.Plane[];
  /** world z of the apparatus axis */
  axisZ: number;
}

const DEPTH = 0.09; // further than the largest radius in front of the axis
const NONE: THREE.Plane[] = [];

export function createCut(axisZ = 0): Cut {
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), axisZ + DEPTH);
  return { plane, planes: [plane], axisZ };
}

/** Moves the plane and switches clipping on the given materials (off when nothing is cut). */
export function applyCut(cut: Cut, amount: number, materials: THREE.Material[]): void {
  const a = Math.min(1, Math.max(0, amount));
  cut.plane.constant = cut.axisZ + DEPTH * (1 - a); // keeps z ≤ constant
  const planes = a > 0.005 ? cut.planes : NONE;
  for (const m of materials) if (m.clippingPlanes !== planes) m.clippingPlanes = planes;
}
