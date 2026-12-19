/**
 * Apparatus for the ice experiments (sheet 28, later the dew point): wooden supports, the bowl of
 * small ice pieces, filter paper, and the pieces themselves (the one in the tongs and those in
 * the water). Components read their view objects only; positions of the path come as props.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { IceView } from './views';
import { COLORS, glass, lambert, water } from './palette';
import { mergeColored } from './geometry';

/** Three conical wooden supports under the calorimeter (insulating). Origin: on the bench. */
export const SUPPORTS = { height: 0.012, ring: 0.02, radius: 0.007 };

export function WoodenSupports() {
  const geom = useMemo(
    () =>
      mergeColored(
        [0, 1, 2].map((i) => {
          const a = (i * 2 * Math.PI) / 3 + Math.PI / 6;
          const g = new THREE.ConeGeometry(SUPPORTS.radius, SUPPORTS.height, 10).translate(
            Math.cos(a) * SUPPORTS.ring,
            SUPPORTS.height / 2,
            Math.sin(a) * SUPPORTS.ring,
          );
          return { geometry: g, color: COLORS.wood };
        }),
      ),
    [],
  );
  return <mesh name="supports_body" geometry={geom} material={lambert(COLORS.wood)} castShadow />;
}

/** A glass beaker of small ice pieces. Origin: centre of its base on the bench. */
export const ICE_BOWL = { radius: 0.034, height: 0.06 };

export function IceBowl() {
  const cubes = useMemo(() => {
    // a fixed heap of pieces (the bowl always holds "a sufficient quantity", as on the sheet)
    const g = new THREE.BoxGeometry(1, 1, 1);
    const parts = [];
    let k = 0;
    for (let layer = 0; layer < 3; layer++)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + layer * 0.5;
        const r = 0.012 + 0.008 * ((i + layer) % 2);
        const s = 0.011 + 0.003 * ((k++ * 7) % 3) * 0.5;
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(Math.cos(a) * r, 0.0125 + layer * 0.011, Math.sin(a) * r),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(a, a * 0.7, 0)),
          new THREE.Vector3(s, s, s),
        );
        parts.push({ geometry: g.clone().applyMatrix4(m), color: COLORS.ice });
      }
    return mergeColored(parts);
  }, []);
  const iceMat = useMemo(
    () =>
      new THREE.MeshLambertMaterial({
        color: COLORS.ice,
        transparent: true,
        opacity: 0.85,
        emissive: '#9cc9e0',
        emissiveIntensity: 0.25,
      }),
    [],
  );
  const R = ICE_BOWL.radius;
  const H = ICE_BOWL.height;
  return (
    <group>
      <mesh name="icebowl_body" position={[0, H / 2, 0]} material={glass()} renderOrder={2}>
        <cylinderGeometry args={[R, R, H, 20, 1, true]} />
      </mesh>
      <mesh position={[0, 0.001, 0]} material={glass()}>
        <cylinderGeometry args={[R, R, 0.002, 20]} />
      </mesh>
      <mesh position={[0, 0.005, 0]} material={water()}>
        <cylinderGeometry args={[R * 0.95, R * 0.95, 0.006, 20]} />
      </mesh>
      <mesh name="icebowl_ice" geometry={cubes} material={iceMat} />
    </group>
  );
}

/** Folded filter paper lying on the bench. Origin: centre, on the bench. */
export const FILTER_PAPER = { w: 0.09, d: 0.07, t: 0.002 };

export function FilterPaper() {
  return (
    <mesh
      name="paper_body"
      position={[0, FILTER_PAPER.t / 2, 0]}
      material={lambert(COLORS.paper)}
      receiveShadow
    >
      <boxGeometry args={[FILTER_PAPER.w, FILTER_PAPER.t, FILTER_PAPER.d]} />
    </mesh>
  );
}

