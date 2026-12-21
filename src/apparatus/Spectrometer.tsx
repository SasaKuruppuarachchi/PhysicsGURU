/**
 * The spectrometer of sheets 21(i) and 21(ii), and the sodium lamp. A heavy base with the
 * collimator fixed along −x (its slit at the far end), the main circular scale turning with the
 * telescope's arm, the prism table on the vernier disc (two index plates 180° apart) with its
 * three levelling screws, the prism, and beams of yellow light (rays drawn as a ray diagram: the
 * beam into the prism and the beams out to each image).
 *
 * World: the instrument's axis at the origin, +x away from the collimator. A direction θ of the
 * simulation (anticlockwise seen from above, 0 along +x) is rotation.y = θ. Geometry only: every
 * angle comes from the view, which the experiment fills from the simulation each frame.
 *
 * Named moving parts (a glTF swap must keep them): scale-disc, telescope-arm, table, table-top,
 * screw-D/E/F, prism, beam-in, beam-0…2, lamp-glow.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLORS, additive, glass, lambert, vertexColored } from './palette';
import { mergeColored, type ColoredPart } from './geometry';
import { circleScaleTexture } from './textures';

/** heights above the bench, m */
export const SPECTRO = {
  axisY: 0.165,
  scaleY: 0.118,
  tableY: 0.142,
  scaleOuter: 0.095,
  scaleInner: 0.076,
  tableR: 0.042,
  screwR: 0.03,
  collimator: { from: 0.07, to: 0.245 },
  telescope: { from: 0.07, to: 0.25 },
  /** the eyepiece's end and its rubber rim's radius */
  eyepiece: { at: 0.295, r: 0.012 },
  /** the slit, world x */
  slitX: -0.25,
  /** vernier V₁'s index on the table, degrees in the table's frame (towards the student) */
  v1At: 270,
} as const;

const DEG = Math.PI / 180;
/** beads of light on the beams */
const BEADS = 12;
const SCREW_IDS = ['D', 'E', 'F'] as const;

export interface SpectroView {
  /** telescope direction φ and table ψ, degrees */
  telescope: number;
  table: number;
  /** the main scale's turn, degrees */
  scaleRot: number;
  /** the table top's slope in the table's frame (x, y of the simulation), mm per mm */
  slope: [number, number];
  /** screw heights, mm, at their angles in the table's frame */
  screws: { at: number; h: number }[];
  /** the prism: apex direction in the table's frame, degrees (null: none) */
  prism: number | null;
  lampOn: boolean;
  /** light reaches the slit */
  lit: boolean;
  /** beams out of the centre, lab directions in degrees (up to 3) */
  beams: number[];
  /** the slit's width, mm (beam brightness) */
  slit: number;
}

export function createSpectroView(): SpectroView {
  return {
    telescope: 30,
    table: 0,
    scaleRot: 0,
    slope: [0, 0],
    screws: SCREW_IDS.map((_, i) => ({ at: [240, 0, 120][i]!, h: 0 })),
    prism: null,
    lampOn: false,
    lit: false,
    beams: [],
    slit: 0.5,
  };
}

const tubeX = (from: number, to: number, r: number, color: string, y: number): ColoredPart => ({
  geometry: new THREE.CylinderGeometry(r, r, Math.abs(to - from), 20),
  color,
  position: [(from + to) / 2, y, 0],
  rotation: [0, 0, Math.PI / 2],
});

