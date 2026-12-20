/**
 * Circuit apparatus for the metre bridge (sheet 33, reused by 34): the bridge board with its
 * wire and metre scale, a plug-type resistance box, the unknown coil, a Leclanché cell, plug keys,
 * a centre-zero galvanometer, the protective resistor with its key, the jockey and connecting
 * wires. Each takes a view object read every frame (rendering reads state, owns no physics).
 * Static pieces are merged into one vertex-coloured mesh per part.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLORS, glass, lambert, vertexColored } from './palette';
import { mergeColored, rodBetween, type ColoredPart } from './geometry';
import { galvoDialTexture, metreScaleTexture } from './textures';

type V3 = [number, number, number];

const BASE_H = 0.02;
const STRIP_H = 0.004;
const STRIP_TOP = BASE_H + STRIP_H;
const POST_H = 0.014;
const POST_TOP = STRIP_TOP + POST_H;
const BACK_Z = -0.03;

/** Bridge geometry (local to the board; the wire runs along x, 0 cm at x = −0.5). */
export const BRIDGE = {
  length: 1.12,
  depth: 0.13,
  wireY: BASE_H + 0.006,
  wireZ: 0.042,
  posts: {
    A: [-0.515, POST_TOP, 0.0] as V3,
    B: [0.515, POST_TOP, 0.0] as V3,
    O: [0, POST_TOP, BACK_Z] as V3,
    gapL1: [-0.31, POST_TOP, BACK_Z] as V3,
    gapL2: [-0.21, POST_TOP, BACK_Z] as V3,
    gapR1: [0.21, POST_TOP, BACK_Z] as V3,
    gapR2: [0.31, POST_TOP, BACK_Z] as V3,
  },
};

/** x on the board of a point l cm along the wire */
export function wireX(cm: number): number {
  return -0.5 + cm / 100;
}

const KEY_TOP = 0.012 + POST_H;
export const KEY = { a: [-0.026, KEY_TOP, 0] as V3, b: [0.026, KEY_TOP, 0] as V3 };
export const BOX = {
  w: 0.2,
  h: 0.045,
  left: [-0.09, 0.045 + POST_H, 0.018] as V3,
  right: [0.09, 0.045 + POST_H, 0.018] as V3,
};
export const COIL = {
  left: [-0.038, 0.012 + POST_H, 0.012] as V3,
  right: [0.038, 0.012 + POST_H, 0.012] as V3,
};
export const CELL = { plus: [0, 0.148, 0] as V3, minus: [0.026, 0.142, 0.012] as V3 };
export const GALVO = {
  a: [-0.042, 0.04 + POST_H, 0.032] as V3,
  b: [0.042, 0.04 + POST_H, 0.032] as V3,
};
export const PROTECT = {
  a: [-0.034, 0.03 + POST_H, 0.014] as V3,
  b: [0.034, 0.03 + POST_H, 0.014] as V3,
};

const BAKELITE = '#3a2a22';
const EBONITE = '#1f2328';
const TERRACOTTA = '#b8643c';
const ZINC = '#9aa3ab';

function post(at: V3, h = POST_H): ColoredPart[] {
  return [
    {
      geometry: new THREE.CylinderGeometry(0.0055, 0.0065, h, 10),
      color: COLORS.brass,
      position: [at[0], at[1] - h / 2, at[2]],
    },
    {
      geometry: new THREE.CylinderGeometry(0.0072, 0.0072, 0.003, 10),
      color: COLORS.brass,
      position: [at[0], at[1] - 0.004, at[2]],
    },
  ];
}

function box(w: number, h: number, d: number, color: string, at: V3): ColoredPart {
  return { geometry: new THREE.BoxGeometry(w, h, d), color, position: at };
}

