import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLORS, glass, lambert, vertexColored, water } from './palette';
import { mergeColored, rodBetween } from './geometry';

/**
 * The steam trap with its jet (sheet 29), local to the jet's tip: the jet runs straight up, bends
 * back to the trap's bottom; the trap's inlet is at its top.
 */
export const TRAP = {
  /** the trap's axis from the tip (x, z), m */
  dx: -0.042,
  dz: -0.007,
  /** the jet's straight part, and the trap's centre, radius, height and inlet top */
  jetUp: 0.07,
  bodyY: 0.13,
  r: 0.018,
  h: 0.06,
  inletTop: 0.18,
};

/** The jacket (a large glass vessel the calorimeter stands in on its wedges). */
export const JACKET = { r: 0.05, h: 0.1, floor: 0.004 };
/** The ice container: the calorimeter stands in a dry beaker packed round with ice. */
export const ICE_BOX = { r: 0.056, h: 0.075, floor: 0.004 };

export interface SteamTrapView {
  /** water on the jet tip, g */
  drop: number;
  /** 0 … 1 steam blowing from the tip into the air */
  steam: number;
  /** the steam spits drops (the tube is not yet warm through) */
  spitting: boolean;
}

export function createTrapView(): SteamTrapView {
  return { drop: 0, steam: 0, spitting: false };
}

/** radius of a water drop of `g` grams, m (drawn 1.4× so a phone shows it) */
const dropRadius = (g: number) => 1.4 * Math.cbrt((3 * g * 1e-6) / (4 * Math.PI));

/**
 * Steam trap and jet. Origin = the jet's tip. Parts: trap_body, trap_jet, trap_drop.
 * The glass is see-through; condensed water stands in the trap's bottom.
 */
export function SteamTrap({ view }: { view: SteamTrapView }) {
  const drop = useRef<THREE.Mesh>(null);
  const puffs = useRef<THREE.Group>(null);
  const jet = useMemo(
    () =>
      mergeColored([
        rodBetween([0, 0, 0], [0, TRAP.jetUp, 0], 0.0025, COLORS.glass, 8),
        rodBetween(
          [0, TRAP.jetUp, 0],
          [TRAP.dx, TRAP.bodyY - TRAP.h / 2, TRAP.dz],
          0.0025,
          COLORS.glass,
          8,
        ),
        rodBetween(
          [TRAP.dx, TRAP.bodyY + TRAP.h / 2, TRAP.dz],
          [TRAP.dx, TRAP.inletTop, TRAP.dz],
          0.003,
          COLORS.glass,
          8,
        ),
        // the trap's rubber stopper
        {
          geometry: new THREE.CylinderGeometry(0.012, 0.011, 0.01, 12),
          color: COLORS.black,
          position: [TRAP.dx, TRAP.bodyY + TRAP.h / 2, TRAP.dz],
        },
      ]),
    [],
  );
  const mats = useMemo(() => {
    const g = glass().clone();
    g.depthWrite = false;
    const steam = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    return { glass: g, water: water(), steam };
  }, []);
  useFrame(({ clock }) => {
    const d = drop.current;
    if (d) {
      d.visible = view.drop > 0.004;
      const r = dropRadius(view.drop);
      d.scale.setScalar(r);
      d.position.y = -r * 0.8;
    }
    const p = puffs.current;
    if (p) {
      p.visible = view.steam > 0.02;
      if (p.visible)
        p.children.forEach((c, i) => {
          const k = (clock.elapsedTime * (view.spitting ? 1.6 : 1) + i / p.children.length) % 1;
          c.position.set(0.004 * Math.sin((k + i) * 7), -0.004 - 0.03 * k, 0.004 * Math.cos(i));
          c.scale.setScalar(0.003 + 0.01 * k);
          ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
            0.5 * (1 - k) * view.steam;
        });
    }
  });
  return (
    <group>
      <mesh name="trap_jet" geometry={jet} material={vertexColored()} castShadow />
      <mesh
        name="trap_body"
        material={mats.glass}
        position={[TRAP.dx, TRAP.bodyY, TRAP.dz]}
        renderOrder={3}
      >
        <cylinderGeometry args={[TRAP.r, TRAP.r, TRAP.h, 18]} />
      </mesh>
      <mesh
        material={mats.water}
        position={[TRAP.dx, TRAP.bodyY - TRAP.h / 2 + 0.004, TRAP.dz]}
        userData={{ noCollide: true }}
      >
        <cylinderGeometry args={[TRAP.r * 0.92, TRAP.r * 0.92, 0.008, 18]} />
      </mesh>
      <mesh ref={drop} name="trap_drop" material={mats.water} userData={{ noCollide: true }}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
      <group ref={puffs} userData={{ noCollide: true }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} material={mats.steam.clone()}>
            <sphereGeometry args={[1, 6, 5]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** A clamp stand whose arm (along +z, `arm` long) rides at the height `armY()` reads. */
export function TrapStand({ arm, armY }: { arm: number; armY: () => number }) {
  const ref = useRef<THREE.Group>(null);
  const fixed = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.08, 0.01, 0.1),
          color: COLORS.black,
          position: [0, 0.005, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.38, 8),
          color: COLORS.steel,
          position: [0, 0.19, 0],
        },
      ]),
    [],
  );
  const moving = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.016, 0.016, 0.016),
          color: COLORS.steelDark,
          position: [0, 0, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.008, 0.008, arm - 0.02),
          color: COLORS.steelDark,
          position: [0, 0, (arm - 0.02) / 2],
        },
        {
          geometry: new THREE.BoxGeometry(0.03, 0.02, 0.012),
          color: COLORS.rubber,
          position: [0, 0, arm - 0.02],
        },
      ]),
    [arm],
  );
  useFrame(() => {
    if (ref.current) ref.current.position.y = armY();
  });
  return (
    <group>
      <mesh geometry={fixed} material={vertexColored()} castShadow />
      <group ref={ref}>
        <mesh geometry={moving} material={vertexColored()} castShadow />
      </group>
    </group>
  );
}

