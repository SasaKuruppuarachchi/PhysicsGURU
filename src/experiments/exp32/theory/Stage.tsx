/** Sheet 32's cell, meters, rheostat and key, joined in the sheet's circuit and posed from time. */
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import {
  AnalogMeter,
  DryCell,
  FixedResistor,
  Rheostat,
  TapKey,
  type MeterView,
  type RheostatView,
} from '../../../apparatus/CellMeters';
import { mergeColored, type ColoredPart } from '../../../apparatus/geometry';
import { vertexColored } from '../../../apparatus/palette';
import { FilmSet, Flow, type FilmClock, type Mark } from '../../../apparatus/FilmSet';
import { SETUP_ITEMS, TRAY, type SetupItem } from '../scene/layout';
import {
  away,
  blocks,
  charges,
  circuit,
  dark,
  drift,
  DURATION,
  keyDown,
  open,
  P,
  risen,
  shared,
  shotAt,
  slider,
  TALL,
  wires,
} from './story';
import { CELL, FILM, LENGTH, spotAt, WIRE_TUBES, type Spot } from './loop';

/** From its place in the film's circuit to the tray, where step 1 starts. */
function Part({
  item,
  clock,
  children,
}: {
  item: SetupItem;
  clock: FilmClock;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const u = away(SETUP_ITEMS.indexOf(item), clock.t);
    const g = ref.current!;
    g.position.lerpVectors(FILM[item].at, TRAY[item], u);
    g.position.y += 0.09 * Math.sin(Math.PI * u);
    g.rotation.y = FILM[item].turn * (1 - u);
  });
  return <group ref={ref}>{children}</group>;
}

// ---------- the cell cut open ----------
/** grains of the mix the charges have to pass between */
const GRAINS = Array.from({ length: 90 }, (_, i) => {
  const rnd = (k: number) => {
    const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  return { x: -0.0255 + 0.0495 * rnd(1), y: 0.0245 * (rnd(2) - 0.5), r: 0.0009 + 0.0011 * rnd(3) };
}).filter((g) => Math.abs(g.y) > 0.0036);

/** The real cell, its front half cut away in front of its axis, and what is inside. */
function CutCell({ clock }: { clock: FilmClock }) {
  const root = useRef<THREE.Group>(null);
  const kit = useMemo(() => {
    const front = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1);
    return {
      front,
      mat: new THREE.MeshLambertMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        // cut only the can: above its holder and between the brass clips
        clippingPlanes: [
          front,
          new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.0125),
          new THREE.Plane(new THREE.Vector3(1, 0, 0), -0.0305),
          new THREE.Plane(new THREE.Vector3(-1, 0, 0), -0.0305),
        ],
        clipIntersection: true,
      }),
    };
  }, []);
  const inside = useMemo(() => {
    const z = -0.0003;
    const box = (
      w: number,
      h: number,
      color: string,
      x: number,
      y: number,
      dz = 0,
    ): ColoredPart => ({
      geometry: new THREE.BoxGeometry(w, h, 0.0006),
      color,
      position: [x, y, z + dz],
    });
    const parts: ColoredPart[] = [
      // the zinc can, the pale paste, the black mix, the carbon rod out to the + cap
      box(0.0586, 0.0306, '#aeb9c4', 0, 0),
      box(0.055, 0.0284, '#d9cfae', -0.0008, 0, 0.0002),
      box(0.0535, 0.0256, '#30343c', -0.0008, 0, 0.0004),
      {
        geometry: new THREE.CylinderGeometry(0.0028, 0.0028, 0.05, 14).rotateZ(Math.PI / 2),
        color: '#6b7480',
        position: [-0.006, 0, 0],
      },
    ];
    for (const g of GRAINS)
      parts.push({
        geometry: new THREE.IcosahedronGeometry(g.r, 1),
        color: '#77695f',
        position: [g.x, g.y, 0.0004],
      });
    return mergeColored(parts);
  }, []);
  const inner = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const cell = root.current!.getObjectByName('drycell') as THREE.Mesh;
    const o = open(clock.t);
    // whole again, it is the practical's own cell
    if (o > 0.002) cell.material = kit.mat;
    else cell.material = vertexColored();
    kit.front.constant = CELL.z + 0.0165 * (1 - o);
    inner.current!.visible = o > 0.002;
  }, -1);
  return (
    <>
      <group ref={root}>
        <DryCell />
      </group>
      <mesh
        ref={inner}
        geometry={inside}
        material={vertexColored()}
        position={[0, CELL.y, -0.006]}
      />
    </>
  );
}

/** The tap key, its lever set from the film's time (the part's own moves with real time). */
function FilmKey({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const lever = ref.current!.children[0]!.children[1]!;
    lever.rotation.z = keyDown(clock.t) ? -0.12 : 0;
  });
  return (
    <group ref={ref}>
      <TapKey down={() => keyDown(clock.t)} />
    </group>
  );
}

function Wires({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.Mesh>(null);
  const kit = useMemo(
    () => ({
      g: mergeColored(WIRE_TUBES),
      m: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }),
    }),
    [],
  );
  useFrame(() => {
    const on = wires(clock.t);
    ref.current!.visible = on > 0.01;
    kit.m.opacity = on;
  });
  return <mesh ref={ref} geometry={kit.g} material={kit.m} />;
}