/** The bridge board: base, copper strips with the two gaps, posts, the wire and the scale. */
export function BridgeBoard() {
  const geom = useMemo(() => {
    const L = BRIDGE.length;
    const y = BASE_H + STRIP_H / 2;
    const parts: ColoredPart[] = [
      box(L, BASE_H, BRIDGE.depth, COLORS.wood, [0, BASE_H / 2, 0.005]),
      // back strips: left, middle (with O), right; the gaps are between them
      box(0.23, STRIP_H, 0.02, COLORS.copper, [-0.415, y, BACK_Z]),
      box(0.42, STRIP_H, 0.02, COLORS.copper, [0, y, BACK_Z]),
      box(0.23, STRIP_H, 0.02, COLORS.copper, [0.415, y, BACK_Z]),
      // end strips down to the wire ends (A and B)
      box(0.03, STRIP_H, 0.09, COLORS.copper, [-0.515, y, 0.005]),
      box(0.03, STRIP_H, 0.09, COLORS.copper, [0.515, y, 0.005]),
      // the wire, stretched just above the board between the end strips
      rodBetween(
        [wireX(0) - 0.01, BRIDGE.wireY, BRIDGE.wireZ],
        [wireX(100) + 0.01, BRIDGE.wireY, BRIDGE.wireZ],
        0.0009,
        COLORS.steel,
      ),
      ...Object.values(BRIDGE.posts).flatMap((p) => post(p)),
    ];
    return mergeColored(parts);
  }, []);
  const scale = useMemo(() => {
    const m = new THREE.MeshLambertMaterial({ map: metreScaleTexture() });
    return m;
  }, []);
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow receiveShadow name="board" />
      <mesh
        name="scale"
        material={scale}
        position={[0, BASE_H + 0.0004, 0.06]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[1.0 + (2 * 6 * 1.0) / 4096, 0.024]} />
      </mesh>
    </group>
  );
}

export interface PlugView {
  /** per plug: pulled out */
  out: boolean[];
}

/** A plug-type resistance box: a row of brass blocks with plugs between them. */
export function ResistanceBox({ view, coils }: { view: PlugView; coils: readonly number[] }) {
  const n = coils.length;
  const pitch = 0.0145;
  const x0 = -((n - 1) * pitch) / 2;
  const geom = useMemo(() => {
    const parts: ColoredPart[] = [
      box(BOX.w, BOX.h - 0.004, 0.07, COLORS.wood, [0, (BOX.h - 0.004) / 2, 0]),
      box(BOX.w, 0.004, 0.07, EBONITE, [0, BOX.h - 0.002, 0]),
      ...Array.from({ length: n + 1 }, (_, i) =>
        box(0.0105, 0.006, 0.018, COLORS.brass, [x0 + (i - 0.5) * pitch, BOX.h + 0.003, -0.006]),
      ),
      ...post(BOX.left, POST_H),
      ...post(BOX.right, POST_H),
    ];
    return mergeColored(parts);
  }, [n, x0]);
  const plugs = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, delta) => {
    const k = 1 - Math.exp(-delta * 10);
    plugs.current.forEach((g, i) => {
      if (!g) return;
      const out = view.out[i] ? 1 : 0;
      g.userData.t = (g.userData.t ?? out) + (out - (g.userData.t ?? out)) * k;
      const t = g.userData.t as number;
      g.position.y = BOX.h + 0.006 + t * 0.028;
      g.position.z = -0.006 + t * 0.03;
      g.rotation.x = t * 1.1;
    });
  });
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow name="box" />
      {coils.map((_, i) => (
        <group
          key={i}
          ref={(g) => {
            plugs.current[i] = g;
          }}
          position={[x0 + i * pitch, BOX.h + 0.006, -0.006]}
        >
          <Plug />
        </group>
      ))}
    </group>
  );
}

/** One brass plug with a black knob (its tip at the group origin). */
function Plug() {
  const geom = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.CylinderGeometry(0.003, 0.0015, 0.008, 8),
          color: COLORS.brass,
          position: [0, 0.002, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.0052, 0.0052, 0.012, 10),
          color: EBONITE,
          position: [0, 0.012, 0],
        },
      ]),
    [],
  );
  return <mesh geometry={geom} material={vertexColored()} name="plug" />;
}

