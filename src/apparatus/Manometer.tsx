/**
 * Sheet 25's constant-volume apparatus, the manometer half: a stand with a vertical metre rule,
 * the fixed closed limb C (with the pointer P inside it, its tip at a mark on the rule) and the
 * open limb M in a clamp that slides up and down; a rubber tube joins their bottoms. The
 * mercury's levels come from the simulation each frame (`view()`, in mm on the rule). Origin =
 * centre of the base on the bench. Parts: manometer_base, manometer_board, manometer_rule,
 * tube_c, tube_m, mercury_c, mercury_m, pointer_p, limb_clamp, rubber_tube.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeColored, rodBetween } from './geometry';
import { COLORS, glass, lambert, vertexColored } from './palette';
import { metreScaleTexture } from './textures';

/** the rule's 0 above the bench, m */
export const RULE0 = 0.05;
/** the board stands behind the tubes; tube centres at ±TUBE_X */
export const BOARD_Z = -0.018;
export const TUBE_X = 0.028;
const TUBE_R = 0.0045;
const MERCURY_R = 0.0036;
/** the closed limb C: from 150 mm to 335 mm on the rule; its top joins the capillary */
export const C_BOTTOM_MM = 150;
export const C_TOP_MM = 335;
/** the open limb M is this long; its bottom is this far below the limb's position, mm */
const M_LEN_MM = 260;
const M_BELOW_MM = 160;
/** the rubber tube's lowest point above the bench, m */
const RUBBER_LOW = 0.075;
const MERCURY_COLOR = '#8e98a3';
/** red pressure tubing: the dark rubber read as mercury (teen tester round 10) */
const TUBING_COLOR = '#a2452f';

export interface ManometerView {
  /** mercury in C and M, the open limb's position and the pointer's tip, mm on the rule */
  c: number;
  m: number;
  limb: number;
  pointer: number;
}

const yOf = (mm: number) => RULE0 + mm / 1000;

/** The point where the capillary meets the top of C (in the manometer's frame), m. */
export const C_TOP = new THREE.Vector3(-TUBE_X, yOf(C_TOP_MM) + 0.01, 0);

