import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLORS, glass, lambert, vertexColored, water } from './palette';
import { mergeColored, rodBetween, type ColoredPart } from './geometry';

/**
 * Sizes of Searle's apparatus (local to the bench under the lagging box's centre), m. The rod
 * runs along x: its hot end in the steam chamber on the left, the coil on its right end.
 */
export const SEARLE = {
  /** the rod's axis height and its drawn radius (the sim's D is 3.5–4 cm) */
  rodY: 0.085,
  rodR: 0.0185,
  /** the rod outside the chamber: x from rodFrom to rodTo (0.2 m, as the sim) */
  rodFrom: -0.13,
  rodTo: 0.07,
  /** the coil on the last 5 cm */
  coilFrom: 0.02,
  /** the lagging box (open at the front so the rod shows) */
  box: { x0: -0.135, x1: 0.09, depth: 0.12, height: 0.15 },
  /** the steam chamber round the rod's left end */
  chamber: { x0: -0.18, x1: -0.13, r: 0.034 },
  /** thermometer holes T₁, T₂ (x; T₂ is d further) and the coil's tees T₃ (outlet), T₄ (inlet) */
  t1x: -0.105,
  t3x: 0.024,
  t4x: 0.066,
  /** the tees' top, where T₃ and T₄ stand */
  teeTop: 0.135,
  /** the outlet hose's end hangs here (front of the box) when not collecting */
  hoseDrain: new THREE.Vector3(0.0, 0.06, 0.12),
};

export interface SearleView {
  /** spare steam leaving the chamber's bottom, 0..1 */
  vent: number;
  /** water running from the outlet hose */
  flowing: boolean;
  /** where the outlet hose's end is (world, set by the scene) */
  hoseEnd: THREE.Vector3;
  /** how far the stream falls, m */
  streamLength: number;
}

export function createSearleView(): SearleView {
  return { vent: 0, flowing: false, hoseEnd: SEARLE.hoseDrain.clone(), streamLength: 0.05 };
}

/** A helix round the rod (the water coil). */
class Helix extends THREE.Curve<THREE.Vector3> {
  constructor(
    private x0: number,
    private x1: number,
    private r: number,
    private y: number,
    private turns: number,
  ) {
    super();
  }
  override getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    const a = t * this.turns * Math.PI * 2;
    return target.set(
      this.x0 + (this.x1 - this.x0) * t,
      this.y + this.r * Math.cos(a),
      this.r * Math.sin(a),
    );
  }
}

const puffGeom = new THREE.SphereGeometry(1, 8, 6);

/**
 * Searle's apparatus: a lagged copper rod in a wooden box (its front cut away so the rod and its
 * felt show), the steam chamber on its left end with the steam's inlet at the top and outlet at
 * the bottom, two thermometer holes in the rod, and the copper water coil on its right end with
 * glass tees for T₃ (outlet) and T₄ (inlet). Origin = bench under the box's centre.
 * Parts: searle_box, searle_rod, searle_coil, searle_vent, searle_stream.
 */