function baseGeometry() {
  const y = SPECTRO.axisY;
  const c = SPECTRO.collimator;
  return mergeColored([
    // heavy foot and pillar
    {
      geometry: new THREE.CylinderGeometry(0.1, 0.11, 0.022, 40),
      color: COLORS.black,
      position: [0, 0.011, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.022, 0.026, 0.09, 20),
      color: COLORS.steelDark,
      position: [0, 0.067, 0],
    },
    // the collimator's fixed arm and post
    {
      geometry: new THREE.BoxGeometry(0.14, 0.012, 0.024),
      color: COLORS.steelDark,
      position: [-0.12, 0.06, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.008, 0.008, y - 0.066, 10),
      color: COLORS.steel,
      position: [-0.16, (y + 0.066) / 2 - 0.006, 0],
    },
    // collimator tube, lens end, slit end and its jaws plate, focusing knob
    tubeX(-c.from, -c.to, 0.016, COLORS.black, y),
    tubeX(-c.from + 0.004, -c.from - 0.006, 0.019, COLORS.brass, y),
    tubeX(-c.to + 0.002, SPECTRO.slitX, 0.019, COLORS.brass, y),
    {
      geometry: new THREE.CylinderGeometry(0.009, 0.009, 0.01, 16),
      color: COLORS.steel,
      position: [-0.15, y + 0.022, 0],
    },
  ]);
}

function telescopeGeometry() {
  const y = SPECTRO.axisY;
  const t = SPECTRO.telescope;
  return mergeColored([
    // the arm from the axis, under the scale, and the post up to the tube
    {
      geometry: new THREE.BoxGeometry(0.16, 0.01, 0.026),
      color: COLORS.steelDark,
      position: [0.08, SPECTRO.scaleY - 0.012, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.008, 0.008, y - SPECTRO.scaleY, 10),
      color: COLORS.steel,
      position: [0.15, (y + SPECTRO.scaleY) / 2 - 0.006, 0],
    },
    tubeX(t.from, t.to, 0.017, COLORS.black, y),
    tubeX(t.from - 0.004, t.from + 0.008, 0.02, COLORS.brass, y),
    // eyepiece
    tubeX(t.to, t.to + 0.045, 0.009, COLORS.steelDark, y),
    tubeX(t.to + 0.03, t.to + 0.045, 0.012, COLORS.rubber, y),
    // focusing knob
    {
      geometry: new THREE.CylinderGeometry(0.009, 0.009, 0.01, 16),
      color: COLORS.steel,
      position: [0.17, y + 0.022, 0],
    },
  ]);
}

function vernierGeometry() {
  const parts: ColoredPart[] = [
    {
      geometry: new THREE.CylinderGeometry(SPECTRO.scaleInner, SPECTRO.scaleInner, 0.006, 48),
      color: COLORS.steel,
      position: [0, SPECTRO.scaleY + 0.002, 0],
    },
    // the table's post
    {
      geometry: new THREE.CylinderGeometry(
        0.012,
        0.012,
        SPECTRO.tableY - SPECTRO.scaleY - 0.006,
        14,
      ),
      color: COLORS.steelDark,
      position: [0, (SPECTRO.tableY + SPECTRO.scaleY) / 2 - 0.002, 0],
    },
  ];
  // two index plates over the scale, 180° apart
  for (const at of [SPECTRO.v1At, SPECTRO.v1At + 180]) {
    const a = at * DEG;
    const r = (SPECTRO.scaleInner + SPECTRO.scaleOuter) / 2 - 0.004;
    parts.push({
      geometry: new THREE.BoxGeometry(0.018, 0.003, 0.03),
      color: COLORS.brass,
      position: [Math.cos(a) * r, SPECTRO.scaleY + 0.006, -Math.sin(a) * r],
      rotation: [0, a, 0],
    });
  }
  return mergeColored(parts);
}

