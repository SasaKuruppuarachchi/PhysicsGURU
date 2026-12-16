import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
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
import { driveFrame } from '../driver';
import { thermoTemp, READ_DISTANCE } from '../truth';
import { useRun } from '../run';
import { CutAnchors } from '../ui/CutButtons';
import { CUT_PARTS } from '../ui/cutParts';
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
import {
  applyUserView,
  attachViewControls,
  pointerClaim,
  resetUserView,
  userView,
} from '../../../apparatus/viewControls';
import { useGame } from '../game';
import { placeItem } from '../stages/s1Setup';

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
    const cutH = parts.includes('heater') && run.cut.heater ? 1 : 0;
    const cutC = parts.includes('calorimeter') && run.cut.calorimeter ? 1 : 0;
    views.heater.cutaway += (cutH - views.heater.cutaway) * 0.06;
    views.calorimeter.cutaway += (cutC - views.calorimeter.cutaway) * 0.06;
    const stirring = s.t < run.stirUntil;
    views.calorimeter.stirOffset = stirring
      ? 0.014 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 9))
      : 0;
    views.calorimeter.ghostLevel = run.calorimeterAt === 'stand' ? run.ghostLevel : null;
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
  const { camera, size, gl, get } = useThree();
  const pose = useMemo(() => ({ position: new THREE.Vector3(), target: new THREE.Vector3() }), []);
  const look = useRef(new THREE.Vector3(0, 0.15, 0));
  const first = useRef(true);
  const lastPreset = useRef<string | null>(null);

  // Look-around gestures (drag / pinch / wheel) on top of the stage's preset view.
  useEffect(
    () =>
      attachViewControls(gl.domElement, () => ({
        camera: camera as THREE.PerspectiveCamera,
        size: get().size,
        inset: insetFor(get().size.width, get().size.height),
        target: look.current,
        enabled: () => useRun.getState().zoom === null,
        onChange: (changed) => useRun.setState({ viewChanged: changed }),
      })),
    [gl, camera, get],
  );

  useFrame((_, delta) => {
    const run = useRun.getState();
    // A new stage view starts from its curated preset.
    if (run.camera !== lastPreset.current) {
      if (lastPreset.current !== null && run.viewChanged) {
        resetUserView();
        useRun.setState({ viewChanged: false });
      }
      lastPreset.current = run.camera;
    }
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
      const dist = READ_DISTANCE[run.zoom];
      pose.position.set(pose.target.x + 0.002, pose.target.y + run.eyeOffset, pose.target.z + dist);
    } else {
      presetPose(CAMERA_PRESETS[run.camera], aspect, pose, inset);
      applyUserView(pose);
    }
    const rate = run.zoom ? 7 : userView.active ? 22 : 3.5;
    const k = first.current ? 1 : 1 - Math.exp(-delta * rate);
    first.current = false;
    camera.position.lerp(pose.position, k);
    look.current.lerp(pose.target, k);
    camera.lookAt(look.current);
  });
  return null;
}

/** An apparatus group that sits at its snap zone when placed, or in the tray when not. */
const benchPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const SNAP_DISTANCE = 0.12;
const CHUTE_START_WORLD = LAYOUT.heater.clone().add(HEATER.chuteStart);
const TUBE_BOTTOM_WORLD = CHUTE_START_WORLD.clone();
/** lid set aside on the bench beside the calorimeter tripod (calorimeter-local coordinates) */
const LID_REST: [number, number, number] = [0.078, -LAYOUT.calorimeterStand.y + 0.0015, 0.085];

type Drag = { id: number; moved: number; pos: THREE.Vector3 };

/**
 * Drag-to-place (mouse or touch) and tap-to-place for a set-up item. While the pointer
 * holds an item the camera does not orbit; dropped near its zone, or tapped, it is placed.
 */
function useSetupDrag(
  item: SetupItem,
  at: THREE.Vector3,
  groupRef: React.RefObject<THREE.Group | null>,
) {
  const drag = useRef<Drag | null>(null);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const settable = () => useGame.getState().stage === 'setup' && !useRun.getState().placed[item];
  const handlers = {
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      if (!settable()) return;
      e.stopPropagation();
      pointerClaim.active = true; // the camera must not orbit while an item is dragged
      (e.target as unknown as Element).setPointerCapture?.(e.pointerId);
      drag.current = { id: e.pointerId, moved: 0, pos: (groupRef.current?.position ?? at).clone() };
    },
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      if (e.ray.intersectPlane(benchPlane, hit)) {
        d.moved += hit.distanceTo(d.pos);
        d.pos.copy(hit);
      }
    },
    onPointerUp: (e: ThreeEvent<PointerEvent>) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      drag.current = null;
      e.stopPropagation();
      const tapped = d.moved < 0.02;
      const near = Math.hypot(d.pos.x - at.x, d.pos.z - at.z) < SNAP_DISTANCE;
      if (tapped || near) placeItem(item);
    },
  };
  /** where the pointer holds the item, once it has really moved */
  const held = () => (drag.current && drag.current.moved > 0.01 ? drag.current.pos : null);
  return { handlers, held, settable };
}

/**
 * An apparatus group that sits at its snap zone when placed, or in the tray when not.
 * During set-up it can be tapped (tap-to-place) or dragged onto its zone.
 */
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
  const ref = useRef<THREE.Group>(null);
  const first = useRef(true);
  const { handlers, held, settable } = useSetupDrag(item, at, ref);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const h = held();
    if (h) {
      g.position.set(h.x, 0.03, h.z);
      return;
    }
    const placed = useRun.getState().placed[item];
    const target = placed ? at : TRAY[item];
    const k = first.current ? 1 : 1 - Math.exp(-delta * 6);
    first.current = false;
    g.position.lerp(target, k);
  });
  return (
    <group
      ref={ref}
      {...handlers}
      onClick={(e) => {
        if (e.delta > 6) return; // the end of a look-around drag, not a tap
        if (onTap && !settable()) {
          e.stopPropagation();
          onTap();
        }
      }}
      onPointerOver={() => {
        if (settable() || onTap) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      {children}
    </group>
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
