/**
 * The 3D bench of sheet 27: two retort stands with the calorimeter hanging between them on
 * threads, the thermometer through its lid, the fan blowing at it, the four-beam balance and the
 * beakers of hot water and hot coconut oil. Rendering reads the simulation and the run store; it
 * owns no physics.
 */
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Room, ClampStand } from '../../../apparatus/Room';
import { Calorimeter, CAL, CAL_HEIGHT } from '../../../apparatus/Calorimeter';
import { Thermometer, threadTopY, READ_VIEW_SHIFT } from '../../../apparatus/Thermometer';
import { Balance } from '../../../apparatus/Balance';
import { Beaker } from '../../../apparatus/Beaker';
import { DeskFan } from '../../../apparatus/Fan';
import { COLORS, lambert } from '../../../apparatus/palette';
import { createViews, type LabViews } from '../../../apparatus/views';
import { balancePointer, riderSum } from '../../../sim/instruments';
import { COOL_PARAMS } from '../../../sim/coolParams';
import { CameraRig, type Pose } from '../../../apparatus/CameraRig';
import { Placeable } from '../../../apparatus/Placeable';
import { usePlaceDrag } from '../../../apparatus/placement';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { driveFrame, activeKind } from '../driver';
import { READ_DISTANCE, SPEC, thermoTemp } from '../truth';
import { useRun } from '../run';
import { useGame } from '../game';
import { placeItem } from '../stages/s1Setup';
import { CAMERA_PRESETS, FOV } from './cameras';
import {
  ARM,
  BEAKER_POUR,
  CAL_ON_BALANCE,
  CLAMP_Y,
  LAYOUT,
  LAYOUT_RULES,
  STAND_X,
  THERMO_IN,
  THERMO_LIFT,
  THREADS,
  TRAY,
  type SetupItem,
} from './layout';

/** coconut oil, pale yellow; water keeps the shared water colour */
const OIL = '#e9cf6a';
/** the lid set aside on the bench beside the stands while pouring (calorimeter-local) */
const LID_REST: [number, number, number] = [-0.08, -LAYOUT.calorimeter.y + 0.0015, 0.08];

/** Advances the simulation in fixed steps: real time × speed, capped per frame. */
function SimDriver() {
  const acc = useRef({ v: 0 });
  const lastHud = useRef(0);
  useFrame((_, delta) => {
    driveFrame(delta, acc.current);
    const now = performance.now();
    if (now - lastHud.current > 100) {
      lastHud.current = now;
      useRun.setState({ hudTick: useRun.getState().lab.state.t });
    }
  });
  return null;
}

function thermoY(): number {
  const run = useRun.getState();
  const base = run.calorimeterAt === 'balance' ? THERMO_IN.y + 0.05 : THERMO_IN.y;
  return base + (run.thermoIn ? 0 : THERMO_LIFT);
}

/** Copies simulation and interaction state into the apparatus views. */
function ViewBinder({ views }: { views: LabViews }) {
  useFrame(({ clock }) => {
    const run = useRun.getState();
    const lab = run.lab;
    const s = lab.state;
    views.calThermo.temp = thermoTemp(lab, run.thermoIn);
    const cal = views.calorimeter;
    cal.waterLevel = lab.depth;
    cal.lidAside += ((s.lid ? 0 : 1) - cal.lidAside) * 0.1;
    cal.stirOffset = s.stirring ? 0.01 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 5)) : 0;
    cal.cutaway += ((run.showInside ? 1 : 0) - cal.cutaway) * 0.06;
    // the fill mark, while pouring
    cal.ghostLevel = activeKind() && run.stopwatchStart === null ? lab.hidden.markDepth : null;

    views.balance.riders = run.riders;
    const onPan = run.calorimeterAt === 'balance';
    views.balance.pointer = balancePointer(onPan ? lab.massTotal * 1000 : 0, riderSum(run.riders));
    views.balance.load = onPan ? 'calorimeter' : 'none';
  }, -1);
  return null;
}

/** The reading view: eye level with the thread top, `eyeOffset` above it. */
function zoomPose(views: LabViews, out: Pose): boolean {
  const run = useRun.getState();
  if (!run.zoom) return false;
  out.target.set(
    THERMO_IN.x + READ_VIEW_SHIFT,
    thermoY() + threadTopY(SPEC, views.calThermo.temp),
    THERMO_IN.z,
  );
  out.position.set(
    out.target.x + 0.002,
    out.target.y + run.eyeOffset,
    out.target.z + READ_DISTANCE,
  );
  return true;
}

