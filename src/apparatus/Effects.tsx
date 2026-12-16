import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { softSpriteTexture } from './textures';
import type { HeaterView, PiecesView, SplashView } from './views';
import { COLORS, lambert } from './palette';

/** Steam wisps from the heater vent: a few billboard sprites rising and fading. */
export function Steam({
  view,
  origin,
  count,
}: {
  view: HeaterView;
  origin: THREE.Vector3;
  count: number;
}) {
  const group = useRef<THREE.Group>(null);
  const mat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: softSpriteTexture(),
        color: '#ffffff',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    [],
  );
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => i / count), [count]);
  useFrame(({ clock }) => {
    const g = group.current;
    if (!g) return;
    g.visible = view.steam > 0.02;
    if (!g.visible) return;
    g.children.forEach((c, i) => {
      const p = (clock.elapsedTime * 0.45 + seeds[i]!) % 1;
      c.position.set(origin.x + Math.sin((p + i) * 6) * 0.01 * p, origin.y + p * 0.12, origin.z);
      const s = 0.02 + p * 0.05;
      c.scale.set(s, s, s);
      (c as THREE.Sprite).material.opacity = 0.55 * (1 - p) * view.steam;
    });
  });
  return (
    <group ref={group}>
      {seeds.map((_, i) => (
        <sprite key={i} material={mat.clone()} />
      ))}
    </group>
  );
}

/** Water droplets thrown up when the sample is dumped too fast. Plays once per view.count change. */
export function Splash({ view, origin }: { view: SplashView; origin: THREE.Vector3 }) {
  const group = useRef<THREE.Group>(null);
  const last = useRef(view.count);
  const start = useRef(-1);
  const dirs = useMemo(
    () =>
      Array.from(
        { length: 10 },
        (_, i) =>
          new THREE.Vector3(Math.cos(i * 2.4) * 0.6, 1.5 + (i % 3) * 0.3, Math.sin(i * 2.4) * 0.6),
      ),
    [],
  );
  const mat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: softSpriteTexture(),
        color: COLORS.water,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  useFrame(({ clock }) => {
    const g = group.current;
    if (!g) return;
    if (view.count !== last.current) {
      last.current = view.count;
      start.current = clock.elapsedTime;
    }
    const t = start.current < 0 ? 99 : clock.elapsedTime - start.current;
    g.visible = t < 0.8;
    if (!g.visible) return;
    g.children.forEach((c, i) => {
      const d = dirs[i]!;
      c.position.set(
        origin.x + d.x * 0.08 * t,
        origin.y + d.y * 0.25 * t - 2.5 * t * t,
        origin.z + d.z * 0.08 * t,
      );
      c.scale.setScalar(0.008);
    });
  });
  return (
    <group ref={group} visible={false}>
      {dirs.map((_, i) => (
        <sprite key={i} material={mat} />
      ))}
    </group>
  );
}

const PIECES = 22;

/**
 * Sample pieces (one InstancedMesh). Neutral grey on purpose: colour must not reveal the hidden
 * material. In the heater they rest at the bottom of the sample tube (seen in the cross-section);
 * on release each piece runs down the tube into the chute, along the chute and falls from the
 * outlet into the calorimeter, staggered; inside: a small pile.
 */
export function Pieces({
  view,
  tube,
  chuteStart,
  from,
  to,
  visibleInside,
  visibleInHeater,
}: {
  view: PiecesView;
  /** bottom centre of the sample tube (world) */
  tube: THREE.Vector3;
  /** where the chute leaves the tube (world) */
  chuteStart: THREE.Vector3;
  /** chute outlet (world) */
  from: THREE.Vector3;
  to: () => THREE.Vector3;
  visibleInside: () => boolean;
  visibleInHeater: () => boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const pile = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => {
        const a = i * 2.39996;
        const r = 0.006 + 0.018 * Math.sqrt(i / PIECES);
        return new THREE.Vector3(Math.cos(a) * r, 0.006 + (i % 3) * 0.004, Math.sin(a) * r);
      }),
    [],
  );
  const inTube = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => {
        const a = i * 2.39996;
        const r = 0.004 + 0.011 * Math.sqrt((i % 8) / 8);
        return new THREE.Vector3(
          Math.cos(a) * r,
          0.005 + Math.floor(i / 8) * 0.008,
          Math.sin(a) * r,
        );
      }),
    [],
  );
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const m = ref.current;
    if (!m) return;
    if (
      (view.where === 'heater' && !visibleInHeater()) ||
      (view.where === 'calorimeter' && !visibleInside())
    ) {
      m.visible = false;
      return;
    }
    m.visible = true;
    const dest = to();
    for (let i = 0; i < PIECES; i++) {
      if (view.where === 'calorimeter') {
        tmp.position.copy(dest).add(pile[i]!);
      } else {
        const q =
          view.where === 'heater'
            ? 0
            : Math.max(0, Math.min(1, view.progress * 1.6 - (i / PIECES) * 0.6));
        const side = ((i % 5) - 2) * 0.0018; // spread across the chute's width
        if (q < 0.15) {
          // down the tube to the chute mouth
          a.copy(tube).add(inTube[i]!);
          b.copy(chuteStart).setZ(chuteStart.z + side);
          tmp.position.lerpVectors(a, b, q / 0.15);
        } else if (q < 0.7) {
          // along the chute
          a.copy(chuteStart).setZ(chuteStart.z + side);
          b.copy(from).setZ(from.z + side);
          tmp.position.lerpVectors(a, b, (q - 0.15) / 0.55);
        } else {
          // out of the outlet and down into the water (accelerating)
          const f = (q - 0.7) / 0.3;
          b.copy(dest).add(pile[i]!);
          tmp.position.set(
            from.x + (b.x - from.x) * f,
            from.y + (b.y - from.y) * f * f,
            from.z + side + (b.z - from.z - side) * f,
          );
        }
      }
      tmp.scale.setScalar(1);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, PIECES]}
      material={lambert('#8c96a3')}
      frustumCulled={false}
      castShadow
    >
      <icosahedronGeometry args={[0.0045, 0]} />
    </instancedMesh>
  );
}
