/**
 * Drag-to-place and tap-to-place for set-up items, shared by every experiment.
 *
 * Owner review (exp26 step 1): every placeable item must work with a tap, a touch drag and a
 * mouse drag, and the camera must not orbit while an item is held. Give every placeable group
 * these handlers; do not write per-item pointer code.
 */
import { useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { pointerClaim } from './viewControls';

/** the bench top: the pointer ray is followed on this plane while an item is carried */
export const BENCH_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
/** dropped closer than this (horizontally) to its zone, an item snaps into place, m */
export const SNAP_DISTANCE = 0.12;
/** pointer travel on the bench below which a press counts as a tap, m */
const TAP_TRAVEL = 0.02;

type Drag = { id: number; moved: number; pos: THREE.Vector3 };

export interface PlaceDragOptions {
  /** the item's snap zone (world) */
  at: THREE.Vector3;
  /** may the item be picked up now? (e.g. set-up stage and not placed yet) */
  canPick: () => boolean;
  /** tapped, or dropped near its zone: place it (the experiment may refuse, e.g. wrong order) */
  place: () => void;
}

/**
 * Returns pointer handlers to spread on the item's group, `held()` (where the pointer carries
 * it, once it has really moved, or null) for its useFrame, and `canPick` for cursor styling.
 */
export function usePlaceDrag(
  groupRef: RefObject<THREE.Object3D | null>,
  { at, canPick, place }: PlaceDragOptions,
) {
  const drag = useRef<Drag | null>(null);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const handlers = {
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      if (!canPick()) return;
      e.stopPropagation();
      pointerClaim.active = true; // the camera must not orbit while an item is held
      (e.target as unknown as Element).setPointerCapture?.(e.pointerId);
      drag.current = { id: e.pointerId, moved: 0, pos: (groupRef.current?.position ?? at).clone() };
    },
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      if (e.ray.intersectPlane(BENCH_PLANE, hit)) {
        d.moved += hit.distanceTo(d.pos);
        d.pos.copy(hit);
      }
    },
    onPointerUp: (e: ThreeEvent<PointerEvent>) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      drag.current = null;
      e.stopPropagation();
      const tapped = d.moved < TAP_TRAVEL;
      const near = Math.hypot(d.pos.x - at.x, d.pos.z - at.z) < SNAP_DISTANCE;
      if (tapped || near) place();
    },
  };
  const held = () => (drag.current && drag.current.moved > 0.01 ? drag.current.pos : null);
  return { handlers, held, canPick };
}