/** The unknown resistance: a coil of wire on a bobbin on a small base. */
export function UnknownCoil() {
  const geom = useMemo(() => {
    const bobbin = new THREE.CylinderGeometry(0.017, 0.017, 0.05, 18);
    const cheek = new THREE.CylinderGeometry(0.022, 0.022, 0.004, 18);
    const rot: V3 = [0, 0, Math.PI / 2];
    return mergeColored([
      box(0.09, 0.012, 0.05, COLORS.wood, [0, 0.006, 0]),
      { geometry: bobbin, color: COLORS.copperDark, position: [0, 0.034, -0.008], rotation: rot },
      { geometry: cheek, color: BAKELITE, position: [-0.027, 0.034, -0.008], rotation: rot },
      { geometry: cheek, color: BAKELITE, position: [0.027, 0.034, -0.008], rotation: rot },
      box(0.004, 0.012, 0.004, BAKELITE, [-0.027, 0.012 + 0.0, -0.008]),
      box(0.004, 0.012, 0.004, BAKELITE, [0.027, 0.012, -0.008]),
      ...post(COIL.left),
      ...post(COIL.right),
    ]);
  }, []);
  return <mesh geometry={geom} material={vertexColored()} castShadow name="coil" />;
}

/** A Leclanché cell: glass jar, porous pot with the carbon rod (+), the zinc rod (−). */
/** A terminal block in a gap for a part that stands elsewhere (sheet 34's coil in the bath):
 * a wooden base and the two posts at COIL's terminals. */
export function LeadBlock() {
  const geom = useMemo(
    () =>
      mergeColored([
        box(0.09, 0.012, 0.04, COLORS.wood, [0, 0.006, 0.006]),
        ...post(COIL.left),
        ...post(COIL.right),
      ]),
    [],
  );
  return <mesh geometry={geom} material={vertexColored()} castShadow name="lead_block" />;
}

export function LeclancheCell() {
  const geom = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.CylinderGeometry(0.036, 0.036, 0.08, 20),
          color: '#e9e4cf',
          position: [0, 0.042, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.019, 0.019, 0.11, 16),
          color: TERRACOTTA,
          position: [0, 0.059, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.006, 0.006, 0.03, 10),
          color: COLORS.black,
          position: [0, 0.128, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.0045, 0.0045, 0.13, 8),
          color: ZINC,
          position: [0.026, 0.07, 0.012],
        },
        ...post(CELL.plus, 0.008),
        ...post(CELL.minus, 0.008),
      ]),
    [],
  );
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow name="cell" />
      <mesh material={glass()} position={[0, 0.06, 0]} name="jar">
        <cylinderGeometry args={[0.04, 0.04, 0.12, 24, 1, true]} />
      </mesh>
    </group>
  );
}

/** A plug key: two brass blocks on a base; the plug in between closes it. */
export function PlugKey({ closed }: { closed: () => boolean }) {
  const geom = useMemo(
    () =>
      mergeColored([
        box(0.064, 0.012, 0.035, BAKELITE, [0, 0.006, 0]),
        box(0.02, 0.01, 0.02, COLORS.brass, [-0.013, 0.017, 0]),
        box(0.02, 0.01, 0.02, COLORS.brass, [0.013, 0.017, 0]),
        ...post(KEY.a),
        ...post(KEY.b),
      ]),
    [],
  );
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow name="key" />
      <MovingPlug closed={closed} at={[0, 0.022, 0]} />
    </group>
  );
}

function MovingPlug({ closed, at }: { closed: () => boolean; at: V3 }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const want = closed() ? 0 : 1;
    const t =
      (g.userData.t ?? want) + (want - (g.userData.t ?? want)) * (1 - Math.exp(-delta * 12));
    g.userData.t = t;
    g.position.set(at[0] + t * 0.004, at[1] + t * 0.024, at[2] + t * 0.02);
    g.rotation.x = t * 1.0;
  });
  return (
    <group ref={ref} position={at}>
      <Plug />
    </group>
  );
}