export function SearleRig({ view, spacing }: { view: SearleView; spacing: number }) {
  const S = SEARLE;
  const box = useMemo(() => {
    const { x0, x1, depth, height } = S.box;
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    const t = 0.008;
    const parts: ColoredPart[] = [
      // bottom, back, ends, lid (the front is open)
      {
        geometry: new THREE.BoxGeometry(w, t, depth),
        color: COLORS.wood,
        position: [cx, t / 2, 0],
      },
      {
        geometry: new THREE.BoxGeometry(w, height, t),
        color: COLORS.wood,
        position: [cx, height / 2, -depth / 2 + t / 2],
      },
      {
        geometry: new THREE.BoxGeometry(t, height, depth),
        color: COLORS.wood,
        position: [x0 + t / 2, height / 2, 0],
      },
      {
        geometry: new THREE.BoxGeometry(t, height, depth),
        color: COLORS.wood,
        position: [x1 - t / 2, height / 2, 0],
      },
      {
        geometry: new THREE.BoxGeometry(w, t, depth),
        color: COLORS.wood,
        position: [cx, height - t / 2, 0],
      },
      // felt lagging behind and under the rod
      {
        geometry: new THREE.BoxGeometry(w - 2 * t, height - 2 * t, depth * 0.45),
        color: '#c9c2b4',
        position: [cx, height / 2, -depth * 0.26],
      },
      // the steam chamber and its two pipes
      {
        geometry: new THREE.CylinderGeometry(
          S.chamber.r,
          S.chamber.r,
          S.chamber.x1 - S.chamber.x0,
          18,
        ).rotateZ(Math.PI / 2),
        color: COLORS.copperDark,
        position: [(S.chamber.x0 + S.chamber.x1) / 2, S.rodY, 0],
      },
      rodBetween(
        [S.chamber.x0 + 0.015, S.rodY + S.chamber.r, 0],
        [S.chamber.x0 + 0.015, S.rodY + S.chamber.r + 0.04, 0],
        0.005,
        COLORS.copper,
      ),
      rodBetween(
        [S.chamber.x0 + 0.03, S.rodY - S.chamber.r, 0],
        [S.chamber.x0 + 0.03, S.rodY - S.chamber.r - 0.03, 0],
        0.005,
        COLORS.copper,
      ),
      // a stand under the chamber
      {
        geometry: new THREE.BoxGeometry(0.03, S.rodY - S.chamber.r, 0.05),
        color: COLORS.wood,
        position: [S.chamber.x0 + 0.01, (S.rodY - S.chamber.r) / 2, 0],
      },
      // the tees on the coil, up through the lid
      rodBetween([S.t3x, S.rodY + 0.024, 0], [S.t3x, S.teeTop, 0], 0.006, COLORS.copper),
      rodBetween([S.t4x, S.rodY + 0.024, 0], [S.t4x, S.teeTop, 0], 0.006, COLORS.copper),
      // the side pipes of the tees: inlet to the back right, outlet to the front
      rodBetween(
        [S.t4x, S.teeTop - 0.012, 0],
        [S.t4x + 0.05, S.teeTop - 0.012, 0],
        0.004,
        COLORS.copper,
      ),
      rodBetween(
        [S.t3x, S.teeTop - 0.012, 0],
        [S.t3x, S.teeTop - 0.012, 0.075],
        0.004,
        COLORS.copper,
      ),
    ];
    return mergeColored(parts);
  }, [S]);
  const rod = useMemo(() => {
    const parts: ColoredPart[] = [
      {
        geometry: new THREE.CylinderGeometry(
          S.rodR,
          S.rodR,
          S.rodTo - S.chamber.x0 - 0.005,
          24,
        ).rotateZ(Math.PI / 2),
        color: COLORS.copper,
        position: [(S.rodTo + S.chamber.x0 + 0.005) / 2, S.rodY, 0],
      },
      // the two holes (dark rings at the top)
      ...[S.t1x, S.t1x + spacing].map((x): ColoredPart => ({
        geometry: new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 12),
        color: COLORS.black,
        position: [x, S.rodY + S.rodR - 0.001, 0],
      })),
    ];
    return mergeColored(parts);
  }, [S, spacing]);
  const coil = useMemo(
    () =>
      new THREE.TubeGeometry(
        new Helix(S.coilFrom, S.rodTo - 0.004, S.rodR + 0.004, S.rodY, 6),
        160,
        0.0035,
        8,
      ),
    [S],
  );
  const vent = useRef<THREE.Group>(null);
  const stream = useRef<THREE.Mesh>(null);
  const streamGeom = useMemo(
    () => new THREE.CylinderGeometry(0.0018, 0.0018, 1, 6).translate(0, -0.5, 0),
    [],
  );
  useFrame(({ clock }) => {
    const g = vent.current;
    if (g) {
      g.visible = view.vent > 0.02;
      g.children.forEach((c, i) => {
        const ph = (clock.elapsedTime * 0.8 + i / g.children.length) % 1;
        c.position.set(Math.sin(i * 2.1) * 0.006, -ph * 0.05, Math.cos(i * 1.7) * 0.006);
        c.scale.setScalar((0.004 + ph * 0.01) * (0.4 + 0.6 * view.vent));
      });
    }
    const s = stream.current;
    if (s) {
      s.visible = view.flowing;
      s.position.copy(view.hoseEnd);
      s.scale.set(1, Math.max(0.005, view.streamLength), 1);
    }
  });
  const puff = useMemo(() => {
    const m = lambert('#f4f8fb').clone();
    m.transparent = true;
    m.opacity = 0.55;
    m.depthWrite = false;
    return m;
  }, []);
  return (
    <group>
      <mesh name="searle_box" geometry={box} material={vertexColored()} castShadow receiveShadow />
      <mesh name="searle_rod" geometry={rod} material={vertexColored()} castShadow />
      <mesh name="searle_coil" geometry={coil} material={lambert(COLORS.copperDark)} />
      <group
        ref={vent}
        name="searle_vent"
        position={[S.chamber.x0 + 0.03, S.rodY - S.chamber.r - 0.03, 0]}
        userData={{ noCollide: true }}
      >
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} geometry={puffGeom} material={puff} />
        ))}
      </group>
      <mesh
        ref={stream}
        name="searle_stream"
        geometry={streamGeom}
        material={water()}
        userData={{ noCollide: true }}
      />
    </group>
  );
}

