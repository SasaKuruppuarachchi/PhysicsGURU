/**
 * The 3D bench of sheet 28: wooden supports, the calorimeter with the gauze stirrer, the
 * thermometer on its clamp, the four-beam balance, the warm-water beaker, the bowl of ice pieces
 * and the filter paper. Rendering reads the simulation and the run store; it owns no physics.
 */
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Room, ClampStand } from '../../../apparatus/Room';
import { Calorimeter, CAL } from '../../../apparatus/Calorimeter';
import { Thermometer, threadTopY, READ_VIEW_SHIFT } from '../../../apparatus/Thermometer';
import { Balance } from '../../../apparatus/Balance';
import { Beaker } from '../../../apparatus/Beaker';
import { Splash } from '../../../apparatus/Effects';
import { FilterPaper, IceBowl, IceHeld, IceInWater, WoodenSupports } from '../../../apparatus/Ice';
import { createViews, type LabViews } from '../../../apparatus/views';
import { balancePointer, riderSum } from '../../../sim/instruments';
import { CameraRig, type Pose } from '../../../apparatus/CameraRig';
import { Placeable } from '../../../apparatus/Placeable';
import { usePlaceDrag } from '../../../apparatus/placement';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { driveFrame } from '../driver';
import { READ_DISTANCE, SPEC, thermoTemp } from '../truth';
import { useRun } from '../run';
import { useGame } from '../game';
import { CONFIG, CUT_STAGES } from '../content';
import { placeItem } from '../stages/s1Setup';
import { CutAnchors } from '../ui/CutButton';
import { CAMERA_PRESETS, FOV } from './cameras';
import {
  BEAKER_POUR,
  CAL_ON_BALANCE,
  CLAMP_Y,
  ICE_PATH,
  LAYOUT,
  LAYOUT_RULES,
  THERMO_IN,
  THERMO_LIFT,
  TRAY,
  type SetupItem,
} from './layout';

/** density of ice, kg m⁻³ (only for the size of the drawn cubes) */
const ICE_DENSITY = 917;
const edge = (m: number) => Math.cbrt(Math.max(0, m) / ICE_DENSITY);
/** dew mass that shows as a full misty film, kg */
const DEW_FULL = 0.0001;
/** the gauze holds the pieces under for this long after a stroke, s (simulated) */
const SUBMERGED_FOR = 3;
/** the lid set aside on the bench beside the supports (calorimeter-local) */
const LID_REST: [number, number, number] = [-0.075, -LAYOUT.calorimeter.y + 0.0015, 0.07];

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

/** Thermometer height now: down in the water, or lifted by the clamp. */
function thermoY(): number {
  return THERMO_IN.y + (useRun.getState().thermoIn ? 0 : THERMO_LIFT);
}

