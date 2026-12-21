/** Searle's bench of sheet 31, posed from the film's time. */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import { Thermometer } from '../../../apparatus/Thermometer';
import { Balance } from '../../../apparatus/Balance';
import { Beaker } from '../../../apparatus/Beaker';
import {
  BentTube,
  createGeneratorView,
  GEN,
  SteamGenerator,
} from '../../../apparatus/SteamGenerator';
import {
  Callipers,
  ConstantLevelTank,
  createSearleView,
  SearleRig,
  SEARLE,
  TANK,
  TankStand,
} from '../../../apparatus/Searle';
import { createViews } from '../../../apparatus/views';
import { STEAM_THERMOMETER } from '../../../sim/instruments';
import { COLORS, lambert, vertexColored } from '../../../apparatus/palette';
import { mergeColored, rodBetween } from '../../../apparatus/geometry';
import { Beams, FilmSet, Flow, type FilmClock } from '../../../apparatus/FilmSet';
import { pulse, ramp } from '../../../apparatus/film';
import {
  BEAKER_SCALE,
  HOSE_DRAIN,
  HOSE_OVER_BEAKER,
  INLET,
  LAYOUT,
  TUBE_POINTS,
  tankFloorY,
  thermoAt,
} from '../scene/layout';
import {
  arrows,
  catching,
  dark,
  DURATION,
  fill,
  gone,
  heatFlow,
  open,
  outletT,
  P,
  POWER,
  rodT,
  sections,
  shotAt,
  water,
} from './story';

const S = SEARLE;
const O = LAYOUT.searle;
const HEAD = 0.025;
/** the rod in the world: its axis */
export const AXIS = { y: O.y + S.rodY, z: O.z };
/** the three sections the film looks at (the holes are the outer two) */
export const SECTIONS = [S.t1x, S.t1x + P.d / 2, S.t1x + P.d];

const smooth = (x: number) => THREE.MathUtils.smootherstep(x, 0, 1);

/**
 * The rig with its front half cut away: only this mesh's material is clipped (a copy of the shared
 * one), where z is in front of the cut AND above the box's floor.
 */
function CutRig({ clock }: { clock: FilmClock }) {
  const root = useRef<THREE.Group>(null);
  const view = useMemo(() => createSearleView(), []);
  const kit = useMemo(() => {
    const front = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1);
    const floor = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.0085);
    return {
      front,
      mat: new THREE.MeshLambertMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        clippingPlanes: [front, floor],
        clipIntersection: true,
      }),
    };
  }, []);
  const lagging = useRef<THREE.Mesh>(null);
  const felt = useMemo(
    () => new THREE.MeshLambertMaterial({ color: '#c9c2b4', clippingPlanes: [kit.front] }),
    [kit],
  );
  useFrame(() => {
    const t = clock.t;
    const box = root.current!.getObjectByName('searle_box') as THREE.Mesh;
    box.material = kit.mat;
    const o = open(t);
    kit.front.constant = 0.09 + (AXIS.z - 0.09) * o;
    // the front lagging is only there to be cut open: the practical's own box is open already
    lagging.current!.visible = t < 3;
    view.vent = (t > 1 && t < 3.2) || (t > 9.4 && t < 12) ? 1 : 0;
    view.flowing = t > 12.4 && t < 17.8;
    view.streamLength = 0.05;
    view.hoseEnd.lerpVectors(HOSE_DRAIN, HOSE_OVER_BEAKER, catching(t)).sub(O);
  }, -1);
  // not cut: the chamber's wooden stand and the outlet's side pipe
  const whole = useMemo(() => {
    const h = S.rodY - S.chamber.r - 0.001;
    return mergeColored([
      {
        geometry: new THREE.BoxGeometry(0.0298, h, 0.0498),
        color: COLORS.wood,
        position: [S.chamber.x0 + 0.01, h / 2, 0],
      },
      rodBetween(
        [S.t3x, S.teeTop - 0.012, 0],
        [S.t3x, S.teeTop - 0.012, 0.075],
        0.004,
        COLORS.copper,
        8,
      ),
    ]);
  }, []);
  const { x0, x1, depth, height } = S.box;
  return (
    <group position={O}>
      <group ref={root}>
        <SearleRig view={view} spacing={P.d} />
      </group>
      <mesh ref={lagging} material={felt} position={[(x0 + x1) / 2, height / 2, depth / 4]}>
        <boxGeometry args={[x1 - x0 - 0.018, height - 0.017, depth / 2 - 0.002]} />
      </mesh>
      <mesh geometry={whole} material={vertexColored()} />
    </group>
  );
}

