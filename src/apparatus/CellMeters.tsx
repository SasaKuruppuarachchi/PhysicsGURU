/**
 * Circuit apparatus for sheet 32 (and later the potentiometer sheets): a dry cell in its
 * holder, a tap key, analogue moving-coil meters (milliammeter, millivoltmeter), a 0–100 Ω
 * rheostat with its slider, and a fixed resistor on a small board. Each takes a view read every
 * frame (rendering reads state, owns no physics). Static pieces are merged into one
 * vertex-coloured mesh per part. Terminal tops are given in each part's own coordinates.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLORS, lambert, vertexColored } from './palette';
import { mergeColored, type ColoredPart } from './geometry';
import { meterDialTexture } from './textures';

type V3 = [number, number, number];

const POST_H = 0.014;
const BAKELITE = '#3a2a22';
const RED_CAP = '#b3261e';
const BLACK_CAP = '#1b1f24';

function post(at: V3, cap: string = COLORS.brass, h = POST_H): ColoredPart[] {
  return [
    {
      geometry: new THREE.CylinderGeometry(0.0055, 0.0065, h, 10),
      color: COLORS.brass,
      position: [at[0], at[1] - h / 2, at[2]],
    },
    {
      geometry: new THREE.CylinderGeometry(0.0075, 0.0075, 0.004, 10),
      color: cap,
      position: [at[0], at[1] - 0.004, at[2]],
    },
  ];
}

function box(w: number, h: number, d: number, color: string, at: V3): ColoredPart {
  return { geometry: new THREE.BoxGeometry(w, h, d), color, position: at };
}

// ---------- dry cell ----------

const CELL_TOP = 0.012 + POST_H;
export const DRY_CELL = {
  plus: [-0.04, CELL_TOP, 0.012] as V3,
  minus: [0.04, CELL_TOP, 0.012] as V3,
};

/** A 1.5 V dry cell lying in its holder, + cap to the left. */
export function DryCell() {
  const geom = useMemo(() => {
    const body = new THREE.CylinderGeometry(0.016, 0.016, 0.06, 18);
    body.rotateZ(Math.PI / 2);
    const cap = new THREE.CylinderGeometry(0.005, 0.005, 0.004, 10);
    cap.rotateZ(Math.PI / 2);
    return mergeColored([
      box(0.1, 0.012, 0.045, BAKELITE, [0, 0.006, 0]),
      { geometry: body, color: '#2f6f3e', position: [0, 0.03, -0.006] },
      { geometry: cap, color: COLORS.brass, position: [-0.032, 0.03, -0.006] },
      box(0.004, 0.026, 0.02, COLORS.brass, [-0.037, 0.022, -0.006]),
      box(0.004, 0.026, 0.02, COLORS.brass, [0.034, 0.022, -0.006]),
      ...post(DRY_CELL.plus, RED_CAP),
      ...post(DRY_CELL.minus, BLACK_CAP),
    ]);
  }, []);
  return <mesh geometry={geom} material={vertexColored()} castShadow name="drycell" />;
}

// ---------- tap key ----------

const TAP_TOP = 0.012 + POST_H;
export const TAP_KEY = { a: [-0.028, TAP_TOP, 0.012] as V3, b: [0.028, TAP_TOP, 0.012] as V3 };

/** A tap (Morse) key: a springy brass strip with a knob; pressed, it touches the contact. */
export function TapKey({ down }: { down: () => boolean }) {
  const geom = useMemo(
    () =>
      mergeColored([
        box(0.075, 0.012, 0.045, BAKELITE, [0, 0.006, 0]),
        box(0.012, 0.008, 0.012, COLORS.brass, [-0.02, 0.016, -0.008]),
        box(0.01, 0.004, 0.01, COLORS.brass, [0.02, 0.014, -0.008]),
        ...post(TAP_KEY.a),
        ...post(TAP_KEY.b),
      ]),
    [],
  );
  const lever = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = lever.current;
    if (!g) return;
    const want = down() ? -0.12 : 0;
    g.rotation.z += (want - g.rotation.z) * (1 - Math.exp(-delta * 20));
  });
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow name="tapkey" />
      <group ref={lever} position={[-0.02, 0.021, -0.008]}>
        <mesh material={lambert(COLORS.brass)} position={[0.022, 0, 0]}>
          <boxGeometry args={[0.048, 0.003, 0.01]} />
        </mesh>
        <mesh material={lambert(COLORS.black)} position={[0.044, 0.007, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.012, 12]} />
        </mesh>
      </group>
    </group>
  );
}

// ---------- analogue meter ----------

const METER_TOP = 0.04 + POST_H;
export const METER = {
  plus: [-0.04, METER_TOP, 0.034] as V3,
  minus: [0.04, METER_TOP, 0.034] as V3,
};

export interface MeterView {
  /** needle as a share of full scale (0 = left end) */
  needle: number;
}

