import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Room, ClampStand } from '../../../apparatus/Room';
import { Tripod, AsbestosScreen } from '../../../apparatus/Tripod';
import { Burner } from '../../../apparatus/Burner';
import { Heater, HEATER } from '../../../apparatus/Heater';
import { Calorimeter, CAL } from '../../../apparatus/Calorimeter';
import { Thermometer, threadTopY, READ_VIEW_SHIFT } from '../../../apparatus/Thermometer';
import { Balance } from '../../../apparatus/Balance';
import { Stopwatch } from '../../../apparatus/Stopwatch';
import { Beaker } from '../../../apparatus/Beaker';
import { Pieces, Splash, Steam } from '../../../apparatus/Effects';
import { createViews, type LabViews } from '../../../apparatus/views';
import {
  CALORIMETER_THERMOMETER,
  STEAM_THERMOMETER,
  balancePointer,
  riderSum,
} from '../../../sim/instruments';
import { driveFrame } from '../driver';
import { thermoTemp, READ_DISTANCE } from '../truth';
import { useRun } from '../run';
import { CutAnchors } from '../ui/CutButtons';
import { CUT_PARTS } from '../ui/cutParts';
import { CAMERA_PRESETS, FOV } from './cameras';
import { CameraRig, type Pose } from '../../../apparatus/CameraRig';
import { Placeable as SharedPlaceable } from '../../../apparatus/Placeable';
import {
  CAL_ON_BALANCE,
  CAL_THERMO_POS,
  CAL_TRIPOD_H,
  CHUTE_OUTLET_WORLD,
  CLAMP_Y,
  HEATER_TRIPOD_H,
  LAYOUT,
  STEAM_THERMO_POS,
  LAYOUT_RULES,
  TRAY,
  TRAY_POSE,
  type SetupItem,
} from './layout';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { useGame } from '../game';
import { placeItem } from '../stages/s1Setup';
import { usePlaceDrag } from '../../../apparatus/placement';

/** Advances the simulation in fixed steps: real time × speed, capped per frame. */
function SimDriver() {
  const acc = useRef({ v: 0 });
  const lastHud = useRef(0);
  useFrame((_, delta) => {
    driveFrame(delta, acc.current);
    const run = useRun.getState();
    const now = performance.now();
    if (now - lastHud.current > 100) {
      lastHud.current = now;
      useRun.setState({ hudTick: run.lab.state.t });
    }
  });
  return null;
}

/** Copies simulation + interaction state into the apparatus views (rendering reads, never writes physics). */
function ViewBinder({ views }: { views: LabViews }) {
  useFrame(({ clock }) => {
    const run = useRun.getState();
    const s = run.lab.state;
    const h = run.lab.hidden;
    views.steamThermo.temp = thermoTemp(run.lab, 'steam');
    views.calThermo.temp = thermoTemp(run.lab, 'calorimeter', run.calorimeterAt === 'stand');
    views.heater.steam = s.heaterWaterTemp >= h.steamTemp - 0.3 && s.burnerOn ? 1 : 0;
    views.heater.stopperOpen = run.stopperOpen;
    views.burner.lit = s.burnerOn;
    views.calorimeter.waterLevel = run.lab.waterLevel();
    views.calorimeter.lidOpen += ((run.lidOpen ? 1 : 0) - views.calorimeter.lidOpen) * 0.15;
    // step 3: the lid is set aside while water is poured in, and goes back on for weighing
    const aside = useGame.getState().stage === 'm2' && run.calorimeterAt === 'stand' ? 1 : 0;
    views.calorimeter.lidAside += (aside - views.calorimeter.lidAside) * 0.1;
    // step 5: cross-section of the heater and calorimeter once the sample can be released
    // (eye buttons next to the parts, only in the steps listed in CUT_PARTS)
    const parts = CUT_PARTS[useGame.getState().stage] ?? [];
    const cutH = run.showInside || (parts.includes('heater') && run.cut.heater) ? 1 : 0;
    const cutC = run.showInside || (parts.includes('calorimeter') && run.cut.calorimeter) ? 1 : 0;
    views.heater.cutaway += (cutH - views.heater.cutaway) * 0.06;
    views.calorimeter.cutaway += (cutC - views.calorimeter.cutaway) * 0.06;
    const stirring = s.t < run.stirUntil;
    views.calorimeter.stirOffset = stirring
      ? 0.014 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 9))
      : 0;
    views.calorimeter.piecesInside = run.pieces.where === 'calorimeter';
    views.pieces.where = run.pieces.where;
    views.pieces.progress = run.pieces.progress;
    views.balance.riders = run.riders;
    const onPan = run.calorimeterAt === 'balance';
    const trueG = onPan ? run.lab.massWithSample * 1000 : 0;
    views.balance.pointer = balancePointer(trueG, riderSum(run.riders));
    views.balance.load = onPan ? 'calorimeter' : 'none';
    views.stopwatch.elapsed = run.stopwatchStart === null ? 0 : s.t - run.stopwatchStart;
    views.stopwatch.running = run.stopwatchStart !== null;
    views.beaker.tilt += ((run.pouring ? 1 : run.beakerTilt) - views.beaker.tilt) * 0.12;
    views.beaker.pouring = run.pouring && views.beaker.tilt > 0.8;
    views.splash.count = run.splashCount;
  }, -1);
  return null;
}

