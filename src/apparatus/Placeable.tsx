import { useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { usePlaceDrag } from './placement';

/** Pose of an item waiting in the tray: turned by `turn` about y, then tilted by `tilt` about the
 * base edge at x = −pivot (for items that cannot stand upright on the bench). */
export interface TrayPose {
  turn: number;
  tilt: number;
  pivot: number;
}

/**
 * A set-up item that sits at its snap zone when placed, or in the tray when not. During set-up it
 * can be tapped (tap-to-place) or dragged onto its zone (src/apparatus/placement.ts). Name it
 * `part:<id>` so the layout check (LAYOUT_RULES) sees it.
 */
export function Placeable({
  name,
  at,
  tray,
  trayPose,
  isPlaced,
  canPick,
  place,
  onTap,
  hideInTray,
  children,
}: {
  name: string;
  at: THREE.Vector3;
  tray: THREE.Vector3;
  trayPose?: TrayPose;
  isPlaced: () => boolean;
  canPick: () => boolean;
  place: () => void;
  /** tap handler outside the set-up stage (e.g. light the burner) */
  onTap?: () => void;
  /** an item left in the tray is hidden while this is true (e.g. after the set-up stage) */
  hideInTray?: () => boolean;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const first = useRef(true);
  const pose = useRef(1); // 1 = lying in the tray pose, 0 = upright
  const { handlers, held, canPick: settable } = usePlaceDrag(ref, { at, canPick, place });
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const placed = isPlaced();
    g.visible = placed || !hideInTray?.();
    const h = held();
    const k = first.current ? 1 : 1 - Math.exp(-delta * 6);
    first.current = false;
    // stands up as soon as it is picked up or placed
    pose.current += ((placed || h ? 0 : 1) - pose.current) * k;
    if (trayPose && turn.current && tilt.current) {
      turn.current.rotation.y = trayPose.turn * pose.current;
      tilt.current.rotation.z = trayPose.tilt * pose.current;
    }
    if (h) {
      g.position.set(h.x, 0.03, h.z);
      return;
    }
    g.position.lerp(placed ? at : tray, k);
  });
  const pivot = trayPose?.pivot ?? 0;
  return (
    <group
      ref={ref}
      name={name}
      {...handlers}
      onClick={(e) => {
        if (e.delta > 6) return; // the end of a look-around drag, not a tap
        if (onTap && !settable()) {
          e.stopPropagation();
          onTap();
        }
      }}
      onPointerOver={() => {
        if (settable() || onTap) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      <group ref={turn}>
        <group position={[-pivot, 0, 0]}>
          <group ref={tilt}>
            <group position={[pivot, 0, 0]}>{children}</group>
          </group>
        </group>
      </group>
    </group>
  );
}
