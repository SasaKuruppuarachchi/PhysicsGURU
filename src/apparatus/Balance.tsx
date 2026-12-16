import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { BalanceView } from './views';
import { COLORS, lambert, vertexColored } from './palette';
import { mergeColored } from './geometry';
import { beamTexture } from './textures';
import { FOUR_BEAM } from '../sim/instruments';
import { Highlight } from './Highlight';

export const BALANCE = {
  pivot: new THREE.Vector3(0, 0.1, 0),
  beamLength: 0.2,
  beamX0: -0.02,
  beamGap: 0.016,
  pan: new THREE.Vector3(-0.15, 0.075, 0),
};

/** Labels on each beam (digits only). */
const LABELS: [number, (i: number) => string][] = [
  [1, (i) => String(i * 100)],
  [1, (i) => String(i * 10)],
  [1, (i) => String(i)],
  [10, (i) => (i / 100).toFixed(1)],
];

/** Rider x position on beam b for notch i (local to the beam group). */
export function riderX(b: number, i: number): number {
  const beam = FOUR_BEAM[b]!;
  const margin = (40 / 2048) * BALANCE.beamLength;
  return BALANCE.beamX0 + margin + (i / (beam.positions - 1)) * (BALANCE.beamLength - 2 * margin);
}

/**
 * Four-beam balance. Origin = centre of the base. Beams pivot together; the pointer on the right
 * shows balance. Parts: balance_base, balance_beams, balance_rider_0..3, balance_pointer, balance_pan.
 */
export function Balance({ view }: { view: BalanceView }) {
  const beams = useRef<THREE.Group>(null);
  const riders = useRef<(THREE.Mesh | null)[]>([]);
  const pan = useRef<THREE.Group>(null);
  const base = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.3, 0.022, 0.11),
          color: COLORS.black,
          position: [-0.02, 0.011, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.018, 0.08, 0.018),
          color: COLORS.steelDark,
          position: [0, 0.062, -0.035],
        },
        // zero mark plate for the pointer
        {
          geometry: new THREE.BoxGeometry(0.006, 0.05, 0.012),
          color: COLORS.white,
          position: [0.215, 0.1, -0.036],
        },
        {
          geometry: new THREE.BoxGeometry(0.008, 0.002, 0.013),
          color: COLORS.black,
          position: [0.215, 0.1, -0.036],
        },
        {
          geometry: new THREE.BoxGeometry(0.006, 0.085, 0.006),
          color: COLORS.steelDark,
          position: [0.215, 0.05, -0.036],
        },
      ]),
    [],
  );
  const beamMats = useMemo(
    () =>
      FOUR_BEAM.map((b, i) => {
        const [every, label] = LABELS[i]!;
        return new THREE.MeshBasicMaterial({
          map: beamTexture(b.positions, every, label),
          toneMapped: false,
        });
      }),
    [],
  );

  useFrame(() => {
    const g = beams.current;
    if (g) {
      // pan heavy (pointer > 0) → the pan (left of the pivot) goes down and the pointer end on
      // the right goes up: a positive (anticlockwise) tilt.
      const target = 0.07 * view.pointer;
      g.rotation.z += (target - g.rotation.z) * 0.15;
      view.panOffset = Math.sin(g.rotation.z) * (BALANCE.pan.x - BALANCE.pivot.x);
      if (pan.current) pan.current.position.y = BALANCE.pan.y + view.panOffset;
    }
    view.riders.forEach((n, b) => {
      const m = riders.current[b];
      if (m) m.position.x = riderX(b, n);
    });
  });

  return (
    <group>
      <mesh
        name="balance_base"
        geometry={base}
        material={vertexColored()}
        castShadow
        receiveShadow
      />
      <group
        name="balance_pan"
        ref={pan}
        position={BALANCE.pan.toArray()}
        userData={{ part: 'balancePan' }} // its own part in the layout check (it carries loads)
      >
        <mesh material={lambert(COLORS.steel)} castShadow>
          <cylinderGeometry args={[0.055, 0.05, 0.005, 24]} />
        </mesh>
        {/* the stem moves with the pan and slides into the base (a fixed stem poked through the
            pan when it went down) */}
        <mesh position={[0, -0.0325, 0]} material={lambert(COLORS.steelDark)}>
          <cylinderGeometry args={[0.004, 0.004, 0.06, 8]} />
        </mesh>
      </group>
      <group name="balance_beams" ref={beams} position={BALANCE.pivot.toArray()}>
        <mesh position={[-0.08, -0.002, -0.035]} material={lambert(COLORS.steelDark)}>
          <boxGeometry args={[0.16, 0.006, 0.006]} />
        </mesh>
        {FOUR_BEAM.map((_, b) => {
          const y = 0.03 - b * BALANCE.beamGap;
          return (
            <group key={b} position={[0, y, -0.03 + b * 0.006]}>
              <mesh
                position={[BALANCE.beamX0 + BALANCE.beamLength / 2, 0, 0]}
                material={beamMats[b]}
              >
                <boxGeometry args={[BALANCE.beamLength, 0.01, 0.004]} />
              </mesh>
              <mesh
                name={`balance_rider_${b}`}
                ref={(m) => {
                  riders.current[b] = m;
                }}
                position={[riderX(b, 0), 0.007, 0.002]}
                material={lambert(b === 3 ? COLORS.brass : COLORS.copperDark)}
                castShadow
              >
                <boxGeometry args={[0.006, 0.014, 0.008]} />
              </mesh>
            </group>
          );
        })}
        <mesh
          name="balance_pointer"
          position={[0.205, 0, -0.03]}
          material={lambert(COLORS.mercury)}
        >
          <boxGeometry args={[0.03, 0.003, 0.003]} />
        </mesh>
      </group>
      <Highlight view={view} position={[0.02, 0.09, 0]} size={[0.34, 0.12, 0.13]} />
    </group>
  );
}