// ---------- charge on the move ----------
const COUNT = Math.round(LENGTH / 0.0125);
const LANES = [0.0098, -0.0062, 0.0058, -0.0104, 0.0002];
const spot: Spot = { p: new THREE.Vector3(), part: 'wire', f: 0 };

/** As many pass every place in a second; in the cell they share its width in five lanes. */
function bead(i: number, t: number, out: Mark) {
  const on = charges(t);
  if (on < 0.01) return false;
  spotAt(drift(t) + (i * LENGTH) / COUNT, slider(t), spot);
  const { p, f } = spot;
  out.x = p.x;
  out.y = p.y;
  out.z = p.z;
  if (spot.part === 'cell') {
    const fan = Math.min(1, Math.sin(Math.PI * f) * 2.2);
    out.y += fan * (LANES[i % 5]! + 0.0012 * Math.sin(f * 40 + i * 2));
    out.z += 0.003;
  }
  // small beside the cell, larger round the whole loop
  const near = 1 - THREE.MathUtils.smoothstep(t, 2.7, 3.8);
  out.s = on * (spot.part === 'cell' ? 0.0034 : 0.0068 - 0.0024 * near);
  return true;
}

// ---------- E and its three parts ----------
const WIDTH = 0.026;
/** Three solid blocks, as tall as the voltages they stand for, and the clear outline of E. */
function Shares({ clock }: { clock: FilmClock }) {
  const solid = useRef<THREE.InstancedMesh>(null);
  const ghost = useRef<THREE.Group>(null);
  const kit = useMemo(() => {
    const g = new THREE.BoxGeometry(WIDTH, 1, WIDTH).translate(0, 0.5, 0);
    return {
      g,
      edges: new THREE.EdgesGeometry(g),
      o: new THREE.Object3D(),
      m: new THREE.MeshLambertMaterial({ fog: false }),
      colors: ['#f2401c', '#f59f00', '#1688ea'].map((c) => new THREE.Color(c)),
      line: new THREE.LineBasicMaterial({ color: '#ffffff', fog: false }),
      clear: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        fog: false,
      }),
    };
  }, []);
  useFrame(() => {
    const t = clock.t;
    const up = risen(t);
    const mesh = solid.current!;
    mesh.visible = ghost.current!.visible = up > 0.01;
    if (up <= 0.01) return;
    const b = blocks(t);
    [b.r, b.R1, b.V].forEach((x, i) => {
      kit.o.position.copy(x.foot);
      // it grows out of the cell, foot first
      if (shared(t) <= 0) kit.o.position.y = b.r.foot.y + (x.foot.y - b.r.foot.y) * up;
      kit.o.scale.set(1, Math.max(1e-4, x.size * TALL * up), 1);
      kit.o.updateMatrix();
      mesh.setMatrixAt(i, kit.o.matrix);
      mesh.setColorAt(i, kit.colors[i]!);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    ghost.current!.position.copy(b.r.foot);
    ghost.current!.scale.set(1.02, P.E * TALL * up, 1.02);
  });
  return (
    <>
      <instancedMesh ref={solid} args={[kit.g, kit.m, 3]} frustumCulled={false} />
      <group ref={ghost}>
        <mesh geometry={kit.g} material={kit.clear} renderOrder={3} />
        <lineSegments geometry={kit.edges} material={kit.line} />
      </group>
    </>
  );
}

export function Stage({ lite, clock }: { lite: boolean; clock: FilmClock }) {
  const amm = useMemo<MeterView>(() => ({ needle: 0 }), []);
  const volt = useMemo<MeterView>(() => ({ needle: 0 }), []);
  const rh = useMemo<RheostatView>(() => ({ slider: 1 }), []);
  useFrame(() => {
    const c = circuit(clock.t);
    amm.needle = c.I / 0.2;
    volt.needle = c.V / 2;
    rh.slider = Math.min(1, slider(clock.t));
  }, -2);
  return (
    <>
      <FilmSet
        clock={clock}
        lite={lite}
        duration={DURATION}
        shotAt={shotAt}
        dark={dark}
        light={{ shadow: { x: 0.8, top: 0.7, bottom: -0.5 } }}
        depth={0.5}
      />
      <Room />
      <Part item="cell" clock={clock}>
        <CutCell clock={clock} />
      </Part>
      <Part item="key" clock={clock}>
        <FilmKey clock={clock} />
      </Part>
      <Part item="amm" clock={clock}>
        <AnalogMeter view={amm} name="ammeter" />
      </Part>
      <Part item="r1" clock={clock}>
        <FixedResistor />
      </Part>
      <Part item="rheostat" clock={clock}>
        <Rheostat view={rh} />
      </Part>
      <Part item="volt" clock={clock}>
        <AnalogMeter view={volt} name="voltmeter" />
      </Part>
      <Wires clock={clock} />
      <Shares clock={clock} />
      <Flow clock={clock} n={COUNT} kind="bead" color="#ffe37a" at={bead} />
    </>
  );
}