/** A moving-coil meter: + terminal red cap, − black cap; the needle sweeps ±45° from the left. */
export function AnalogMeter({ view, name }: { view: MeterView; name: string }) {
  const geom = useMemo(
    () =>
      mergeColored([
        box(0.11, 0.04, 0.09, COLORS.black, [0, 0.02, 0]),
        ...post(METER.plus, RED_CAP),
        ...post(METER.minus, BLACK_CAP),
      ]),
    [],
  );
  const dial = useMemo(() => new THREE.MeshBasicMaterial({ map: meterDialTexture() }), []);
  const needle = useRef<THREE.Group>(null);
  useFrame(() => {
    if (needle.current) needle.current.rotation.y = -((view.needle - 0.5) * 2) * (Math.PI / 4);
  });
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow name={name} />
      <mesh material={dial} position={[0, 0.0405, -0.008]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.096, 0.054]} />
      </mesh>
      <group ref={needle} position={[0, 0.0412, 0.022]}>
        <mesh material={lambert('#c0392b')} position={[0, 0.0005, -0.024]}>
          <boxGeometry args={[0.0012, 0.0006, 0.048]} />
        </mesh>
      </group>
    </group>
  );
}

// ---------- rheostat ----------

const RH_HALF = 0.12;
export const RHEOSTAT = {
  A: [-0.15, 0.024, 0.03] as V3,
  B: [0.15, 0.024, 0.03] as V3,
  C: [-0.155, 0.1, -0.012] as V3,
};
/** The slider's x on the coil for a slider value (0 at end A). */
export function sliderX(s: number): number {
  return -RH_HALF + 2 * RH_HALF * Math.min(1, Math.max(0, s));
}

export interface RheostatView {
  slider: number;
}

/** A slide rheostat: a wire coil on a tube between two stands, the slider on a bar above. */
export function Rheostat({ view }: { view: RheostatView }) {
  const geom = useMemo(() => {
    const tube = new THREE.CylinderGeometry(0.022, 0.022, 2 * RH_HALF, 24);
    tube.rotateZ(Math.PI / 2);
    const bar = new THREE.CylinderGeometry(0.0035, 0.0035, 2 * RH_HALF + 0.05, 8);
    bar.rotateZ(Math.PI / 2);
    const parts: ColoredPart[] = [
      box(0.34, 0.01, 0.075, BAKELITE, [0, 0.005, 0]),
      box(0.016, 0.1, 0.05, '#5a6b7d', [-RH_HALF - 0.016, 0.055, -0.012]),
      box(0.016, 0.1, 0.05, '#5a6b7d', [RH_HALF + 0.016, 0.055, -0.012]),
      { geometry: tube, color: '#8a6d3b', position: [0, 0.05, -0.012] },
      { geometry: bar, color: COLORS.brass, position: [0, 0.095, -0.012] },
      ...post(RHEOSTAT.A),
      ...post(RHEOSTAT.B),
      ...post(RHEOSTAT.C, COLORS.brass, 0.01),
    ];
    // the wire turns, drawn as thin rings
    for (let i = -22; i <= 22; i++) {
      const ring = new THREE.TorusGeometry(0.0222, 0.0008, 4, 20);
      ring.rotateY(Math.PI / 2);
      parts.push({
        geometry: ring,
        color: '#c9a66b',
        position: [(i / 22) * RH_HALF, 0.05, -0.012],
      });
    }
    return mergeColored(parts);
  }, []);
  const slider = useRef<THREE.Group>(null);
  useFrame(() => {
    if (slider.current) slider.current.position.x = sliderX(view.slider);
  });
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow name="rheostat" />
      <group ref={slider} position={[0, 0, -0.012]} name="slider">
        <mesh material={lambert('#2b3440')} position={[0, 0.088, 0]}>
          <boxGeometry args={[0.018, 0.02, 0.026]} />
        </mesh>
        <mesh material={lambert(COLORS.brass)} position={[0, 0.073, 0]}>
          <boxGeometry args={[0.004, 0.012, 0.01]} />
        </mesh>
      </group>
    </group>
  );
}

// ---------- fixed resistor ----------

const FIXED_TOP = 0.01 + POST_H;
export const FIXED_R = { a: [-0.03, FIXED_TOP, 0.01] as V3, b: [0.03, FIXED_TOP, 0.01] as V3 };

/** A 10 Ω resistor on a small board with two terminals. */
export function FixedResistor() {
  const geom = useMemo(() => {
    const body = new THREE.CylinderGeometry(0.007, 0.007, 0.03, 12);
    body.rotateZ(Math.PI / 2);
    const lead = new THREE.CylinderGeometry(0.0008, 0.0008, 0.05, 6);
    lead.rotateZ(Math.PI / 2);
    return mergeColored([
      box(0.075, 0.01, 0.04, '#d9c9a3', [0, 0.005, 0]),
      { geometry: lead, color: '#9aa3ab', position: [0, 0.018, -0.008] },
      { geometry: body, color: '#c8a46a', position: [0, 0.018, -0.008] },
      box(0.002, 0.0145, 0.0145, '#7a4a2a', [-0.008, 0.018, -0.008]),
      box(0.002, 0.0145, 0.0145, COLORS.black, [-0.003, 0.018, -0.008]),
      box(0.002, 0.0145, 0.0145, COLORS.black, [0.002, 0.018, -0.008]),
      ...post(FIXED_R.a),
      ...post(FIXED_R.b),
    ]);
  }, []);
  return <mesh geometry={geom} material={vertexColored()} castShadow name="r1" />;
}