function Item({
  item,
  at,
  children,
}: {
  item: SetupItem;
  at: THREE.Vector3;
  children: React.ReactNode;
}) {
  return (
    <Placeable
      name={'part:' + item}
      at={at}
      tray={TRAY[item]}
      isPlaced={() => useRun.getState().placed[item]}
      canPick={() => useGame.getState().stage === 'setup' && !useRun.getState().placed[item]}
      place={() => placeItem(item)}
    >
      {children}
    </Placeable>
  );
}

/** The two stands with their clamps and the threads the calorimeter hangs from. */
function Stands() {
  const threads = useMemo(
    () =>
      THREADS.map(([a, b]) => {
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const len = a.distanceTo(b);
        const q = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          b.clone().sub(a).normalize(),
        );
        return { mid, len, q };
      }),
    [],
  );
  const showThreads = () => useRun.getState().placed.calorimeter;
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.visible = showThreads() && useRun.getState().calorimeterAt === 'stand';
  });
  return (
    <group>
      <group position={[-STAND_X, 0, 0]} scale={[-1, 1, 1]}>
        <ClampStand armLength={ARM} clampY={CLAMP_Y} />
      </group>
      <group position={[STAND_X, 0, 0]}>
        <ClampStand armLength={ARM} clampY={CLAMP_Y} />
      </group>
      <group ref={g} position={[0, 0, -LAYOUT.stands.z]}>
        {threads.map((t, i) => (
          <mesh key={i} position={[t.mid.x, t.mid.y, t.mid.z]} quaternion={t.q}>
            <cylinderGeometry args={[0.0007, 0.0007, t.len, 4]} />
            <meshLambertMaterial color={COLORS.rubber} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** The calorimeter: tray → hanging on the threads, and carried to the balance pan for weighing. */
function CalorimeterGroup({ views }: { views: LabViews }) {
  const ref = useRef<THREE.Group>(null);
  const first = useRef(true);
  const base = useMemo(() => new THREE.Vector3(), []);
  const { handlers, held, canPick } = usePlaceDrag(ref, {
    at: LAYOUT.calorimeter,
    canPick: () => useGame.getState().stage === 'setup' && !useRun.getState().placed.calorimeter,
    place: () => placeItem('calorimeter'),
  });
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const h = held();
    if (h) {
      g.position.set(h.x, LAYOUT.calorimeter.y + 0.03, h.z);
      base.copy(g.position);
      return;
    }
    const run = useRun.getState();
    const target = !run.placed.calorimeter
      ? TRAY.calorimeter
      : run.calorimeterAt === 'balance'
        ? CAL_ON_BALANCE
        : LAYOUT.calorimeter;
    const k = first.current ? 1 : 1 - Math.exp(-delta * 5);
    first.current = false;
    base.lerp(target, k);
    if (base.distanceToSquared(target) < 1e-8) base.copy(target);
    const away = Math.hypot(base.x - target.x, base.z - target.z);
    g.position.copy(base);
    g.position.y += Math.min(0.04, away * 0.5);
    if (run.calorimeterAt === 'balance' && run.placed.calorimeter)
      g.position.y += views.balance.panOffset;
  });
  /** "What if?" (D94): the wall is painted a dull black instead of polished */
  const black = useRun((s) => (s.lab.hidden.emissivity ?? 0) > 0.5);
  const tint = () => (useRun.getState().lab.state.contents === 'liquid' ? OIL : COLORS.water);
  return (
    <group
      ref={ref}
      name="part:calorimeter"
      {...handlers}
      onPointerOver={() => {
        if (canPick()) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      <Calorimeter view={views.calorimeter} lidRest={LID_REST} polished tint={tint} />
      {black && (
        <mesh
          position={[0, CAL_HEIGHT / 2, 0]}
          material={lambert(COLORS.black)}
          userData={{ noCollide: true }}
        >
          <cylinderGeometry
            args={[CAL.innerRadius + 0.0022, CAL.innerRadius + 0.0022, CAL_HEIGHT, 28, 1, true]}
          />
        </mesh>
      )}
    </group>
  );
}

/** The thermometer through the lid: in the contents, or lifted into the air. */
function ThermometerGroup({ views }: { views: LabViews }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const run = useRun.getState();
    const x = run.calorimeterAt === 'balance' ? CAL_ON_BALANCE.x + CAL.thermoX : THERMO_IN.x;
    const z = run.calorimeterAt === 'balance' ? CAL_ON_BALANCE.z + 0.004 : THERMO_IN.z;
    const k = 1 - Math.exp(-delta * 6);
    g.position.x += (x - g.position.x) * k;
    g.position.z += (z - g.position.z) * k;
    g.position.y += (thermoY() - g.position.y) * k;
    g.visible = run.placed.calorimeter;
  });
  return (
    <group
      ref={ref}
      name="part:calThermo"
      position={[THERMO_IN.x, THERMO_IN.y + THERMO_LIFT, THERMO_IN.z]}
    >
      <Thermometer spec={SPEC} view={views.calThermo} />
    </group>
  );
}

/** A beaker of hot water or hot oil; it moves over the calorimeter and tilts while pouring. */
function PourBeaker({ kind, rest }: { kind: 'water' | 'liquid'; rest: THREE.Vector3 }) {
  const ref = useRef<THREE.Group>(null);
  const view = useMemo(() => ({ tilt: 0, pouring: false, fill: 0.85, highlight: false }), []);
  const streamLength = BEAKER_POUR.y - (LAYOUT.calorimeter.y + 0.03);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const run = useRun.getState();
    const mine = activeKind() === kind && run.pouring && run.calorimeterAt === 'stand';
    g.position.lerp(mine ? BEAKER_POUR : rest, 1 - Math.exp(-delta * 5));
    view.tilt += ((mine ? 1 : 0) - view.tilt) * 0.12;
    view.pouring = mine && view.tilt > 0.8;
    const lab = run.lab;
    // the beaker empties as the calorimeter fills (to about a third left at the mark)
    if (lab.state.contents === kind) view.fill = Math.max(0.3, 0.85 - lab.fill * 0.6);
  });
  return (
    <group
      ref={ref}
      name={kind === 'water' ? 'part:waterBeaker' : 'part:oilBeaker'}
      position={rest.toArray()}
    >
      <Beaker view={view} streamLength={streamLength} tint={kind === 'liquid' ? OIL : undefined} />
    </group>
  );
}

