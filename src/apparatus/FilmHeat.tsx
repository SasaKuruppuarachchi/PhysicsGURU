/**
 * Two samples side by side in the dark, with the heat that flows into each from below: for the
 * detailed theory animations (D78), where "twice the mass needs twice the heat" has to be seen.
 * The number of arrows is the amount of heat, to scale between the two sides.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { StudyClock, StudyView } from '../engine/study';
import { Flow, type FilmClock } from './FilmSet';
import { COLORS } from './palette';

/** away from the bench, where the dark hides everything else */
export const PAIR_AT = new THREE.Vector3(0, 1.6, 0.9);
/** middle of each side, m from the middle */
const SIDE = 0.05;
const EDGE = 0.028;
export const PAIR_VIEW: StudyView = {
  target: [PAIR_AT.x, PAIR_AT.y + 0.002, PAIR_AT.z],
  dir: [0, 0.16, 1],
  fit: { w: 0.2, h: 0.17 },
};
/** where words belong: over (k = 1) or under (k = -1) a side */
export const pairPoint = (side: -1 | 1, k: 1 | -1 = 1) =>
  PAIR_AT.clone().add(new THREE.Vector3(side * SIDE, k === 1 ? 0.058 : -0.062, 0));

export interface Sample {
  /** blocks of the same size, one on the other */
  blocks: 1 | 2;
  kind: 'metal' | 'copper' | 'water' | 'liquid' | 'ice';
  /** arrows on their way at once: the heat, to the same scale on both sides */
  heat: number;
}

const LOOK = {
  metal: { color: '#9aa3ab', opacity: 1 },
  copper: { color: COLORS.copper, opacity: 1 },
  water: { color: '#4fb4e6', opacity: 0.7 },
  liquid: { color: '#e0b64a', opacity: 0.75 },
  ice: { color: '#e8f6ff', opacity: 0.8 },
} as const;
const MAX = 14;

export function HeatPair({
  clock,
  pair,
}: {
  clock: StudyClock;
  /** the two samples of this step, or null where they are not shown */
  pair: (part: number, step: number) => readonly [Sample, Sample] | null;
}) {
  const group = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => [0, 1].map(() => new THREE.MeshLambertMaterial({ transparent: true, fog: false })),
    [],
  );
  /** runs while the step does; the arrows must not stand still when the scene does */
  const run = useMemo<FilmClock>(() => ({ t: 0 }), []);
  useFrame(() => {
    const p = pair(clock.part, clock.step);
    group.current!.visible = !!p;
    run.t = clock.u * 9;
    if (!p) return;
    p.forEach((s, i) => {
      const m = mats[i]!;
      m.color.set(LOOK[s.kind].color);
      m.opacity = LOOK[s.kind].opacity;
      group.current!.children[2 * i + 1]!.visible = s.blocks === 2;
    });
  }, -2);
  return (
    <>
      <group ref={group} position={PAIR_AT.toArray()}>
        {[0, 1].flatMap((i) =>
          [0, 1].map((k) => (
            <mesh
              key={`${i}${k}`}
              material={mats[i]}
              position={[i ? SIDE : -SIDE, k * (EDGE + 0.0008), 0]}
            >
              <boxGeometry args={[EDGE, EDGE, EDGE]} />
            </mesh>
          )),
        )}
      </group>
      <Flow
        clock={run}
        n={2 * MAX}
        kind="arrow"
        color="#ffc04d"
        at={(i, t, out) => {
          const p = pair(clock.part, clock.step);
          const side = i < MAX ? 0 : 1;
          const k = i % MAX;
          if (!p || k >= p[side]!.heat) return false;
          // as many lanes as fit under the block, then more rows
          const n = p[side]!.heat;
          const lanes = n <= 3 ? n : n <= 6 ? 3 : 4;
          const lane = k % lanes;
          const s = (t * 0.45 + Math.floor(k / lanes) / Math.ceil(n / lanes)) % 1;
          out.x = PAIR_AT.x + (side ? SIDE : -SIDE) + (lane - (lanes - 1) / 2) * 0.0095;
          out.y = PAIR_AT.y - 0.056 + 0.046 * s;
          out.z = PAIR_AT.z + EDGE / 2 + 0.001;
          out.a = Math.PI / 2;
          out.s = 0.0095 * Math.min(1, Math.sin(Math.PI * s) * 3);
          return true;
        }}
      />
    </>
  );
}
