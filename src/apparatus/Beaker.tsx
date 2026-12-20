import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { BeakerView } from './views';
import { COLORS, glass, lambert, water } from './palette';

const R = 0.032;
const H = 0.09;
/** the beaker's radius, m: its middle is this far from the origin (the pouring lip) */
export const BEAKER_R = R;
const rimGeom = new THREE.TorusGeometry(R, 0.0012, 6, 28).rotateX(Math.PI / 2);
const fillGeom = new THREE.CylinderGeometry(R * 0.94, R * 0.94, 1, 20).translate(0, 0.5, 0);

/**
 * Water beaker that tilts about its lip to pour. Origin = lip (pivot), so the stream starts here.
 * Parts: beaker_body, beaker_water, beaker_stream.
 */
export function Beaker({
  view,
  streamLength,
  tint,
}: {
  view: BeakerView;
  streamLength: number;
  /** colour of the liquid (sheet 27: coconut oil); water when not given */
  tint?: string;
}) {
  const liquid = useMemo(() => {
    if (!tint) return water();
    const m = water().clone();
    m.color.set(tint);
    return m;
  }, [tint]);
  const tilt = useRef<THREE.Group>(null);
  const fill = useRef<THREE.Mesh>(null);
  const stream = useRef<THREE.Mesh>(null);
  const streamGeom = useMemo(
    () => new THREE.CylinderGeometry(0.0022, 0.0016, 1, 6).translate(0, -0.5, 0),
    [],
  );
  useFrame(({ clock }) => {
    if (tilt.current) tilt.current.rotation.z = view.tilt * 1.9;
    if (fill.current) {
      fill.current.visible = view.fill > 0.01;
      fill.current.scale.y = Math.max(0.001, view.fill * H * 0.85);
    }
    const s = stream.current;
    if (s) {
      s.visible = view.pouring;
      s.scale.set(1 + 0.15 * Math.sin(clock.elapsedTime * 30), streamLength, 1);
    }
  });
  return (
    <group>
      <group ref={tilt}>
        <group position={[R, -H, 0]}>
          <mesh name="beaker_body" position={[0, H / 2, 0]} material={glass()} renderOrder={2}>
            <cylinderGeometry args={[R, R, H, 20, 1, true]} />
          </mesh>
          {/* the rim and the base: a clear glass beaker shows by its edges */}
          <mesh
            name="beaker_rim"
            geometry={rimGeom}
            material={lambert(COLORS.steel)}
            position={[0, H, 0]}
          />
          <mesh
            name="beaker_base"
            geometry={rimGeom}
            material={lambert(COLORS.steel)}
            position={[0, 0.001, 0]}
          />
          <mesh
            name="beaker_water"
            ref={fill}
            geometry={fillGeom}
            material={liquid}
            position={[0, 0.002, 0]}
          />
        </group>
      </group>
      <mesh
        name="beaker_stream"
        ref={stream}
        geometry={streamGeom}
        material={liquid}
        visible={false}
      />
    </group>
  );
}