/** The rod's temperature as a glow over the copper: strongest at the steam, even fall to the coil. */
function Glow({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.Mesh>(null);
  const kit = useMemo(() => {
    const from = S.chamber.x0 + 0.0045;
    const len = S.rodTo + 0.0005 - from;
    const g = new THREE.CylinderGeometry(S.rodR + 0.0002, S.rodR + 0.0002, len, 24, 50, false)
      .rotateZ(Math.PI / 2)
      .translate(from + len / 2, S.rodY, 0);
    const n = g.getAttribute('position').count;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    return {
      g,
      m: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false }),
      cool: new THREE.Color('#9c3f1c'),
      hot: new THREE.Color('#ffa32b'),
      c: new THREE.Color(),
    };
  }, []);
  useFrame(() => {
    const t = clock.t;
    const on = open(t) * (1 - gone(t));
    const mesh = ref.current!;
    mesh.visible = t > 0.8 && on > 0.01;
    if (!mesh.visible) return;
    const p = kit.g.getAttribute('position');
    const col = kit.g.getAttribute('color') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const T = rodT(p.getX(i), t);
      const h = T < 76 ? (0.22 * (T - 29)) / 47 : 0.22 + (0.78 * (T - 76)) / 22;
      kit.c.lerpColors(kit.cool, kit.hot, Math.min(1, h));
      col.setXYZW(i, kit.c.r, kit.c.g, kit.c.b, Math.min(0.92, h * 0.95) * on);
    }
    col.needsUpdate = true;
  });
  return <mesh ref={ref} geometry={kit.g} material={kit.m} position={O} renderOrder={1} />;
}

/** Steam round the rod's end in the chamber: soft puffs in one draw call. */
const PUFFS = 26;
function ChamberSteam({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  const m = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#eef6fa',
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        fog: false,
      }),
    [],
  );
  useFrame(() => {
    const mesh = ref.current!;
    const on = open(clock.t);
    mesh.visible = on > 0.02;
    if (!mesh.visible) return;
    for (let i = 0; i < PUFFS; i++) {
      // down from the inlet, round the rod, to the outlet below
      const s = (clock.t * 0.32 + i / PUFFS) % 1;
      const side = i % 3 === 0 ? -0.35 : i % 2 ? 1 : -1;
      const a = Math.PI / 2 - side * Math.PI * s;
      const r = 0.026 + 0.003 * Math.sin(i * 5.1);
      o.position.set(
        O.x + S.chamber.x0 + 0.01 + 0.032 * ((i * 0.618) % 1),
        AXIS.y + Math.sin(a) * r,
        AXIS.z + Math.cos(a) * r * (Math.cos(a) > 0 ? 0.35 : 1) * 0.8,
      );
      o.scale.setScalar(on * (0.0045 + 0.0035 * Math.sin(Math.PI * s)));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, PUFFS]}
      material={m}
      frustumCulled={false}
      renderOrder={3}
    >
      <icosahedronGeometry args={[1, 1]} />
    </instancedMesh>
  );
}

// ---------- heat on the move ----------
const ROW = 0.025;
const ROWS = 12;
const LANES = [0.0105, 0, -0.0105];
const SPEED = 0.045;
const BEGIN = S.chamber.x0 + 0.012;
/** where the three lanes of a row turn off into the coil's water */
const TURN = [
  [0.024, 0.044, 0.03],
  [0.034, 0.03, 0.05],
] as const;
const ARC = 0.008;

