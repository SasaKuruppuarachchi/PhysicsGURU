import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLORS, glass, vertexColored, water } from './palette';
import { mergeColored, rodBetween } from './geometry';
import { Tripod } from './Tripod';
import { Burner } from './Burner';
import type { BurnerView } from './views';
import { GEN_PARAMS } from '../sim/steamGenerator';

/** Sizes of the steam generator on its tripod (local to the floor centre under it), m. */
export const GEN = {
  tripodH: 0.15,
  r: 0.06,
  h: 0.13,
  /** the can's floor and top */
  base: 0.152,
  top: 0.282,
  /** the water's surface inside (half full) */
  waterY: 0.212,
  /** the pressure tube (x), its lower end under the water, and its open top */
  tubeX: -0.03,
  tubeBottom: 0.172,
  tubeTop: 0.212 + GEN_PARAMS.tubeAbove,
  /** the steam outlet through the stopper (x), and the generator's thermometer (x, z) */
  outletX: 0.025,
  thermoX: -0.004,
  thermoZ: 0.024,
};

export interface SteamGeneratorView {
  burner: BurnerView;
  /** water pushed up the pressure tube above the can's water, m */
  head: number;
  /** the pressure tube's lower end is in the water (else it hangs above it) */
  tubeDeep: boolean;
  /** water spurting from the pressure tube's top */
  boilingOver: boolean;
}

export function createGeneratorView(): SteamGeneratorView {
  return {
    burner: { lit: false, highlight: false },
    head: 0,
    tubeDeep: true,
    boilingOver: false,
  };
}

const unitTube = new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0);

/**
 * A steam generator: a steel can half full of water on a tripod and gauze over a Bunsen burner,
 * with a rubber stopper carrying the long pressure tube (its water column rises with the steam's
 * pressure), the steam outlet and a thermometer hole. Origin = floor centre under the tripod.
 * Parts: generator_can, generator_tube, generator_column. Shared by sheets 29 and 31.
 */
export function SteamGenerator({ view, lite }: { view: SteamGeneratorView; lite: boolean }) {
  const column = useRef<THREE.Mesh>(null);
  const tube = useRef<THREE.Group>(null);
  const spurt = useRef<THREE.Mesh>(null);
  const can = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.CylinderGeometry(GEN.r, GEN.r, GEN.h, 24),
          color: COLORS.steel,
          position: [0, GEN.base + GEN.h / 2, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(GEN.r * 1.03, GEN.r * 1.03, 0.008, 24),
          color: COLORS.steelDark,
          position: [0, GEN.top, 0],
        },
        // the rubber stopper
        {
          geometry: new THREE.CylinderGeometry(0.035, 0.032, 0.016, 18),
          color: COLORS.black,
          position: [0, GEN.top + 0.008, 0],
        },
        // the outlet stub through the stopper
        {
          geometry: new THREE.CylinderGeometry(0.004, 0.004, 0.03, 8),
          color: COLORS.glass,
          position: [GEN.outletX, GEN.top + 0.015, 0],
        },
      ]),
    [],
  );
  const mats = useMemo(() => {
    const g = glass().clone();
    g.depthWrite = false;
    return { glass: g, water: water(), body: vertexColored() };
  }, []);
  useFrame(({ clock }) => {
    const c = column.current;
    if (c) {
      // from the tube's lower end to the can's water plus the head (seen above the stopper)
      const top = Math.min(GEN.tubeTop, GEN.waterY + view.head);
      const bottom = view.tubeDeep ? GEN.tubeBottom : GEN.tubeBottom + 0.06;
      c.visible = view.tubeDeep && top > bottom;
      c.position.y = bottom;
      c.scale.set(0.0026, Math.max(1e-4, top - bottom), 0.0026);
    }
    if (tube.current) tube.current.position.y = view.tubeDeep ? 0 : 0.06;
    const s = spurt.current;
    if (s) {
      s.visible = view.boilingOver;
      if (s.visible) {
        const p = (clock.elapsedTime * 2.2) % 1;
        s.position.set(GEN.tubeX + 0.006 * p, GEN.tubeTop + 0.01 + 0.03 * p, 0);
        s.scale.setScalar(0.004 * (1 - 0.5 * p));
      }
    }
  });
  return (
    <group>
      <Tripod height={GEN.tripodH} ringRadius={0.065} />
      <group name="generator_burner">
        <Burner view={view.burner} lite={lite} />
      </group>
      <mesh name="generator_can" geometry={can} material={mats.body} castShadow />
      <group ref={tube} name="generator_tube">
        <mesh
          geometry={unitTube}
          material={mats.glass}
          position={[GEN.tubeX, GEN.tubeBottom, 0]}
          scale={[0.0042, GEN.tubeTop - GEN.tubeBottom, 0.0042]}
          renderOrder={3}
        />
      </group>
      <mesh
        ref={column}
        name="generator_column"
        geometry={unitTube}
        material={mats.water}
        position={[GEN.tubeX, GEN.tubeBottom, 0]}
        userData={{ noCollide: true }}
      />
      <mesh ref={spurt} material={mats.water} visible={false} userData={{ noCollide: true }}>
        <sphereGeometry args={[1, 8, 6]} />
      </mesh>
    </group>
  );
}

/**
 * A glass tube through the given points (world or parent coordinates), as one merged mesh of
 * straight pieces. Used for the delivery tube.
 */
export function BentTube({
  points,
  radius = 0.0035,
  color = COLORS.glass,
}: {
  points: THREE.Vector3[];
  radius?: number;
  color?: string;
}) {
  const geom = useMemo(
    () =>
      mergeColored(
        points.slice(1).map((b, i) => {
          const a = points[i]!;
          return rodBetween([a.x, a.y, a.z], [b.x, b.y, b.z], radius, color, 8);
        }),
      ),
    [points, radius, color],
  );
  return <mesh geometry={geom} material={vertexColored()} />;
}
