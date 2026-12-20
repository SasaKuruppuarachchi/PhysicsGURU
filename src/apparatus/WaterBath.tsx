import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLORS, glass, vertexColored, water } from './palette';
import { mergeColored } from './geometry';

/** A 600 ml beaker: inner radius and height, m. */
export const BATH_R = 0.045;
export const BATH_H = 0.12;
/** the water surface above the beaker's floor, m */
export const BATH_WATER_H = 0.095;

export interface WaterBathView {
  /** the stirrer is moving */
  stirring: boolean;
}

/**
 * A beaker of water on the gauze with a coil of insulated wire on a wooden frame in it and a
 * ring stirrer that bobs while stirring. Origin = centre of the beaker's floor. Parts:
 * bath_beaker, bath_water, bath_coil, bath_stirrer. (Sheet 34; sheet 25 reuses it without the coil.)
 */
export function WaterBath({
  view,
  coil: withCoil = true,
}: {
  view: WaterBathView;
  coil?: boolean;
}) {
  const stirrer = useRef<THREE.Group>(null);
  const coil = useMemo(() => {
    const turns = new THREE.CylinderGeometry(0.016, 0.016, 0.045, 18, 1, true);
    return mergeColored([
      // the wooden frame standing on the floor, the copper winding round it
      {
        geometry: new THREE.BoxGeometry(0.008, 0.075, 0.008),
        color: COLORS.wood,
        position: [0, 0.0375, 0],
      },
      { geometry: turns, color: COLORS.copperDark, position: [0, 0.04, 0] },
      {
        geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.004, 16),
        color: COLORS.wood,
        position: [0, 0.016, 0],
      },
      {
        geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.004, 16),
        color: COLORS.wood,
        position: [0, 0.064, 0],
      },
    ]);
  }, []);
  const ring = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.TorusGeometry(BATH_R * 0.78, 0.0018, 6, 28).rotateX(Math.PI / 2),
          color: COLORS.steelDark,
          position: [0, 0, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.0018, 0.0018, BATH_H + 0.05, 6),
          color: COLORS.steelDark,
          position: [BATH_R * 0.78, (BATH_H + 0.05) / 2, 0],
        },
      ]),
    [],
  );
  useFrame(({ clock }) => {
    const g = stirrer.current;
    if (!g) return;
    const lift = view.stirring ? 0.025 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 7)) : 0;
    g.position.y = 0.012 + lift;
  });
  return (
    <group>
      <mesh name="bath_beaker" position={[0, BATH_H / 2, 0]} material={glass()} renderOrder={2}>
        <cylinderGeometry args={[BATH_R, BATH_R, BATH_H, 24, 1, true]} />
      </mesh>
      <mesh
        name="bath_water"
        position={[0, BATH_WATER_H / 2, 0]}
        material={water()}
        renderOrder={1}
      >
        <cylinderGeometry args={[BATH_R * 0.97, BATH_R * 0.97, BATH_WATER_H, 24]} />
      </mesh>
      {withCoil && (
        <mesh
          name="bath_coil"
          geometry={coil}
          material={vertexColored()}
          position={[-0.008, 0, 0]}
        />
      )}
      <group ref={stirrer} name="bath_stirrer">
        <mesh geometry={ring} material={vertexColored()} />
      </group>
    </group>
  );
}