/** The reading view: eye level with the thread top, `eyeOffset` above it. */
function zoomPose(views: LabViews, out: Pose): boolean {
  const run = useRun.getState();
  if (!run.zoom) return false;
  const spec = run.zoom === 'steam' ? STEAM_THERMOMETER : CALORIMETER_THERMOMETER;
  const base = run.zoom === 'steam' ? STEAM_THERMO_POS : CAL_THERMO_POS;
  const temp = run.zoom === 'steam' ? views.steamThermo.temp : views.calThermo.temp;
  out.target.set(base.x + READ_VIEW_SHIFT, base.y + threadTopY(spec, temp), base.z);
  out.position.set(
    out.target.x + 0.002,
    out.target.y + run.eyeOffset,
    out.target.z + READ_DISTANCE[run.zoom],
  );
  return true;
}

const CHUTE_START_WORLD = LAYOUT.heater.clone().add(HEATER.chuteStart);
const TUBE_BOTTOM_WORLD = CHUTE_START_WORLD.clone();
/** lid set aside on the bench beside the calorimeter tripod (calorimeter-local coordinates) */
const LID_REST: [number, number, number] = [0.078, -LAYOUT.calorimeterStand.y + 0.0015, 0.085];

/** set-up drag/tap for one item: picked up only in the set-up stage, until placed */
function useSetupDrag(
  item: SetupItem,
  at: THREE.Vector3,
  groupRef: React.RefObject<THREE.Group | null>,
) {
  const { handlers, held, canPick } = usePlaceDrag(groupRef, {
    at,
    canPick: () => useGame.getState().stage === 'setup' && !useRun.getState().placed[item],
    place: () => placeItem(item),
  });
  return { handlers, held, settable: canPick };
}

/** A set-up item of this experiment (shared src/apparatus/Placeable.tsx). */
function Placeable({
  item,
  at,
  children,
  onTap,
}: {
  item: SetupItem;
  at: THREE.Vector3;
  children: React.ReactNode;
  /** tap handler outside the set-up stage (e.g. light the burner) */
  onTap?: () => void;
}) {
  return (
    <SharedPlaceable
      name={'part:' + item}
      at={at}
      tray={TRAY[item]}
      trayPose={TRAY_POSE[item]}
      isPlaced={() => useRun.getState().placed[item]}
      canPick={() => useGame.getState().stage === 'setup' && !useRun.getState().placed[item]}
      place={() => placeItem(item)}
      onTap={onTap}
    >
      {children}
    </SharedPlaceable>
  );
}

