import type * as THREE from 'three';

/** True if the object and all its ancestors are visible, i.e. it is actually drawn. */
export function isRendered(o: THREE.Object3D | null): boolean {
  for (let c = o; c; c = c.parent) if (!c.visible) return false;
  return true;
}

/**
 * Pointer-event filter for the Canvas: three.js ray-tests hidden meshes too, so a hidden
 * highlight box or flame could swallow a tap meant for something else. Keep only hits on
 * objects that are drawn.
 */
export function onlyRendered(hits: THREE.Intersection[]): THREE.Intersection[] {
  return hits.filter((h) => isRendered(h.object));
}