const cubeGeom = new THREE.BoxGeometry(1, 1, 1);
let iceMaterial: THREE.MeshLambertMaterial | null = null;
function iceMat(): THREE.MeshLambertMaterial {
  return (iceMaterial ??= new THREE.MeshLambertMaterial({
    color: COLORS.ice,
    transparent: true,
    opacity: 0.9,
    emissive: '#9cc9e0',
    emissiveIntensity: 0.3,
  }));
}

/**
 * The piece in the tongs on its way: bowl → (filter paper) → over the calorimeter → lowered to
 * the water. World positions of the path come from the experiment's layout.
 */
export function IceHeld({
  view,
  bowl,
  paper,
  above,
  waterY,
}: {
  view: IceView;
  bowl: THREE.Vector3;
  paper: THREE.Vector3;
  above: THREE.Vector3;
  /** world height of the water surface now */
  waterY: () => number;
}) {
  const group = useRef<THREE.Group>(null);
  const piece = useRef<THREE.Mesh>(null);
  const from = useRef(new THREE.Vector3().copy(bowl));
  const last = useRef<IceView['held']>('none');
  const at = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    g.visible = view.held !== 'none';
    if (view.held === 'none') {
      last.current = 'none';
      return;
    }
    if (view.held !== last.current) {
      from.current.copy(last.current === 'none' ? bowl : g.position);
      last.current = view.held;
    }
    if (view.held === 'lowering') {
      target.set(above.x, waterY() + view.heldSize / 2 + view.height, above.z);
      g.position.copy(target);
    } else {
      const to = view.held === 'bowl' ? bowl : view.held === 'paper' ? paper : above;
      const p = Math.min(1, view.progress);
      at.lerpVectors(from.current, to, p);
      // carried in a small arc
      at.y += Math.sin(p * Math.PI) * 0.04;
      g.position.copy(at);
    }
    const s = Math.max(0.004, view.heldSize);
    piece.current?.scale.set(s, s, s);
  });
  return (
    <group ref={group} name="ice_held" visible={false} userData={{ noCollide: true }}>
      <mesh ref={piece} geometry={cubeGeom} material={iceMat()} />
      {/* tongs: two thin arms meeting at the piece */}
      <mesh position={[-0.006, 0.05, 0]} rotation={[0, 0, 0.12]} material={lambert(COLORS.steel)}>
        <boxGeometry args={[0.0025, 0.1, 0.004]} />
      </mesh>
      <mesh position={[0.006, 0.05, 0]} rotation={[0, 0, -0.12]} material={lambert(COLORS.steel)}>
        <boxGeometry args={[0.0025, 0.1, 0.004]} />
      </mesh>
    </group>
  );
}

/**
 * Pieces in the calorimeter water, in its local frame: floating at the surface, or held under by
 * the gauze stirrer. Seen through the open lid or the cross-section (`visible()`).
 */
export function IceInWater({
  view,
  surfaceY,
  visible,
}: {
  view: IceView;
  /** local height of the water surface now */
  surfaceY: () => number;
  visible: () => boolean;
}) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const SLOTS = [
    [0.006, -0.008],
    [-0.012, 0.01],
    [0.014, 0.012],
    [-0.004, -0.016],
    [0.0, 0.004],
    [-0.016, -0.004],
  ] as const;
  useFrame(({ clock }) => {
    const show = visible();
    const y = surfaceY();
    SLOTS.forEach(([x, z], i) => {
      const m = refs.current[i];
      if (!m) return;
      const s = view.inWater[i] ?? 0;
      m.visible = show && s > 0.0015;
      if (!m.visible) return;
      m.scale.set(s, s, s);
      // floating: about a tenth above the surface; pushed under: just below the surface
      const bob = 0.0006 * Math.sin(clock.elapsedTime * 2 + i);
      m.position.set(x, (view.submerged ? y - s * 0.9 : y - s * 0.4) + bob, z);
      m.rotation.y = i * 0.9;
    });
  });
  return (
    <group name="ice_in_water" userData={{ noCollide: true }}>
      {SLOTS.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          geometry={cubeGeom}
          material={iceMat()}
          visible={false}
          renderOrder={2}
        />
      ))}
    </group>
  );
}