export interface GalvoView {
  /** deflection, divisions (+ right) */
  needle: number;
}

/** A centre-zero galvanometer: a box with the dial on top and a needle. */
export function Galvanometer({ view }: { view: GalvoView }) {
  const geom = useMemo(
    () =>
      mergeColored([
        box(0.11, 0.04, 0.09, COLORS.black, [0, 0.02, 0]),
        ...post(GALVO.a),
        ...post(GALVO.b),
      ]),
    [],
  );
  const dial = useMemo(() => new THREE.MeshBasicMaterial({ map: galvoDialTexture() }), []);
  const needle = useRef<THREE.Group>(null);
  useFrame(() => {
    if (needle.current) needle.current.rotation.y = -(view.needle / 30) * (Math.PI / 4);
  });
  const pivot: V3 = [0, 0.0412, 0.026];
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow name="galvo" />
      <mesh material={dial} position={[0, 0.0405, -0.004]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.096, 0.054]} />
      </mesh>
      <group ref={needle} position={pivot}>
        <mesh material={lambert(COLORS.mercury)} position={[0, 0.0005, -0.024]}>
          <boxGeometry args={[0.0012, 0.0006, 0.048]} />
        </mesh>
      </group>
    </group>
  );
}

/** The protective resistor (a few kΩ in a small box) with the plug key k₁ across it. */
export function ProtectiveResistor({ k1 }: { k1: () => boolean }) {
  const geom = useMemo(
    () =>
      mergeColored([
        box(0.084, 0.03, 0.05, '#5a6b7d', [0, 0.015, 0]),
        box(0.014, 0.008, 0.016, COLORS.brass, [-0.01, 0.034, -0.008]),
        box(0.014, 0.008, 0.016, COLORS.brass, [0.01, 0.034, -0.008]),
        ...post(PROTECT.a),
        ...post(PROTECT.b),
      ]),
    [],
  );
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow name="protect" />
      <MovingPlug closed={k1} at={[0, 0.036, -0.008]} />
    </group>
  );
}

/** Jockey: a handle with a knife edge at the bottom (the edge at the group origin). */
export function Jockey() {
  const geom = useMemo(
    () =>
      mergeColored([
        box(0.014, 0.006, 0.0025, COLORS.brass, [0, 0.003, 0]),
        {
          geometry: new THREE.CylinderGeometry(0.005, 0.004, 0.008, 10),
          color: COLORS.brass,
          position: [0, 0.01, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.0065, 0.0058, 0.08, 12),
          color: COLORS.black,
          position: [0, 0.054, 0],
        },
      ]),
    [],
  );
  return <mesh geometry={geom} material={vertexColored()} castShadow name="jockey" />;
}

/** A connecting wire from a to b, arched up by `rise` (metres); ends read every frame. */
export function ConnectingWire({
  ends,
  color,
  rise = 0.06,
}: {
  ends: () => [THREE.Vector3, THREE.Vector3] | null;
  color: string;
  rise?: number;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const last = useRef('');
  const empty = useMemo(() => new THREE.BufferGeometry(), []);
  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const e = ends();
    m.visible = !!e;
    if (!e) return;
    const [a, b] = e;
    const key = [a.x, a.y, a.z, b.x, b.y, b.z].map((v) => v.toFixed(4)).join(',');
    if (key === last.current) return;
    last.current = key;
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y = Math.max(a.y, b.y) + rise + 0.08 * a.distanceTo(b);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    m.geometry.dispose();
    m.geometry = new THREE.TubeGeometry(curve, 24, 0.0016, 6, false);
  });
  return <mesh ref={mesh} material={lambert(color)} geometry={empty} />;
}

/** Shared with the potentiometer rig (sheets 35, 37). */
export { post as terminalPost, box as colorBox, POST_H };