/** Copies simulation and interaction state into the apparatus views. */
function ViewBinder({ views }: { views: LabViews }) {
  useFrame(({ clock }) => {
    const run = useRun.getState();
    const lab = run.lab;
    const s = lab.state;
    const stage = useGame.getState().stage;
    const onSupports = run.calorimeterAt === 'supports';
    views.calThermo.temp = thermoTemp(lab, run.thermoIn);
    const cal = views.calorimeter;
    cal.waterLevel = lab.waterLevel();
    // the lid goes aside while warm water is poured in, and lifts while a piece goes in
    const aside = (stage === 'm2' || run.showPour) && onSupports ? 1 : 0;
    cal.lidAside += (aside - cal.lidAside) * 0.1;
    const open = run.held.phase === 'above' || run.held.phase === 'lowering' ? 1 : 0;
    cal.lidOpen += (open - cal.lidOpen) * 0.15;
    const cut = run.showInside || (CUT_STAGES.includes(stage) && run.cut.calorimeter) ? 1 : 0;
    cal.cutaway += (cut - cal.cutaway) * 0.06;
    cal.dew = Math.min(1, s.dewMass / DEW_FULL);
    const stirring = (run.speed > 1 && run.thermoIn) || s.t < run.stirUntil;
    cal.stirOffset = stirring ? 0.012 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 9)) : 0;

    const ice = views.ice;
    const h = run.held;
    ice.held = h.phase;
    ice.progress = h.phase === 'lowering' ? 1 : Math.min(1, h.t / CONFIG.moveTime);
    ice.height = h.height;
    ice.heldSize = edge(lab.nextPieceMass);
    ice.inWater = s.pieces.map((p) => edge(p.mass));
    ice.submerged = s.t - s.lastStirT < SUBMERGED_FOR;

    views.balance.riders = run.riders;
    const trueG = onSupports ? 0 : lab.massTotal * 1000;
    views.balance.pointer = balancePointer(trueG, riderSum(run.riders));
    views.balance.load = onSupports ? 'none' : 'calorimeter';
    const pouring = run.pouring || run.showPour;
    views.beaker.tilt += ((pouring ? 1 : 0) - views.beaker.tilt) * 0.12;
    views.beaker.pouring = pouring && views.beaker.tilt > 0.8;
    views.splash.count = run.splashCount;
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

/** A set-up item of this sheet (shared src/apparatus/Placeable.tsx). */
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

/** The calorimeter: tray → supports, and carried to the balance pan for weighing. */
function CalorimeterGroup({ views }: { views: LabViews }) {
  const ref = useRef<THREE.Group>(null);
  const first = useRef(true);
  const base = useMemo(() => new THREE.Vector3(), []);
  const { handlers, held, canPick } = usePlaceDrag(ref, {
    at: LAYOUT.calorimeter,
    canPick: () => useGame.getState().stage === 'setup' && !useRun.getState().placed.calorimeter,
    place: () => placeItem('calorimeter'),
  });
  const surface = () => CAL.bottom + views.calorimeter.waterLevel;
  const insideVisible = () => views.calorimeter.lidOpen > 0.5 || views.calorimeter.cutaway > 0.3;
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
    // carried in an arc: the lift depends only on the distance still to go
    const away = Math.hypot(base.x - target.x, base.z - target.z);
    g.position.copy(base);
    g.position.y += Math.min(0.04, away * 0.5);
    if (run.calorimeterAt === 'balance' && run.placed.calorimeter)
      g.position.y += views.balance.panOffset;
  });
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
      <Calorimeter view={views.calorimeter} lidRest={LID_REST} gauzeStirrer />
      <IceInWater view={views.ice} surfaceY={surface} visible={insideVisible} />
    </group>
  );
}

/** The thermometer on the clamp: lowered into the water or lifted out. */
function ThermometerGroup({ views }: { views: LabViews }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    g.position.y += (thermoY() - g.position.y) * (1 - Math.exp(-delta * 6));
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

function BeakerGroup({ views }: { views: LabViews }) {
  const ref = useRef<THREE.Group>(null);
  const streamLength = BEAKER_POUR.y - (LAYOUT.calorimeter.y + 0.03);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const { pouring, showPour } = useRun.getState();
    g.position.lerp(
      pouring || showPour ? BEAKER_POUR : LAYOUT.beakerRest,
      1 - Math.exp(-delta * 5),
    );
  });
  return (
    <group ref={ref} name="part:beaker" position={LAYOUT.beakerRest.toArray()}>
      <Beaker view={views.beaker} streamLength={streamLength} />
    </group>
  );
}

export function Scene({ lite }: { lite: boolean }) {
  const views = useMemo(() => createViews(), []);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.localClippingEnabled = true; // cross-section of the calorimeter (ice stage)
  }, [gl]);
  const waterY = () => LAYOUT.calorimeter.y + CAL.bottom + views.calorimeter.waterLevel;
  const splashOrigin = useMemo(
    () => LAYOUT.calorimeter.clone().add(new THREE.Vector3(0, 0.07, 0)),
    [],
  );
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

      <Item item="supports" at={LAYOUT.supports}>
        <WoodenSupports />
      </Item>
      <CalorimeterGroup views={views} />
      <Item item="iceBowl" at={LAYOUT.iceBowl}>
        <IceBowl />
      </Item>
      <Item item="paper" at={LAYOUT.paper}>
        <FilterPaper />
      </Item>
      <group name="part:clampStand" position={LAYOUT.clampStand.toArray()}>
        <ClampStand armLength={LAYOUT.clampStand.x - THERMO_IN.x} clampY={CLAMP_Y} />
      </group>
      <ThermometerGroup views={views} />
      <group name="part:balance" position={LAYOUT.balance.toArray()}>
        <Balance view={views.balance} />
      </group>
      <BeakerGroup views={views} />
      <IceHeld
        view={views.ice}
        bowl={ICE_PATH.bowl}
        paper={ICE_PATH.paper}
        above={ICE_PATH.above}
        waterY={waterY}
      />
      {!lite && <Splash view={views.splash} origin={splashOrigin} />}

      <CutAnchors />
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