/** Rows of three arrows march along the rod in step and leave it through the coil. */
function heatArrow(
  i: number,
  t: number,
  out: { x: number; y: number; z: number; a?: number; s: number },
) {
  const on = arrows(t);
  if (on < 0.01) return false;
  const lane = i % 3;
  const total = ROW * ROWS;
  const run = t * SPEED + Math.floor(i / 3) * ROW;
  const s = run % total;
  const odd = Math.floor(run / total) + Math.floor(i / 3);
  const h = LANES[lane]!;
  const up = lane === 0 ? 1 : lane === 2 ? -1 : odd % 2 ? 1 : -1;
  const bend = TURN[lane === 1 ? 1 : 0]![((odd % 3) + 3) % 3]! - BEGIN;
  let x = BEGIN + s;
  let y = h;
  let a = 0;
  let fade = Math.min(1, s / 0.012);
  if (s > bend) {
    const u = s - bend;
    const w = Math.min(1, u / (ARC * 1.57));
    a = (up * w * Math.PI) / 2;
    x = BEGIN + bend + ARC * Math.sin(w * 1.57);
    y = h + up * (ARC * (1 - Math.cos(w * 1.57)) + Math.max(0, u - ARC * 1.57));
    const outAt = S.rodR + 0.013;
    if (Math.abs(y) > outAt) return false;
    fade = Math.min(1, (outAt - Math.abs(y)) / 0.006);
  }
  const q = Math.min(1.25, Math.max(0, heatFlow(x, t) / POWER));
  if (q < 0.04) return false;
  out.x = O.x + x;
  out.y = AXIS.y + y;
  out.z = AXIS.z + 0.02;
  out.a = a;
  // the size is the heat a second through that place
  out.s = 0.0175 * Math.sqrt(q) * fade * on;
  return true;
}

/** the coil's water: in at the free end's tee, along the turns, up the other tee and out */
const COIL_PATH = (() => {
  const p: THREE.Vector3[] = [];
  const add = (x: number, y: number, z: number) => p.push(new THREE.Vector3(x, y, z).add(O));
  add(S.t4x + 0.05, S.teeTop - 0.012, 0);
  add(S.t4x + 0.02, S.teeTop - 0.012, 0);
  add(S.t4x, S.teeTop - 0.016, 0);
  const turns = 6;
  const x1 = S.rodTo - 0.004;
  for (let i = 0; i <= 96; i++) {
    const u = 1 - i / 96;
    const a = u * turns * 2 * Math.PI;
    const r = S.rodR + 0.0055;
    add(S.coilFrom + (x1 - S.coilFrom) * u, S.rodY + r * Math.cos(a), r * Math.sin(a));
  }
  add(S.t3x, S.teeTop - 0.016, 0);
  add(S.t3x, S.teeTop - 0.012, 0.02);
  add(S.t3x, S.teeTop - 0.012, 0.075);
  return new THREE.CatmullRomCurve3(p, false, 'catmullrom', 0.4);
})();
const DROPS = 54;
const AXIS_END = O.x + S.rodTo;
const spot = new THREE.Vector3();
function drop(warm: boolean) {
  return (i: number, t: number, out: { x: number; y: number; z: number; s: number }) => {
    const on = water(t);
    if (on < 0.01) return false;
    const u = (t * 0.085 + i / DROPS) % 1;
    COIL_PATH.getPointAt(u, spot);
    // behind the rod it is not seen
    if (spot.z < AXIS.z - 0.004 && spot.x < AXIS_END) return false;
    // the water warms up on its way: its blue beads give way to orange ones
    const w = THREE.MathUtils.smoothstep(u, 0.12, 0.9);
    const share = warm ? w : 1 - w;
    if (share < 0.03) return false;
    out.x = spot.x;
    out.y = spot.y;
    out.z = spot.z;
    out.s = 0.0062 * Math.sqrt(share) * on;
    return true;
  };
}

