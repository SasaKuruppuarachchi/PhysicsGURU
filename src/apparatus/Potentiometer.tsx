/**
 * The potentiometer rig (sheets 35 and 37): a board with four 1 m wires joined at alternate ends
 * (4 m from A to B, both ends on the left), a scale beside each wire reading the length from A,
 * a 2 V accumulator, a Daniell cell and a two-way key. The Leclanché cell, keys, galvanometer,
 * protective resistor, jockey, box and wires come from MetreBridge.tsx. Each part takes getters
 * read every frame (rendering reads state, owns no physics); static pieces are merged into one
 * vertex-coloured mesh per part.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLORS, vertexColored } from './palette';
import { mergeColored, rodBetween, type ColoredPart } from './geometry';
import { potScaleTexture } from './textures';
import { POST_H, colorBox, terminalPost } from './MetreBridge';

type V3 = [number, number, number];

const BASE_H = 0.02;
const STRIP_H = 0.004;
const POST_TOP = BASE_H + STRIP_H + POST_H;

/** Board geometry (local; wire 1 at the back, from A on the left). */
export const POT = {
  length: 1.14,
  depth: 0.36,
  wireY: BASE_H + 0.006,
  /** z of wires 1 … 4 */
  rows: [-0.12, -0.045, 0.03, 0.105] as const,
  /** the scale strip sits this far in front of its wire */
  scaleDz: 0.022,
  posts: {
    A: [-0.545, POST_TOP, -0.12] as V3,
    B: [-0.545, POST_TOP, 0.105] as V3,
  },
  wireCm: 400,
};

/** Which wire (0-based) holds the point l cm from A (the end of a wire belongs to it). */
export function potRow(cm: number): number {
  return Math.min(3, Math.max(0, Math.ceil(cm / 100) - 1));
}

/** Board position of the point l cm along the wire from A. */
export function potWirePos(cm: number): V3 {
  const c = Math.min(POT.wireCm, Math.max(0, cm));
  const row = potRow(c);
  const along = c - row * 100;
  const x = row % 2 === 0 ? -0.5 + along / 100 : 0.5 - along / 100;
  return [x, POT.wireY, POT.rows[row]!];
}

/** The scale under the jockey runs right to left on wires 2 and 4. */
export function potRowReversed(cm: number): boolean {
  return potRow(cm) % 2 === 1;
}

/** The board: base, the four wires, the copper strips joining them, posts A and B, the scales. */
export function PotBoard() {
  const geom = useMemo(() => {
    const y = BASE_H + STRIP_H / 2;
    const [r0, r1, r2, r3] = POT.rows;
    const strip = (x: number, za: number, zb: number) =>
      colorBox(0.03, STRIP_H, Math.abs(zb - za) + 0.02, COLORS.copper, [x, y, (za + zb) / 2]);
    const parts: ColoredPart[] = [
      colorBox(POT.length, BASE_H, POT.depth, COLORS.wood, [0, BASE_H / 2, -0.005]),
      // joins: 1–2 on the right, 2–3 on the left, 3–4 on the right; A and B on the left
      strip(0.515, r0, r1),
      strip(-0.515, r1, r2),
      strip(0.515, r2, r3),
      colorBox(0.03, STRIP_H, 0.02, COLORS.copper, [-0.53, y, r0]),
      colorBox(0.03, STRIP_H, 0.02, COLORS.copper, [-0.53, y, r3]),
      ...POT.rows.map((z) =>
        rodBetween([-0.51, POT.wireY, z], [0.51, POT.wireY, z], 0.0008, COLORS.steel),
      ),
      ...terminalPost(POT.posts.A),
      ...terminalPost(POT.posts.B),
    ];
    return mergeColored(parts);
  }, []);
  const scales = useMemo(
    () => [0, 1, 2, 3].map((i) => new THREE.MeshLambertMaterial({ map: potScaleTexture(i) })),
    [],
  );
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow receiveShadow name="board" />
      {POT.rows.map((z, i) => (
        <mesh
          key={i}
          name={`scale${i + 1}`}
          material={scales[i]}
          position={[0, BASE_H + 0.0004, z + POT.scaleDz]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[1.0 + (2 * 6 * 1.0) / 4096, 0.022]} />
        </mesh>
      ))}
    </group>
  );
}

const ACC_H = 0.13;
/** Accumulator terminals (local). */
export const ACC = {
  plus: [-0.03, ACC_H + POST_H + 0.004, 0] as V3,
  minus: [0.03, ACC_H + POST_H + 0.004, 0] as V3,
};

