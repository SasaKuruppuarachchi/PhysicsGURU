import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { ThermometerSpec } from '../sim/instruments';
import { threadFraction } from '../sim/instruments';
import type { ThermometerView } from './views';
import { thermometerScaleTiles, scaleStyleFor } from './textures';
import { COLORS, glass, lambert, basic } from './palette';
import { Highlight } from './Highlight';

/** Height above the bulb centre of the scale's lowest mark, m. */
export const THERMO_ZERO_Y = 0.03;

/** Local y of the top of the thread for a temperature (m). Used by the reading camera. */
export function threadTopY(spec: ThermometerSpec, temp: number): number {
  const len = ((spec.max - spec.min) * spec.mmPerDegree) / 1000;
  return THERMO_ZERO_Y + threadFraction(spec, temp) * len;
}

export function thermometerLength(spec: ThermometerSpec): number {
  return THERMO_ZERO_Y + ((spec.max - spec.min) * spec.mmPerDegree) / 1000 + 0.02;
}

const threadGeom = new THREE.CylinderGeometry(0.0011, 0.0011, 1, 6).translate(0, 0.5, 0);

/**
 * Liquid-in-glass thermometer. Origin = bulb centre; the scale faces +z and sits `scaleGapMm`
 * behind the thread, so looking from above or below shows real parallax.
 * Parts: thermo_glass, thermo_thread, thermo_scale.
 */
export function Thermometer({ spec, view }: { spec: ThermometerSpec; view: ThermometerView }) {
  const thread = useRef<THREE.Mesh>(null);
  const total = thermometerLength(spec);
  const tiles = useMemo(() => thermometerScaleTiles(spec), [spec]);
  const st = scaleStyleFor(spec);
  const mPerDeg = spec.mmPerDegree / 1000;
  const gap = spec.scaleGapMm / 1000;

  const tileMaterials = useMemo(
    () => tiles.map((t) => new THREE.MeshBasicMaterial({ map: t.texture, toneMapped: false })),
    [tiles],
  );

  useFrame(() => {
    if (thread.current) thread.current.scale.y = Math.max(0.0005, threadTopY(spec, view.temp));
  });

  return (
    <group>
      <mesh
        name="thermo_glass"
        position={[0, total / 2 - 0.004, 0]}
        material={glass()}
        renderOrder={2}
      >
        <cylinderGeometry args={[0.0034, 0.0034, total, 10]} />
      </mesh>
      <mesh material={lambert(COLORS.mercury)}>
        <sphereGeometry args={[0.0042, 12, 8]} />
      </mesh>
      <mesh
        name="thermo_thread"
        ref={thread}
        geometry={threadGeom}
        material={lambert(COLORS.mercury)}
        position={[0, 0, 0.0004]}
      />
      <group name="thermo_scale" position={[0, 0, -gap]}>
        {tiles.map((t, i) => {
          const h = (t.to - t.from) * mPerDeg;
          const w = h * (st.width / (((t.to - t.from) / spec.division) * st.pxPerDiv));
          const y = THERMO_ZERO_Y + (t.from - spec.min) * mPerDeg + h / 2;
          return (
            <mesh key={i} position={[w / 2 - 0.0025, y, 0]} material={tileMaterials[i]}>
              <planeGeometry args={[w, h]} />
            </mesh>
          );
        })}
      </group>
      <mesh position={[0, total - 0.002, 0]} material={basic(COLORS.steelDark)}>
        <sphereGeometry args={[0.0036, 8, 6]} />
      </mesh>
      <Highlight view={view} position={[0, total / 2, 0]} size={[0.02, total + 0.01, 0.02]} />
    </group>
  );
}

/**
 * The reading view looks this far to the right of the thread, m, so the thermometer and its
 * numbers sit left of centre, clear of the eye control and tip on the right of the screen.
 */
export const READ_VIEW_SHIFT = 0.006;