export function Scene({ lite }: { lite: boolean }) {
  const views = useMemo(() => createViews(), []);
  const gl = useThree((s) => s.gl);
  const inside = useRun((s) => s.showInside);
  useEffect(() => {
    if (inside) gl.localClippingEnabled = true; // the calorimeter's cross-section
  }, [gl, inside]);
  const fanOn = () => useRun.getState().lab.state.fan > 0;
  const fanLevel = () => useRun.getState().lab.state.fan / (COOL_PARAMS.fanH.length - 1);
  return (
    <>
      <color attach="background" args={['#e6f0ee']} />
      <hemisphereLight args={['#ffffff', '#c9b79a', 1.6]} />
      <directionalLight
        position={[-0.6, 1.2, 0.8]}
        intensity={1.5}
        castShadow={!lite}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-0.7}
        shadow-camera-right={0.7}
        shadow-camera-top={0.7}
        shadow-camera-bottom={-0.4}
        shadow-camera-near={0.5}
        shadow-camera-far={3}
        shadow-bias={-0.0005}
      />
      <Room />

      <Item item="stands" at={LAYOUT.stands}>
        <Stands />
      </Item>
      <CalorimeterGroup views={views} />
      <ThermometerGroup views={views} />
      <Item item="fan" at={LAYOUT.fan}>
        {/* DeskFan blows towards −x; here it stands left of the calorimeter */}
        <group rotation={[0, Math.PI, 0]}>
          <DeskFan isOn={fanOn} level={fanLevel} />
        </group>
      </Item>
      <group name="part:balance" position={LAYOUT.balance.toArray()}>
        <Balance view={views.balance} />
      </group>
      <PourBeaker kind="water" rest={LAYOUT.waterBeaker} />
      <PourBeaker kind="liquid" rest={LAYOUT.oilBeaker} />

      <SimDriver />
      <ViewBinder views={views} />
      <CameraRig
        presets={CAMERA_PRESETS}
        fov={FOV}
        preset={() => useRun.getState().camera}
        zoom={(out) => zoomPose(views, out)}
      />
      <PerfProbe />
      {DEBUG && <LayoutProbe rules={LAYOUT_RULES} />}
    </>
  );
}