/** The three sections of the rod: bright rings that light up together as each row passes. */
function Sections({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(
    () => ({
      g: new THREE.TorusGeometry(S.rodR + 0.0035, 0.0013, 8, 40).rotateY(Math.PI / 2),
      m: new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }),
      o: new THREE.Object3D(),
    }),
    [],
  );
  useFrame(() => {
    const t = clock.t;
    const mesh = ref.current!;
    const on = sections(t);
    const area = pulse(t, 12.1, 12.6, 17, 17.4);
    mesh.visible = on > 0.01 || area > 0.01;
    if (!mesh.visible) return;
    const near = Math.abs((((t * SPEED + BEGIN - SECTIONS[0]!) / ROW + 0.5) % 1) - 0.5);
    const beat = 1 + 0.16 * Math.max(0, 1 - near * 5);
    SECTIONS.forEach((x, i) => {
      kit.o.position.set(O.x + x, AXIS.y, AXIS.z);
      kit.o.scale.setScalar(Math.max(on * beat, i === 1 ? area : 0) + 1e-6);
      kit.o.updateMatrix();
      mesh.setMatrixAt(i, kit.o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[kit.g, kit.m, 3]} frustumCulled={false} />;
}

/** The section's face, in the relation. */
function Face({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.Mesh>(null);
  const m = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        fog: false,
        depthTest: false,
      }),
    [],
  );
  useFrame(() => {
    const on = pulse(clock.t, 12.1, 12.6, 17, 17.4);
    ref.current!.visible = on > 0.01;
    ref.current!.scale.setScalar(on + 1e-6);
  });
  return (
    <mesh
      ref={ref}
      material={m}
      position={[O.x + SECTIONS[1]!, AXIS.y, AXIS.z]}
      rotation={[0, Math.PI / 2, 0]}
      renderOrder={4}
    >
      <circleGeometry args={[S.rodR + 0.002, 32]} />
    </mesh>
  );
}

/** d, marked between the two holes. */
const MARK_Y = AXIS.y + S.rodR + 0.012;
const X1 = O.x + S.t1x;
const X2 = X1 + P.d;
function spacing(i: number, t: number, out: { a: THREE.Vector3; b: THREE.Vector3; w: number }) {
  const on = pulse(t, 12.3, 12.9, 17, 17.4);
  if (on < 0.01) return false;
  const mid = (X1 + X2) / 2;
  const z = AXIS.z + 0.004;
  out.w = 0.0016;
  if (i === 0) {
    out.a.set(mid + (X1 - mid) * on, MARK_Y, z);
    out.b.set(mid + (X2 - mid) * on, MARK_Y, z);
  } else {
    const x = mid + ((i === 1 ? X1 : X2) - mid) * on;
    out.a.set(x, MARK_Y - 0.006, z);
    out.b.set(x, MARK_Y + 0.006, z);
  }
  return true;
}

function Hose({
  from,
  to,
  shown,
}: {
  from: () => THREE.Vector3;
  to: () => THREE.Vector3;
  shown: () => number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const kit = useMemo(() => ({ up: new THREE.Vector3(0, 1, 0), d: new THREE.Vector3() }), []);
  useFrame(() => {
    const l = ref.current!;
    const u = shown();
    l.visible = u > 0.01;
    if (!l.visible) return;
    const a = from();
    kit.d.subVectors(to(), a).multiplyScalar(u);
    l.position.copy(a).addScaledVector(kit.d, 0.5);
    const len = kit.d.length();
    l.quaternion.setFromUnitVectors(kit.up, kit.d.divideScalar(len));
    l.scale.set(1, len, 1);
  });
  return (
    <mesh ref={ref} material={lambert('#a2452f')}>
      <cylinderGeometry args={[0.0045, 0.0045, 1, 8]} />
    </mesh>
  );
}

const TANK_Y = tankFloorY(HEAD);
const feedFrom = new THREE.Vector3(LAYOUT.tank.x - TANK.w * 0.2, TANK_Y - 0.03, LAYOUT.tank.z);
const outletFrom = O.clone().add(new THREE.Vector3(S.t3x, S.teeTop - 0.012, 0.075));
const hoseEnd = new THREE.Vector3();
/** the beaker waits at the right, outside the picture */
const BEAKER_WAITS = LAYOUT.beaker.clone().add(new THREE.Vector3(0.34, 0, 0.1));

export function Stage({ lite, clock }: { lite: boolean; clock: FilmClock }) {
  const views = useMemo(() => createViews(), []);
  const gen = useMemo(() => createGeneratorView(), []);
  const tank = useMemo(() => ({ supply: true, drop: 0 }), []);
  const temps = useMemo(() => [0, 1, 2, 3, 4].map(() => ({ temp: 29, highlight: false })), []);
  const t1234 = useRef<THREE.Group>(null);
  const tankRef = useRef<THREE.Group>(null);
  const beaker = useRef<THREE.Group>(null);
  const callipers = useRef<THREE.Group>(null);
  const balance = useRef<THREE.Group>(null);
  const generator = useRef<THREE.Group>(null);
  const genThermo = useRef<THREE.Group>(null);
  const bulbs = useMemo(
    () => (['t1', 't2', 't3', 't4'] as const).map((id) => thermoAt(id, P.d)),
    [],
  );
  useFrame(() => {
    const t = clock.t;
    // out of the picture until the bench is seen as a whole
    generator.current!.visible = t > 18;
    genThermo.current!.visible = t > 18.2;
    const lit = t < 17.6;
    gen.burner.lit = lit;
    gen.head = lit ? 0.04 : 0;
    temps[4]!.temp = t < 18 ? P.steam : 29;
    temps[0]!.temp = rodT(S.t1x, t);
    temps[1]!.temp = rodT(S.t1x + P.d, t);
    temps[2]!.temp = outletT(t);
    temps[3]!.temp = P.theta4;
    const away = gone(t);
    t1234.current!.children.forEach((g, i) => {
      g.visible = away < 0.99;
      g.position.copy(bulbs[i]!);
      g.position.y += 0.5 * away;
      g.scale.setScalar(1 - 0.999 * smooth(away));
    });
    tankRef.current!.visible = away < 0.99;
    tankRef.current!.scale.setScalar(1 - 0.999 * smooth(away));
    const b = catching(t);
    const g = beaker.current!;
    g.visible = b > 0.001;
    g.position.lerpVectors(BEAKER_WAITS, LAYOUT.beaker, b);
    views.beaker.fill = fill(t);
    // out of the way of the close views, back in its place for step 1
    callipers.current!.position.copy(LAYOUT.callipers);
    const back = ramp(t, 17.6, 18.7);
    callipers.current!.visible = balance.current!.visible = back > 0;
    callipers.current!.position.z += 0.13 * (1 - back);
    balance.current!.position.copy(LAYOUT.balance);
    balance.current!.position.x += 0.5 * (1 - back);
    hoseEnd.lerpVectors(HOSE_DRAIN, HOSE_OVER_BEAKER, b);
  }, -2);
  return (
    <>
      <FilmSet
        clock={clock}
        lite={lite}
        duration={DURATION}
        shotAt={shotAt}
        dark={dark}
        depth={0.45}
      />
      <Room />
      <group ref={generator} position={LAYOUT.generator}>
        <SteamGenerator view={gen} lite={lite} />
        <group ref={genThermo} position={[GEN.thermoX, GEN.waterY - 0.03, GEN.thermoZ]}>
          <Thermometer spec={STEAM_THERMOMETER} view={temps[4]!} />
        </group>
      </group>
      <BentTube points={TUBE_POINTS} />
      <CutRig clock={clock} />
      <Glow clock={clock} />
      <ChamberSteam clock={clock} />
      <group ref={t1234}>
        {bulbs.map((b, i) => (
          <group key={i} position={b}>
            <Thermometer spec={STEAM_THERMOMETER} view={temps[i]!} />
          </group>
        ))}
      </group>
      <group position={[LAYOUT.tank.x, 0, LAYOUT.tank.z - 0.06]}>
        <TankStand clampY={() => TANK_Y + TANK.h * 0.6} />
      </group>
      <group ref={tankRef} position={[LAYOUT.tank.x, TANK_Y, LAYOUT.tank.z]}>
        <ConstantLevelTank view={tank} />
      </group>
      <Hose from={() => feedFrom} to={() => INLET} shown={() => 1 - gone(clock.t)} />
      <Hose from={() => outletFrom} to={() => hoseEnd} shown={() => ramp(clock.t, 11.3, 12.2)} />
      <group ref={beaker}>
        <group scale={BEAKER_SCALE}>
          <Beaker view={views.beaker} streamLength={0.01} />
        </group>
      </group>
      <group ref={balance}>
        <Balance view={views.balance} />
      </group>
      <group ref={callipers}>
        <Callipers gap={0.012} />
      </group>

      <Flow clock={clock} n={ROWS * 3} kind="arrow" color="#fff0b8" at={heatArrow} />
      <Flow clock={clock} n={DROPS} kind="bead" color="#5cc8ff" at={drop(false)} />
      <Flow clock={clock} n={DROPS} kind="bead" color="#ff9d4d" at={drop(true)} />
      <Sections clock={clock} />
      <Face clock={clock} />
      <Beams clock={clock} n={3} color="#ffffff" at={spacing} onTop />
    </>
  );
}
