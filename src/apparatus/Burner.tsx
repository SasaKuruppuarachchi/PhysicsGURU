import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { BurnerView } from './views';
import { COLORS, additive, vertexColored } from './palette';
import { mergeColored } from './geometry';
import { Highlight } from './Highlight';

export const BURNER_TOP = 0.122;

/** Bunsen burner with an animated flame. Origin = centre of the base. Parts: burner_body, burner_flame. */
export function Burner({ view, lite }: { view: BurnerView; lite: boolean }) {
  const flame = useRef<THREE.Group>(null);
  const body = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.CylinderGeometry(0.038, 0.042, 0.012, 20),
          color: COLORS.black,
          position: [0, 0.006, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.11, 10),
          color: COLORS.brass,
          position: [0, 0.067, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.0115, 0.0115, 0.016, 10),
          color: COLORS.steelDark,
          position: [0, 0.03, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.004, 0.004, 0.05, 8),
          color: COLORS.brass,
          position: [0.03, 0.018, 0],
          rotation: [0, 0, Math.PI / 2],
        },
        {
          geometry: new THREE.CylinderGeometry(0.0055, 0.0055, 0.04, 8),
          color: COLORS.rubber,
          position: [0.07, 0.018, 0],
          rotation: [0, 0, Math.PI / 2],
        },
      ]),
    [],
  );
  useFrame(({ clock }) => {
    const f = flame.current;
    if (!f) return;
    f.visible = view.lit;
    if (!view.lit) return;
    const t = clock.elapsedTime;
    const flicker = lite ? 1 : 1 + 0.08 * Math.sin(t * 23) + 0.05 * Math.sin(t * 37 + 1.3);
    f.scale.set(1, flicker, 1);
  });
  return (
    <group>
      <mesh name="burner_body" geometry={body} material={vertexColored()} castShadow />
      <group
        name="burner_flame"
        ref={flame}
        position={[0, BURNER_TOP, 0]}
        visible={false}
        userData={{ noCollide: true }} // a flame is not solid: it plays on the gauze
      >
        <mesh position={[0, 0.026, 0]} material={additive(COLORS.flameOuter, 0.55)}>
          <coneGeometry args={[0.012, 0.052, 12, 1, true]} />
        </mesh>
        <mesh position={[0, 0.013, 0]} material={additive(COLORS.flameInner, 0.8)}>
          <coneGeometry args={[0.0065, 0.026, 10, 1, true]} />
        </mesh>
      </group>
      <Highlight view={view} position={[0, 0.07, 0]} size={[0.1, 0.15, 0.1]} />
    </group>
  );
}