function prismGeometry() {
  const L = 0.036;
  const half = 30 * DEG;
  const a = (2 / 3) * L * Math.cos(half);
  const s = new THREE.Shape();
  s.moveTo(a, 0);
  s.lineTo(a - L * Math.cos(half), L * Math.sin(half));
  s.lineTo(a - L * Math.cos(half), -L * Math.sin(half));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** One beam of light: a thin glowing bar from the axis out along +x, `len` long. */
function beamGeometry(len: number) {
  const g = new THREE.BoxGeometry(len, 0.004, 0.004);
  g.translate(len / 2, 0, 0);
  return g;
}

export function Spectrometer({ view }: { view: SpectroView }) {
  const base = useMemo(() => baseGeometry(), []);
  const tel = useMemo(() => telescopeGeometry(), []);
  const vern = useMemo(() => vernierGeometry(), []);
  const prismG = useMemo(() => prismGeometry(), []);
  const beamOut = useMemo(() => beamGeometry(0.34), []);
  const beamIn = useMemo(() => beamGeometry(-SPECTRO.slitX), []);
  const scaleMat = useMemo(() => new THREE.MeshLambertMaterial({ map: circleScaleTexture() }), []);
  const scaleRef = useRef<THREE.Mesh>(null);
  const telRef = useRef<THREE.Group>(null);
  const tableRef = useRef<THREE.Group>(null);
  const topRef = useRef<THREE.Group>(null);
  const prismRef = useRef<THREE.Mesh>(null);
  const screwRefs = useRef<(THREE.Mesh | null)[]>([]);
  const inRef = useRef<THREE.Mesh>(null);
  const outRefs = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const v = view;
    if (scaleRef.current) scaleRef.current.rotation.z = v.scaleRot * DEG;
    if (telRef.current) telRef.current.rotation.y = v.telescope * DEG;
    if (tableRef.current) tableRef.current.rotation.y = v.table * DEG;
    if (topRef.current) {
      topRef.current.rotation.z = Math.atan(v.slope[0]);
      topRef.current.rotation.x = Math.atan(v.slope[1]);
    }
    v.screws.forEach((s, i) => {
      const m = screwRefs.current[i];
      if (!m) return;
      const a = s.at * DEG;
      // the knob shows its turn three times larger (a 1.5 mm travel is hard to see)
      m.position.set(
        Math.cos(a) * SPECTRO.screwR,
        SPECTRO.tableY - 0.008 + (s.h * 3) / 1000,
        -Math.sin(a) * SPECTRO.screwR,
      );
    });
    if (prismRef.current) {
      prismRef.current.visible = v.prism !== null;
      prismRef.current.rotation.y = (v.prism ?? 0) * DEG;
    }
    if (inRef.current) inRef.current.visible = v.lit;
    outRefs.current.forEach((g, i) => {
      if (!g) return;
      const at = v.beams[i];
      g.visible = v.lit && at !== undefined;
      if (at !== undefined) g.rotation.y = at * DEG;
    });
  });
  const beamMat = additive('#ffc928', 0.75);
  const beads = useRef<THREE.InstancedMesh>(null);
  const bead = useMemo(
    () => ({
      g: new THREE.SphereGeometry(0.0045, 8, 6),
      m: new THREE.MeshBasicMaterial({ color: '#fff6cf' }),
      at: new THREE.Matrix4(),
    }),
    [],
  );
  // light on its way: beads run from the slit to the axis and on along each beam
  useFrame(({ clock }) => {
    const b = beads.current;
    if (!b) return;
    b.visible = view.lit;
    if (!view.lit) return;
    const into = -SPECTRO.slitX;
    const out = 0.34;
    for (let i = 0; i < BEADS; i++) {
      const dir = view.beams[i % Math.max(1, view.beams.length)];
      const run = into + (dir === undefined ? 0 : out);
      const s = (clock.elapsedTime * 0.2 + (i / BEADS) * run) % run;
      const r = s - into;
      const a = r > 0 && dir !== undefined ? dir * DEG : Math.PI;
      const d = Math.abs(r);
      bead.at.makeTranslation(Math.cos(a) * d, SPECTRO.axisY, -Math.sin(a) * d);
      b.setMatrixAt(i, bead.at);
    }
    b.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <mesh
        name="spectro-base"
        geometry={base}
        material={vertexColored()}
        castShadow
        receiveShadow
      />
      <mesh
        name="scale-disc"
        ref={scaleRef}
        material={scaleMat}
        position={[0, SPECTRO.scaleY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <ringGeometry args={[SPECTRO.scaleOuter * 0.8, SPECTRO.scaleOuter, 96]} />
      </mesh>
      <group name="telescope-arm" ref={telRef}>
        <mesh geometry={tel} material={vertexColored()} castShadow />
      </group>
      <group name="table" ref={tableRef}>
        <mesh geometry={vern} material={vertexColored()} castShadow />
        {SCREW_IDS.map((id, i) => (
          <mesh
            key={id}
            name={`screw-${id}`}
            ref={(m) => {
              screwRefs.current[i] = m;
            }}
            material={lambert(COLORS.brass)}
          >
            <cylinderGeometry args={[0.006, 0.006, 0.012, 12]} />
          </mesh>
        ))}
        <group name="table-top" ref={topRef} position={[0, SPECTRO.tableY, 0]}>
          <mesh material={lambert(COLORS.steel)} castShadow receiveShadow>
            <cylinderGeometry args={[SPECTRO.tableR, SPECTRO.tableR, 0.005, 40]} />
          </mesh>
          <mesh
            name="prism"
            ref={prismRef}
            geometry={prismG}
            material={glass()}
            position={[0, 0.0025, 0]}
          />
        </group>
      </group>
      <instancedMesh
        name="light-beads"
        ref={beads}
        args={[bead.g, bead.m, BEADS]}
        frustumCulled={false}
        visible={false}
      />
      <group position={[SPECTRO.slitX, SPECTRO.axisY, 0]}>
        <mesh name="beam-in" ref={inRef} geometry={beamIn} material={beamMat} visible={false} />
      </group>
      {[0, 1, 2].map((i) => (
        <group
          key={i}
          name={`beam-${i}`}
          position={[0, SPECTRO.axisY, 0]}
          ref={(g) => {
            outRefs.current[i] = g;
          }}
          visible={false}
        >
          <mesh geometry={beamOut} material={beamMat} />
        </group>
      ))}
    </group>
  );
}

/** The sodium lamp in its housing on a stand: a window towards +x that glows when it is on. */
export function SodiumLamp({ view }: { view: SpectroView }) {
  const geom = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.CylinderGeometry(0.045, 0.05, 0.014, 28),
          color: COLORS.black,
          position: [0, 0.007, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.007, 0.007, 0.1, 10),
          color: COLORS.steel,
          position: [0, 0.06, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.032, 0.032, 0.13, 24),
          color: COLORS.steelDark,
          position: [0, SPECTRO.axisY, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.034, 0.034, 0.012, 24),
          color: COLORS.black,
          position: [0, SPECTRO.axisY + 0.07, 0],
        },
      ]),
    [],
  );
  const glow = useRef<THREE.Mesh>(null);
  const win = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (glow.current) glow.current.visible = view.lampOn;
    if (win.current)
      (win.current.material as THREE.MeshBasicMaterial) = view.lampOn ? lampOnMat() : lampOffMat();
  });
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow receiveShadow />
      <mesh ref={win} position={[0.0325, SPECTRO.axisY, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.03, 0.06]} />
      </mesh>
      <mesh
        name="lamp-glow"
        ref={glow}
        position={[0.036, SPECTRO.axisY, 0]}
        rotation={[0, Math.PI / 2, 0]}
        material={additive('#ffb000', 0.45)}
        visible={false}
      >
        <circleGeometry args={[0.05, 24]} />
      </mesh>
    </group>
  );
}

let onMat: THREE.MeshBasicMaterial | null = null;
let offMat: THREE.MeshBasicMaterial | null = null;
const lampOnMat = () => (onMat ??= new THREE.MeshBasicMaterial({ color: '#ffd24a' }));
const lampOffMat = () => (offMat ??= new THREE.MeshBasicMaterial({ color: '#5a4e3a' }));
