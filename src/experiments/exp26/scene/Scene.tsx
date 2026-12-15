import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Room, ClampStand } from '../../../apparatus/Room';
import { Tripod, AsbestosScreen } from '../../../apparatus/Tripod';
import { Burner } from '../../../apparatus/Burner';
import { Heater, HEATER } from '../../../apparatus/Heater';
import { Calorimeter, CAL } from '../../../apparatus/Calorimeter';
import { Thermometer, threadTopY } from '../../../apparatus/Thermometer';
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
import { DT } from '../../../sim/params';
import { useRun } from '../run';
import { CAMERA_PRESETS, insetFor, presetPose } from './cameras';
import {
  CAL_ON_BALANCE,
  CAL_THERMO_POS,
  CAL_TRIPOD_H,
  CHUTE_OUTLET_WORLD,
  CLAMP_Y,
  HEATER_TRIPOD_H,
  LAYOUT,
  STEAM_THERMO_POS,
  TRAY,
  type SetupItem,
} from './layout';
import { PerfProbe } from './PerfProbe';

/** Advances the simulation in fixed steps: real time × speed, capped per frame. */
function SimDriver() {
  const acc = useRef(0);
  const lastHud = useRef(0);
  useFrame((_, delta) => {
    const run = useRun.getState();
    if (run.running) {
      acc.current += Math.min(delta, 0.1) * run.speed;
      const n = Math.min(Math.floor(acc.current / DT), 2000);
      for (let i = 0; i < n; i++) run.lab.step();
      acc.current -= n * DT;
    }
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
    views.steamThermo.temp = s.sampleLocation === 'heater' ? s.sampleThermoTemp : s.heaterWaterTemp;
    views.calThermo.temp =
      run.calorimeterAt === 'stand' && s.waterMass > 0 ? s.waterTemp : h.roomTemp;
    views.heater.steam = s.heaterWaterTemp >= h.steamTemp - 0.3 && s.burnerOn ? 1 : 0;
    views.heater.stopperOpen = run.stopperOpen;
    views.burner.lit = s.burnerOn;
    views.calorimeter.waterLevel = run.lab.waterLevel();
    views.calorimeter.lidOpen += ((run.lidOpen ? 1 : 0) - views.calorimeter.lidOpen) * 0.15;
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

/** Smoothly moves the camera to the current preset or the thermometer reading view. */
function CameraRig({ views }: { views: LabViews }) {
  const { camera, size } = useThree();
  const pose = useMemo(() => ({ position: new THREE.Vector3(), target: new THREE.Vector3() }), []);
  const look = useRef(new THREE.Vector3(0, 0.15, 0));
  const first = useRef(true);
  useFrame((_, delta) => {
    const run = useRun.getState();
    const aspect = size.width / Math.max(1, size.height);
    // Keep the subject in the part of the screen the stage panel does not cover.
    const inset = insetFor(size.width, size.height);
    const cam = camera as THREE.PerspectiveCamera;
    const offX = (inset.right * size.width) / 2;
    const offY = (inset.bottom * size.height) / 2;
    if (
      !cam.view ||
      cam.view.offsetX !== offX ||
      cam.view.offsetY !== offY ||
      cam.view.fullWidth !== size.width ||
      cam.view.fullHeight !== size.height
    ) {
      cam.setViewOffset(size.width, size.height, offX, offY, size.width, size.height);
    }
    if (run.zoom) {
      const spec = run.zoom === 'steam' ? STEAM_THERMOMETER : CALORIMETER_THERMOMETER;
      const base = run.zoom === 'steam' ? STEAM_THERMO_POS : CAL_THERMO_POS;
      const temp = run.zoom === 'steam' ? views.steamThermo.temp : views.calThermo.temp;
      pose.target.set(base.x, base.y + threadTopY(spec, temp), base.z);
      const dist = run.zoom === 'steam' ? 0.05 : 0.045;
      pose.position.set(pose.target.x + 0.002, pose.target.y + run.eyeOffset, pose.target.z + dist);
    } else {
      presetPose(CAMERA_PRESETS[run.camera], aspect, pose, inset);
    }
    const k = first.current ? 1 : 1 - Math.exp(-delta * (run.zoom ? 7 : 3.5));
    first.current = false;
    camera.position.lerp(pose.position, k);
    look.current.lerp(pose.target, k);
    camera.lookAt(look.current);
  });
  return null;
}

/** An apparatus group that sits at its snap zone when placed, or in the tray when not. */
function Placeable({
  item,
  at,
  children,
}: {
  item: SetupItem;
  at: THREE.Vector3;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const first = useRef(true);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const placed = useRun.getState().placed[item];
    const target = placed ? at : TRAY[item];
    const k = first.current ? 1 : 1 - Math.exp(-delta * 6);
    first.current = false;
    g.position.lerp(target, k);
  });
  return <group ref={ref}>{children}</group>;
}

function CalorimeterGroup({
  views,
  groupRef,
}: {
  views: LabViews;
  groupRef: React.RefObject<THREE.Group | null>;
}) {
  const first = useRef(true);
  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const run = useRun.getState();
    const target = !run.placed.calorimeter
      ? TRAY.calorimeter
      : run.calorimeterAt === 'balance'
        ? CAL_ON_BALANCE
        : LAYOUT.calorimeterStand;
    const k = first.current ? 1 : 1 - Math.exp(-delta * 5);
    first.current = false;
    const lift = g.position.distanceTo(target) > 0.02 ? 0.002 : 0;
    g.position.lerp(target, k);
    g.position.y += lift;
  });
  return (
    <group ref={groupRef}>
      <Calorimeter view={views.calorimeter} />
    </group>
  );
}

