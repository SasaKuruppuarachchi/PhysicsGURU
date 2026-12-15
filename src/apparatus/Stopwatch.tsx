import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { StopwatchView } from './views';
import { COLORS, lambert, vertexColored } from './palette';
import { mergeColored } from './geometry';
import { stopwatchFaceTexture } from './textures';
import { Highlight } from './Highlight';

/** Mechanical stopwatch on a little stand, face towards +z. Parts: stopwatch_body, stopwatch_hand. */
export function Stopwatch({ view }: { view: StopwatchView }) {
  const hand = useRef<THREE.Group>(null);
  const body = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.CylinderGeometry(0.032, 0.032, 0.012, 28),
          color: COLORS.steel,
          rotation: [Math.PI / 2, 0, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.004, 0.004, 0.01, 8),
          color: COLORS.steelDark,
          position: [0, 0.037, 0],
        },
        {
          geometry: new THREE.TorusGeometry(0.007, 0.0018, 6, 14),
          color: COLORS.steelDark,
          position: [0, 0.047, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.02, 0.004, 0.025),
          color: COLORS.black,
          position: [0, -0.034, -0.012],
          rotation: [0.6, 0, 0],
        },
      ]),
    [],
  );
  const faceMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: stopwatchFaceTexture(), toneMapped: false }),
    [],
  );
  useFrame(() => {
    if (hand.current) hand.current.rotation.z = -((view.elapsed % 60) / 60) * Math.PI * 2;
  });
  return (
    <group rotation={[-0.35, 0, 0]}>
      <mesh name="stopwatch_body" geometry={body} material={vertexColored()} castShadow />
      <mesh position={[0, 0, 0.0062]} material={faceMat}>
        <circleGeometry args={[0.029, 32]} />
      </mesh>
      <group name="stopwatch_hand" ref={hand} position={[0, 0, 0.0068]}>
        <mesh position={[0, 0.011, 0]} material={lambert(COLORS.mercury)}>
          <boxGeometry args={[0.0014, 0.026, 0.0008]} />
        </mesh>
        <mesh material={lambert(COLORS.black)}>
          <cylinderGeometry args={[0.0022, 0.0022, 0.001, 10]} />
        </mesh>
      </group>
      <Highlight view={view} position={[0, 0.005, 0]} size={[0.08, 0.1, 0.03]} />
    </group>
  );
}