/** Sizes of the constant-level tank (local to its own floor centre), m. */
export const TANK = {
  w: 0.1,
  d: 0.08,
  h: 0.1,
  /** the water stands this high in the main part (the divider's top) */
  level: 0.07,
};

export interface TankView {
  /** the supply tap runs and the overflow spills */
  supply: boolean;
  /** water level below the divider's top (falls without the supply), m */
  drop: number;
}

/**
 * The constant-level apparatus: a glass tank with a divider. The tap fills the main part, which
 * spills over the divider into the overflow side, so its level is held; a pipe from its floor
 * feeds the coil. Origin = the tank's floor centre. Parts: tank_body, tank_water.
 */
export function ConstantLevelTank({ view }: { view: TankView }) {
  const T = TANK;
  const frame = useMemo(
    () =>
      mergeColored([
        // the divider
        {
          geometry: new THREE.BoxGeometry(0.003, T.level, T.d * 0.96),
          color: COLORS.steelDark,
          position: [T.w * 0.15, T.level / 2, 0],
        },
        // supply tap pipe over the main part, overflow pipe out of the side, feed pipe below
        rodBetween([-T.w * 0.3, T.h + 0.04, 0], [-T.w * 0.3, T.h - 0.01, 0], 0.004, COLORS.steel),
        rodBetween([T.w * 0.35, 0.01, 0], [T.w * 0.35, -0.04, 0], 0.004, COLORS.steel),
        rodBetween([-T.w * 0.2, 0.0, 0], [-T.w * 0.2, -0.03, 0], 0.004, COLORS.steel),
      ]),
    [T],
  );
  const main = useRef<THREE.Mesh>(null);
  const tapStream = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (main.current) main.current.scale.y = Math.max(0.01, T.level - view.drop);
    if (tapStream.current) tapStream.current.visible = view.supply;
  });
  const fill = useMemo(
    () => new THREE.BoxGeometry(T.w * 0.62, 1, T.d * 0.94).translate(0, 0.5, 0),
    [T],
  );
  return (
    <group>
      <mesh name="tank_body" material={glass()} position={[0, T.h / 2, 0]}>
        <boxGeometry args={[T.w, T.h, T.d]} />
      </mesh>
      <mesh geometry={frame} material={vertexColored()} />
      <mesh
        ref={main}
        name="tank_water"
        geometry={fill}
        material={water()}
        position={[-T.w * 0.17, 0.002, 0]}
      />
      <mesh material={water()} position={[T.w * 0.33, 0.006, 0]}>
        <boxGeometry args={[T.w * 0.3, 0.01, T.d * 0.94]} />
      </mesh>
      <mesh
        ref={tapStream}
        material={water()}
        position={[-T.w * 0.3, (T.h - 0.01 + T.level) / 2, 0]}
        userData={{ noCollide: true }}
      >
        <cylinderGeometry args={[0.0015, 0.0015, T.h - 0.01 - T.level, 6]} />
      </mesh>
    </group>
  );
}

/** A clamp stand whose clamp holds the tank at `clampY()` (it slides with the head). */
export function TankStand({ clampY }: { clampY: () => number }) {
  const base = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.12, 0.012, 0.1),
          color: COLORS.black,
          position: [0, 0.006, 0],
        },
        rodBetween([0, 0.012, -0.03], [0, 0.4, -0.03], 0.005, COLORS.steel),
      ]),
    [],
  );
  const clamp = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (clamp.current) clamp.current.position.y = clampY();
  });
  return (
    <group>
      <mesh geometry={base} material={vertexColored()} castShadow />
      <mesh ref={clamp} material={lambert(COLORS.steelDark)} position={[0, 0.2, -0.015]}>
        <boxGeometry args={[0.02, 0.012, 0.03]} />
      </mesh>
    </group>
  );
}

/** Vernier callipers lying on the bench, jaws open to `gap` m. Origin = the main scale's zero.
 * Parts: calliper_body. */
export function Callipers({ gap }: { gap: number }) {
  const body = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.2, 0.003, 0.016),
          color: COLORS.steel,
          position: [0.09, 0.0015, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.006, 0.003, 0.05),
          color: COLORS.steel,
          position: [-0.003, 0.0015, 0.025],
        },
      ]),
    [],
  );
  const slider = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.04, 0.005, 0.02),
          color: COLORS.steelDark,
          position: [0.02, 0.0025, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.006, 0.004, 0.05),
          color: COLORS.steelDark,
          position: [0.003, 0.002, 0.025],
        },
      ]),
    [],
  );
  return (
    <group>
      <mesh name="calliper_body" geometry={body} material={vertexColored()} castShadow />
      <mesh geometry={slider} material={vertexColored()} position={[gap, 0, 0]} />
    </group>
  );
}