/** A 2 V lead–acid accumulator: a dark case with a lighter lid and red + / black − caps. */
export function Accumulator() {
  const geom = useMemo(
    () =>
      mergeColored([
        colorBox(0.11, ACC_H - 0.01, 0.08, '#2f3a44', [0, (ACC_H - 0.01) / 2, 0]),
        colorBox(0.114, 0.01, 0.084, '#4b5966', [0, ACC_H - 0.005, 0]),
        colorBox(0.016, 0.004, 0.016, '#c0392b', [ACC.plus[0], ACC_H + 0.002, 0]),
        colorBox(0.016, 0.004, 0.016, COLORS.black, [ACC.minus[0], ACC_H + 0.002, 0]),
        ...terminalPost(ACC.plus),
        ...terminalPost(ACC.minus),
      ]),
    [],
  );
  return <mesh geometry={geom} material={vertexColored()} castShadow name="accumulator" />;
}

/** Daniell cell terminals (local): + on the copper pot's rim, − on the zinc rod. */
export const DANIELL = {
  plus: [-0.03, 0.112 + POST_H, 0.0] as V3,
  minus: [0, 0.138 + POST_H, 0] as V3,
};

/** A Daniell cell: a copper pot, the porous pot inside it and the zinc rod (−) in the middle. */
export function DaniellCell() {
  const geom = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.CylinderGeometry(0.036, 0.034, 0.11, 20),
          color: COLORS.copper,
          position: [0, 0.055, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.02, 16),
          color: '#b8643c',
          position: [0, 0.112, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.03, 10),
          color: '#9aa3ab',
          position: [0, 0.126, 0],
        },
        colorBox(0.012, 0.006, 0.012, COLORS.copperDark, [-0.03, 0.109, 0]),
        ...terminalPost(DANIELL.plus, 0.008),
        ...terminalPost(DANIELL.minus, 0.008),
      ]),
    [],
  );
  return <mesh geometry={geom} material={vertexColored()} castShadow name="daniell" />;
}

const TW_TOP = 0.012 + POST_H;
/** Two-way key terminals (local): the common one in front, C on the left, D on the right. */
export const TWO_WAY = {
  com: [0, TW_TOP, 0.016] as V3,
  c: [-0.03, TW_TOP, -0.014] as V3,
  d: [0.03, TW_TOP, -0.014] as V3,
};

/** A two-way key: three brass blocks on a base and a brass lever from the common one to C or D. */
export function TwoWayKey({ toD }: { toD: () => boolean }) {
  const geom = useMemo(
    () =>
      mergeColored([
        colorBox(0.08, 0.012, 0.055, '#3a2a22', [0, 0.006, 0]),
        colorBox(0.016, 0.008, 0.016, COLORS.brass, [0, 0.016, 0.006]),
        colorBox(0.018, 0.008, 0.016, COLORS.brass, [-0.022, 0.016, -0.014]),
        colorBox(0.018, 0.008, 0.016, COLORS.brass, [0.022, 0.016, -0.014]),
        ...terminalPost(TWO_WAY.com),
        ...terminalPost(TWO_WAY.c),
        ...terminalPost(TWO_WAY.d),
      ]),
    [],
  );
  const leverGeom = useMemo(
    () =>
      mergeColored([
        colorBox(0.005, 0.003, 0.03, COLORS.brass, [0, 0, -0.015]),
        colorBox(0.01, 0.008, 0.008, COLORS.black, [0, 0.005, -0.008]),
      ]),
    [],
  );
  const lever = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = lever.current;
    if (!g) return;
    // from the common block to C (back left) or D (back right)
    const want = toD() ? -0.83 : 0.83;
    g.rotation.y += (want - g.rotation.y) * (1 - Math.exp(-delta * 14));
  });
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow name="two_way" />
      <group ref={lever} position={[0, 0.0215, 0.006]}>
        <mesh geometry={leverGeom} material={vertexColored()} name="lever" />
      </group>
    </group>
  );
}

/** A 4 V power pack (sheet 35's larger driver), its terminals where the accumulator's are. */
export function PowerPack() {
  const geom = useMemo(
    () =>
      mergeColored([
        colorBox(0.12, ACC_H - 0.01, 0.085, '#d7dde3', [0, (ACC_H - 0.01) / 2, 0]),
        colorBox(0.124, 0.01, 0.089, '#5a6b7d', [0, ACC_H - 0.005, 0]),
        {
          geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.012, 16),
          color: COLORS.black,
          position: [0, ACC_H * 0.55, 0.046],
          rotation: [Math.PI / 2, 0, 0],
        },
        colorBox(0.016, 0.004, 0.016, '#c0392b', [ACC.plus[0], ACC_H + 0.002, 0]),
        colorBox(0.016, 0.004, 0.016, COLORS.black, [ACC.minus[0], ACC_H + 0.002, 0]),
        ...terminalPost(ACC.plus),
        ...terminalPost(ACC.minus),
      ]),
    [],
  );
  return <mesh geometry={geom} material={vertexColored()} castShadow name="power_pack" />;
}