function CalorimeterGroup({
  views,
  groupRef,
}: {
  views: LabViews;
  groupRef: React.RefObject<THREE.Group | null>;
}) {
  const first = useRef(true);
  const base = useMemo(() => new THREE.Vector3(), []);
  const { handlers, held, settable } = useSetupDrag(
    'calorimeter',
    LAYOUT.calorimeterStand,
    groupRef,
  );
  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const h = held();
    if (h) {
      // carried just above the bench, at the height it stands on its tripod
      base.set(h.x, LAYOUT.calorimeterStand.y + 0.03, h.z);
      g.position.copy(base);
      return;
    }
    const run = useRun.getState();
    const target = !run.placed.calorimeter
      ? TRAY.calorimeter
      : run.calorimeterAt === 'balance'
        ? CAL_ON_BALANCE
        : LAYOUT.calorimeterStand;
    const k = first.current ? 1 : 1 - Math.exp(-delta * 5);
    first.current = false;
    base.lerp(target, k);
    if (base.distanceToSquared(target) < 1e-8) base.copy(target);
    // Carried in an arc over the bench: the lift depends only on the distance still to go,
    // so it is exactly zero on arrival at any frame rate.
    const away = Math.hypot(base.x - target.x, base.z - target.z);
    g.position.copy(base);
    g.position.y += Math.min(0.04, away * 0.5);
    // on the balance it rides on the pan as the beams tip
    if (run.calorimeterAt === 'balance' && run.placed.calorimeter)
      g.position.y += views.balance.panOffset;
  });
  return (
    <group
      ref={groupRef}
      name="part:calorimeter"
      {...handlers}
      onPointerOver={() => {
        if (settable()) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      <Calorimeter view={views.calorimeter} lidRest={LID_REST} />
    </group>
  );
}

export function Scene({ lite }: { lite: boolean }) {
  const views = useMemo(() => createViews(), []);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.localClippingEnabled = true; // cross-section of the heater and calorimeter (step 5)
  }, [gl]);
  const calGroup = useRef<THREE.Group>(null);
  const vent = useMemo(() => LAYOUT.heater.clone().add(HEATER.vent), []);
  const calBottom = useMemo(() => new THREE.Vector3(), []);
  const pieceDest = () => {
    const g = calGroup.current;
    if (g) calBottom.copy(g.position).add(new THREE.Vector3(0, CAL.bottom, 0));
    return calBottom;
  };
  const splashOrigin = useMemo(
    () => LAYOUT.calorimeterStand.clone().add(new THREE.Vector3(0, 0.07, 0)),
    [],
  );
  const streamLength = LAYOUT.beakerPour.y - (LAYOUT.calorimeterStand.y + 0.03);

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

      <Placeable item="heaterTripod" at={LAYOUT.heaterTripod}>
        <Tripod height={HEATER_TRIPOD_H} />
      </Placeable>
      <Placeable
        item="burner"
        at={LAYOUT.burner}
        onTap={() => {
          if (useGame.getState().stage === 'heat') useRun.getState().lab.setBurner(true);
        }}
      >
        <Burner view={views.burner} lite={lite} />
      </Placeable>
      <Placeable item="heater" at={LAYOUT.heater}>
        <Heater view={views.heater} />
        <group position={[0, STEAM_THERMO_POS.y - LAYOUT.heater.y, 0]}>
          <Thermometer spec={STEAM_THERMOMETER} view={views.steamThermo} />
        </group>
      </Placeable>
      <Placeable item="screen" at={LAYOUT.screen}>
        <AsbestosScreen />
      </Placeable>
      <Placeable item="calTripod" at={LAYOUT.calTripod}>
        <Tripod height={CAL_TRIPOD_H} ringRadius={0.04} />
      </Placeable>
      <CalorimeterGroup views={views} groupRef={calGroup} />
      <group name="part:clampStand" position={LAYOUT.clampStand.toArray()}>
        <ClampStand armLength={LAYOUT.clampStand.x - CAL_THERMO_POS.x} clampY={CLAMP_Y} />
      </group>
      <group name="part:calThermo" position={CAL_THERMO_POS.toArray()}>
        <Thermometer spec={CALORIMETER_THERMOMETER} view={views.calThermo} />
      </group>

      <group name="part:balance" position={LAYOUT.balance.toArray()}>
        <Balance view={views.balance} />
      </group>
      <group name="part:stopwatch" position={LAYOUT.stopwatch.toArray()}>
        <Stopwatch view={views.stopwatch} />
      </group>
      <BeakerGroup views={views} streamLength={streamLength} />

      <Steam view={views.heater} origin={vent} count={lite ? 3 : 7} />
      {!lite && <Splash view={views.splash} origin={splashOrigin} />}
      <Pieces
        view={views.pieces}
        tube={TUBE_BOTTOM_WORLD}
        chuteStart={CHUTE_START_WORLD}
        from={CHUTE_OUTLET_WORLD}
        to={pieceDest}
        visibleInside={() => views.calorimeter.lidOpen > 0.5 || views.calorimeter.cutaway > 0.3}
        visibleInHeater={() => views.heater.cutaway > 0.3}
      />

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

function BeakerGroup({ views, streamLength }: { views: LabViews; streamLength: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const run = useRun.getState();
    g.position.lerp(
      run.pouring || run.beakerTilt > 0 ? LAYOUT.beakerPour : LAYOUT.beakerRest,
      1 - Math.exp(-delta * 5),
    );
  });
  return (
    <group ref={ref} name="part:beaker" position={LAYOUT.beakerRest.toArray()}>
      <Beaker view={views.beaker} streamLength={streamLength} />
    </group>
  );
}

export { CAL_TRIPOD_H };