/** An open glass vessel (the jacket). Origin = floor centre. */
export function Jacket() {
  const mat = useMemo(() => {
    const g = glass().clone();
    g.depthWrite = false;
    g.side = THREE.DoubleSide;
    return g;
  }, []);
  return (
    <group>
      <mesh name="jacket_body" material={mat} position={[0, JACKET.h / 2, 0]} renderOrder={2}>
        <cylinderGeometry args={[JACKET.r, JACKET.r, JACKET.h, 24, 1, true]} />
      </mesh>
      <mesh
        material={mat}
        position={[0, JACKET.floor / 2, 0]}
        userData={{ base: true, floor: true }}
      >
        <cylinderGeometry args={[JACKET.r, JACKET.r, JACKET.floor, 24]} />
      </mesh>
    </group>
  );
}

/** A glass vessel packed with ice round a dry space for the calorimeter. Origin = floor centre. */
export function IceBox() {
  const glassMat = useMemo(() => {
    const g = glass().clone();
    g.depthWrite = false;
    g.side = THREE.DoubleSide;
    return g;
  }, []);
  const ice = useMemo(() => {
    const parts = [];
    for (let ring = 0; ring < 3; ring++)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + ring * 0.4;
        const r = 0.041 + 0.006 * ((i + ring) % 2);
        const s = 0.012 + 0.003 * ((i * 7 + ring) % 3);
        parts.push({
          geometry: new THREE.BoxGeometry(s, s, s),
          color: COLORS.ice,
          position: [Math.cos(a) * r, ICE_BOX.floor + s / 2 + ring * 0.016, Math.sin(a) * r] as [
            number,
            number,
            number,
          ],
          rotation: [a, a * 2, 0] as [number, number, number],
        });
      }
    return mergeColored(parts);
  }, []);
  const iceMat = useMemo(() => lambert(COLORS.ice), []);
  return (
    <group>
      <mesh name="icebox_body" material={glassMat} position={[0, ICE_BOX.h / 2, 0]} renderOrder={2}>
        <cylinderGeometry args={[ICE_BOX.r, ICE_BOX.r, ICE_BOX.h, 24, 1, true]} />
      </mesh>
      <mesh material={glassMat} position={[0, ICE_BOX.floor / 2, 0]} userData={{ base: true }}>
        <cylinderGeometry args={[ICE_BOX.r, ICE_BOX.r, ICE_BOX.floor, 24]} />
      </mesh>
      <mesh geometry={ice} material={iceMat} userData={{ noCollide: true }} />
    </group>
  );
}