export function Scene({ lite }: { lite: boolean }) {
  const views = useMemo(() => createViews(), []);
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
      <Placeable item="burner" at={LAYOUT.burner}>
        <Burner view={views.burner} lite={lite} />
      </Placeable>
      <Placeable item="heater" at={LAYOUT.heater}>
        <Heater view={views.heater} />
      </Placeable>
      <Placeable item="screen" at={LAYOUT.screen}>
        <AsbestosScreen />
      </Placeable>
      <Placeable item="calTripod" at={LAYOUT.calTripod}>
        <Tripod height={CAL_TRIPOD_H} ringRadius={0.04} />
      </Placeable>
      <CalorimeterGroup views={views} groupRef={calGroup} />

      <group position={STEAM_THERMO_POS.toArray()}>
        <Thermometer spec={STEAM_THERMOMETER} view={views.steamThermo} />
      </group>
      <group position={LAYOUT.clampStand.toArray()}>
        <ClampStand armLength={LAYOUT.clampStand.x - CAL_THERMO_POS.x} clampY={CLAMP_Y} />
      </group>
      <group position={CAL_THERMO_POS.toArray()}>
        <Thermometer spec={CALORIMETER_THERMOMETER} view={views.calThermo} />
      </group>

      <group position={LAYOUT.balance.toArray()}>
        <Balance view={views.balance} />
      </group>
      <group position={LAYOUT.stopwatch.toArray()}>
        <Stopwatch view={views.stopwatch} />
      </group>
      <BeakerGroup views={views} streamLength={streamLength} />

      <Steam view={views.heater} origin={vent} count={lite ? 3 : 7} />
      {!lite && <Splash view={views.splash} origin={splashOrigin} />}
      <Pieces
        view={views.pieces}
        from={CHUTE_OUTLET_WORLD}
        to={pieceDest}
        visibleInside={() => views.calorimeter.lidOpen > 0.5}
      />

      <SimDriver />
      <ViewBinder views={views} />
      <CameraRig views={views} />
      <PerfProbe />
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
    <group ref={ref} position={LAYOUT.beakerRest.toArray()}>
      <Beaker view={views.beaker} streamLength={streamLength} />
    </group>
  );
}

export { CAL_TRIPOD_H };
