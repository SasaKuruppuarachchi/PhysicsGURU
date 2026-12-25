/**
 * The 3D bench of sheet 30: the polished calorimeter (with water, gauze stirrer and the
 * thermometer on its clamp) and a dry polished one beside it for comparison, both on wooden
 * supports; the bowl of ice, the glass sheet that keeps breath off the wall, the water beaker
 * and a desk fan. Rendering reads the simulation and the run store; it owns no physics.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room, ClampStand } from '../../../apparatus/Room';
import { Calorimeter, CAL } from '../../../apparatus/Calorimeter';
import { Thermometer, threadTopY, READ_VIEW_SHIFT } from '../../../apparatus/Thermometer';
import { Beaker } from '../../../apparatus/Beaker';
import { IceBowl, IceHeld, IceInWater, WoodenSupports } from '../../../apparatus/Ice';
import { DeskFan, GlassSheet } from '../../../apparatus/Fan';
import { createViews, type CalorimeterView, type LabViews } from '../../../apparatus/views';
import { CameraRig, type Pose } from '../../../apparatus/CameraRig';
import { Placeable } from '../../../apparatus/Placeable';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { DEW_PARAMS } from '../../../sim/dewParams';
import { driveFrame } from '../driver';
import { READ_DISTANCE, SPEC, thermoTemp } from '../truth';
import { useRun } from '../run';
import { useGame } from '../game';
import { CONFIG } from '../content';
import { placeItem } from '../stages/s1Setup';
import { CAMERA_PRESETS, FOV } from './cameras';
import {
  BEAKER_POUR,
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
/** film (with breath) that shows as the fullest mist, in multiples of the just-visible film */
const FILM_FULL = 3;
/** without the dry reference beside it, a thin film is harder to tell from the shine */
const NO_REFERENCE_SHOW = 0.6;
/** the gauze holds the pieces under for this long after a stroke, s (simulated) */
const SUBMERGED_FOR = 3;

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
    views.calThermo.temp = thermoTemp(lab, run.thermoIn);
    const cal = views.calorimeter;
    cal.waterLevel = lab.waterLevel();
    const show = lab.visibleFilm / (FILM_FULL * DEW_PARAMS.filmVisible);
    cal.dew = Math.min(1, show) * (run.placed.reference ? 1 : NO_REFERENCE_SHOW);
    const stirring = (run.speed > 1 && run.thermoIn) || s.t < run.stirUntil;
    cal.stirOffset = stirring ? 0.012 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 9)) : 0;

    const ice = views.ice;
    ice.held = run.piece !== null ? 'above' : 'none';
    ice.progress = run.piece !== null ? Math.min(1, run.piece / CONFIG.moveTime) : 0;
    ice.height = 0;
    ice.heldSize = edge(lab.nextPieceMass);
    ice.inWater = s.pieces.map((p) => edge(p.mass));
    ice.submerged = s.t - s.lastStirT < SUBMERGED_FOR;

    views.beaker.tilt += ((run.pouring ? 1 : 0) - views.beaker.tilt) * 0.12;
    views.beaker.pouring = run.pouring && views.beaker.tilt > 0.8;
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
      hideInTray={() => useGame.getState().stage !== 'setup' || !!useRun.getState().script}
    >
      {children}
    </Placeable>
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
    g.position.lerp(
      useRun.getState().pouring ? BEAKER_POUR : LAYOUT.beakerRest,
      1 - Math.exp(-delta * 5),
    );
  });
  return (
    <group ref={ref} name="part:beaker" position={LAYOUT.beakerRest.toArray()}>
      <Beaker view={views.beaker} streamLength={streamLength} />
    </group>
  );
}

const fanOn = () => useRun.getState().lab.state.fanOn;
const always = () => true;

export function Scene({ lite }: { lite: boolean }) {
  const views = useMemo(() => createViews(), []);
  /** the dry reference: no water, no film */
  const refView = useMemo<CalorimeterView>(() => ({ ...createViews().calorimeter }), []);
  const waterY = () => LAYOUT.calorimeter.y + CAL.bottom + views.calorimeter.waterLevel;
  const surface = () => CAL.bottom + views.calorimeter.waterLevel;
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
      {/* a light from the front for the shine of the polished walls */}
      <pointLight position={[0.15, 0.35, 0.45]} intensity={0.6} distance={2} />
      <Room />

      <Item item="supports" at={LAYOUT.supports}>
        <WoodenSupports />
        <group position={LAYOUT.supportsB.toArray()}>
          <WoodenSupports />
        </group>
      </Item>
      <Item item="calorimeter" at={LAYOUT.calorimeter}>
        <Calorimeter view={views.calorimeter} polished lid={false} gauzeStirrer />
        <IceInWater view={views.ice} surfaceY={surface} visible={always} />
      </Item>
      <Item item="reference" at={LAYOUT.reference}>
        <Calorimeter view={refView} polished lid={false} stirrer={false} />
      </Item>
      <Item item="iceBowl" at={LAYOUT.iceBowl}>
        <IceBowl />
      </Item>
      <Item item="screen" at={LAYOUT.screen}>
        <GlassSheet />
      </Item>
      <group name="part:fan" position={LAYOUT.fan.toArray()}>
        <DeskFan isOn={fanOn} />
      </group>
      <group name="part:clampStand" position={LAYOUT.clampStand.toArray()}>
        <ClampStand armLength={LAYOUT.clampStand.x - THERMO_IN.x} clampY={CLAMP_Y} />
      </group>
      <ThermometerGroup views={views} />
      <BeakerGroup views={views} />
      <IceHeld
        view={views.ice}
        bowl={ICE_PATH.bowl}
        paper={ICE_PATH.above}
        above={ICE_PATH.above}
        waterY={waterY}
      />

      <SimDriver />
      <ViewBinder views={views} />
      <CameraRig
        presets={CAMERA_PRESETS}
        fov={FOV}
        preset={() => {
          const run = useRun.getState();
          return run.look === 'walls' ? 'walls' : run.look === 'close' ? 'close' : run.camera;
        }}
        zoom={(out) => zoomPose(views, out)}
      />
      <PerfProbe />
      {DEBUG && <LayoutProbe rules={LAYOUT_RULES} />}
    </>
  );
}