export function Manometer({ view }: { view: () => ManometerView }) {
  const fixed = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.2, 0.02, 0.14),
          color: COLORS.black,
          position: [0, 0.01, -0.01],
        },
        {
          geometry: new THREE.BoxGeometry(0.12, 1.08, 0.012),
          color: COLORS.wood,
          position: [0, 0.56, BOARD_Z - 0.006],
        },
        // C's clamps and the bend to the capillary
        {
          geometry: new THREE.BoxGeometry(0.02, 0.012, 0.02),
          color: COLORS.steelDark,
          position: [-TUBE_X, yOf(C_BOTTOM_MM + 30), -0.006],
        },
        {
          geometry: new THREE.BoxGeometry(0.02, 0.012, 0.02),
          color: COLORS.steelDark,
          position: [-TUBE_X, yOf(C_TOP_MM - 20), -0.006],
        },
        rodBetween([-TUBE_X, yOf(C_TOP_MM), 0], [-TUBE_X, C_TOP.y, 0], 0.0016, COLORS.glass),
      ]),
    [],
  );
  const ruleMat = useMemo(() => new THREE.MeshLambertMaterial({ map: metreScaleTexture() }), []);
  const glassMat = useMemo(() => glass(), []);
  const hg = useMemo(() => lambert(MERCURY_COLOR), []);
  const rubber = useMemo(() => lambert(TUBING_COLOR), []);
  const cLen = (C_TOP_MM - C_BOTTOM_MM) / 1000;
  const mercC = useRef<THREE.Mesh>(null);
  const mercM = useRef<THREE.Mesh>(null);
  const tubeM = useRef<THREE.Group>(null);
  const pointer = useRef<THREE.Mesh>(null);
  const rubberM = useRef<THREE.Mesh>(null);
  const rubberC = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const v = view();
    const mBottom = v.limb - M_BELOW_MM;
    // mercury columns: from the tube's bottom to the level (clamped to the glass)
    const col = (mesh: THREE.Mesh | null, from: number, to: number, top: number) => {
      if (!mesh) return;
      const level = Math.max(from + 1, Math.min(top, to));
      const h = (level - from) / 1000;
      mesh.scale.set(1, h, 1);
      mesh.position.y = yOf(from) + h / 2;
    };
    col(mercC.current, C_BOTTOM_MM, v.c, C_TOP_MM + 40);
    col(mercM.current, mBottom, v.m, mBottom + M_LEN_MM);
    if (tubeM.current) tubeM.current.position.y = yOf(mBottom);
    if (pointer.current) {
      const len = (C_TOP_MM - v.pointer) / 1000;
      pointer.current.scale.set(1, len, 1);
      pointer.current.position.y = yOf(v.pointer) + len / 2;
    }
    // the rubber tube: down from each bottom to the low point (the bend is hidden by the base)
    const drop = (mesh: THREE.Mesh | null, fromMm: number) => {
      if (!mesh) return;
      const h = Math.max(0.005, yOf(fromMm) - RUBBER_LOW);
      mesh.scale.set(1, h, 1);
      mesh.position.y = RUBBER_LOW + h / 2;
    };
    drop(rubberC.current, C_BOTTOM_MM);
    drop(rubberM.current, mBottom);
  });
  return (
    <group>
      <mesh
        name="manometer_base"
        geometry={fixed}
        material={vertexColored()}
        castShadow
        receiveShadow
      />
      <mesh
        name="manometer_rule"
        material={ruleMat}
        position={[0, yOf(500), BOARD_Z + 0.0005]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <planeGeometry args={[1.0 + (2 * 6 * 1.0) / 4096, 0.03]} />
      </mesh>
      {/* the closed limb C (fixed) with the pointer P hanging inside it */}
      <mesh name="tube_c" material={glassMat} position={[-TUBE_X, yOf(C_BOTTOM_MM) + cLen / 2, 0]}>
        <cylinderGeometry args={[TUBE_R, TUBE_R, cLen, 12, 1, true]} />
      </mesh>
      <mesh
        ref={pointer}
        name="pointer_p"
        material={lambert(COLORS.black)}
        position={[-TUBE_X, 0, 0]}
      >
        <cylinderGeometry args={[0.0008, 0.0002, 1, 6]} />
      </mesh>
      <mesh ref={mercC} name="mercury_c" material={hg} position={[-TUBE_X, 0, 0]}>
        <cylinderGeometry args={[MERCURY_R, MERCURY_R, 1, 12]} />
      </mesh>
      {/* the open limb M in its sliding clamp */}
      <group ref={tubeM} position={[TUBE_X, 0, 0]}>
        <mesh name="tube_m" material={glassMat} position={[0, M_LEN_MM / 2000, 0]}>
          <cylinderGeometry args={[TUBE_R, TUBE_R, M_LEN_MM / 1000, 12, 1, true]} />
        </mesh>
        <mesh
          name="limb_clamp"
          material={lambert(COLORS.steelDark)}
          position={[0, M_BELOW_MM / 1000, -0.008]}
        >
          <boxGeometry args={[0.022, 0.016, 0.02]} />
        </mesh>
      </group>
      <mesh ref={mercM} name="mercury_m" material={hg} position={[TUBE_X, 0, 0]}>
        <cylinderGeometry args={[MERCURY_R, MERCURY_R, 1, 12]} />
      </mesh>
      <mesh ref={rubberC} name="rubber_tube" material={rubber} position={[-TUBE_X, 0, 0.004]}>
        <cylinderGeometry args={[0.0042, 0.0042, 1, 8]} />
      </mesh>
      <mesh ref={rubberM} material={rubber} position={[TUBE_X, 0, 0.004]}>
        <cylinderGeometry args={[0.0042, 0.0042, 1, 8]} />
      </mesh>
      <mesh material={rubber} position={[0, RUBBER_LOW, 0.004]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0042, 0.0042, 2 * TUBE_X, 8]} />
      </mesh>
    </group>
  );
}

/** The constant-volume bulb on its capillary: a glass sphere in the bath, the capillary up out of
 *  the water and across to the top of C (`to`, in the bulb's frame). Parts: gas_bulb, capillary. */
export function GasBulb({ radius, to }: { radius: number; to: THREE.Vector3 }) {
  const geom = useMemo(() => {
    const up = new THREE.Vector3(0, to.y, 0);
    return mergeColored([
      rodBetween([0, radius * 0.9, 0], [up.x, up.y, up.z], 0.0016, COLORS.glass),
      rodBetween([up.x, up.y, up.z], [to.x, to.y, to.z], 0.0016, COLORS.glass),
    ]);
  }, [radius, to]);
  // a little more solid than the beaker's glass, drawn after the water: it must show in the bath
  const bulbMat = useMemo(
    () =>
      new THREE.MeshLambertMaterial({
        color: '#cfe6f3',
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
    [],
  );
  return (
    <group>
      <mesh name="gas_bulb" material={bulbMat} renderOrder={3}>
        <sphereGeometry args={[radius, 20, 14]} />
      </mesh>
      <mesh name="capillary" geometry={geom} material={vertexColored()} />
    </group>
  );
}
