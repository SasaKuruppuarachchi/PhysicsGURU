import { useMemo } from 'react';
import * as THREE from 'three';
import { COLORS, vertexColored } from './palette';
import { mergeColored, rodBetween, type ColoredPart } from './geometry';
import { gauzeTexture } from './textures';

const gauzeMat = () => new THREE.MeshLambertMaterial({ map: gauzeTexture() });

/** Tripod with an optional wire gauze on top. Origin = floor centre. One merged mesh + gauze. */
export function Tripod({
  height,
  ringRadius = 0.07,
  gauze = true,
}: {
  height: number;
  ringRadius?: number;
  gauze?: boolean;
}) {
  const geom = useMemo(() => {
    const parts: ColoredPart[] = [
      {
        geometry: new THREE.TorusGeometry(ringRadius, 0.004, 6, 28),
        color: COLORS.steelDark,
        position: [0, height - 0.004, 0],
        rotation: [Math.PI / 2, 0, 0],
      },
    ];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const top: [number, number, number] = [
        Math.cos(a) * ringRadius,
        height - 0.004,
        Math.sin(a) * ringRadius,
      ];
      const foot: [number, number, number] = [
        Math.cos(a) * ringRadius * 1.45,
        0,
        Math.sin(a) * ringRadius * 1.45,
      ];
      parts.push(rodBetween(top, foot, 0.0045, COLORS.steelDark));
    }
    return mergeColored(parts);
  }, [height, ringRadius]);
  const mat = useMemo(() => gauzeMat(), []);
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow />
      {gauze && (
        <mesh
          position={[0, height + 0.0015, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mat}
          receiveShadow
        >
          <planeGeometry args={[ringRadius * 2.2, ringRadius * 2.2]} />
        </mesh>
      )}
    </group>
  );
}

/** Asbestos screen: a board on two feet. Origin = floor centre. */
export function AsbestosScreen({ view }: { view?: { highlight: boolean } }) {
  const geom = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.006, 0.17, 0.2),
          color: COLORS.screen,
          position: [0, 0.095, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.05, 0.01, 0.012),
          color: COLORS.steelDark,
          position: [0, 0.005, -0.08],
        },
        {
          geometry: new THREE.BoxGeometry(0.05, 0.01, 0.012),
          color: COLORS.steelDark,
          position: [0, 0.005, 0.08],
        },
      ]),
    [],
  );
  void view;
  return <mesh geometry={geom} material={vertexColored()} castShadow receiveShadow />;
}
