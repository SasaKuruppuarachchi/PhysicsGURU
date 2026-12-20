/**
 * The 3D bench of sheet 29: the steam generator on its tripod over the burner (pressure tube,
 * thermometer, delivery tube), the insulating screen, the steam trap and jet on a clamp stand
 * above the jacket with its wooden wedges, the small calorimeter with its thermometer, the ice
 * container, the four-beam balance and the tap-water beaker. Rendering reads the simulation and
 * the run store; it owns no physics.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import { Calorimeter } from '../../../apparatus/Calorimeter';
import { Thermometer, threadTopY, READ_VIEW_SHIFT } from '../../../apparatus/Thermometer';
import { Balance } from '../../../apparatus/Balance';
import { Beaker } from '../../../apparatus/Beaker';
import { AsbestosScreen } from '../../../apparatus/Tripod';
import { WoodenSupports } from '../../../apparatus/Ice';
import {
  BentTube,
  createGeneratorView,
  GEN,
  SteamGenerator,
} from '../../../apparatus/SteamGenerator';
import {
  createTrapView,
  IceBox,
  Jacket,
  SteamTrap,
  TRAP,
  TrapStand,
} from '../../../apparatus/SteamTrap';
import { createViews, type LabViews } from '../../../apparatus/views';
import { balancePointer, riderSum } from '../../../sim/instruments';
import { GEN_PARAMS } from '../../../sim/steamGenerator';
import { CameraRig, type Pose } from '../../../apparatus/CameraRig';
import { Placeable } from '../../../apparatus/Placeable';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { lambert } from '../../../apparatus/palette';
import { DEBUG } from '../../../app/debug';
import { driveFrame } from '../driver';
import { GEN_SPEC, READ_DISTANCE, SPEC, thermoTemp } from '../truth';
import { useRun, type CalAt } from '../run';
import { useGame } from '../game';
import { placeItem } from '../stages/s1Setup';
import { CAMERA_PRESETS, FOV } from './cameras';
import {
  CAL_IN_ICE,
  CAL_IN_JACKET,
  CAL_ON_BALANCE,
  CAL_ON_BENCH,
  CAL_SCALE,
  JET_XZ,
  LAYOUT,
  LAYOUT_RULES,
  SMALL_CAL_HEIGHT,
  SUPPORTS_AT,
  THERMO_LOCAL,
  THERMO_REST,
  TRAP_ARM,
  TRAY,
  TUBE_END,
  TUBE_POINTS,
  surfaceInJacket,
  type SetupItem,
} from './layout';

/** dew mass that shows as a full misty film, kg */
const DEW_FULL = 0.0001;

const CAL_AT: Record<CalAt, THREE.Vector3> = {
  bench: CAL_ON_BENCH,
  balance: CAL_ON_BALANCE,
  ice: CAL_IN_ICE,
  jacket: CAL_IN_JACKET,
};

/** where the calorimeter is drawn now (the thermometer zoom follows it) */
const calNow = new THREE.Vector3().copy(CAL_ON_BENCH);

/** the tap-water beaker's lip over the calorimeter on the bench */
const BEAKER_POUR = CAL_ON_BENCH.clone().add(
  new THREE.Vector3(0.02, SMALL_CAL_HEIGHT + 0.07, -0.012),
);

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

/** The jet tip's height now, world y. */
function tipY(): number {
  const lab = useRun.getState().lab;
  return surfaceInJacket(lab.waterLevel()) + lab.state.jet;
}

type Views = LabViews & {
  gen: ReturnType<typeof createGeneratorView>;
  genThermo: { temp: number; highlight: boolean };
  trap: ReturnType<typeof createTrapView>;
};

/** Copies simulation and interaction state into the apparatus views. */
function ViewBinder({ views }: { views: Views }) {
  useFrame(({ clock }) => {
    const run = useRun.getState();
    const lab = run.lab;
    const s = lab.state;
    const g = s.gen;
    views.calThermo.temp = thermoTemp(lab);
    views.genThermo.temp = g.temp;
    const cal = views.calorimeter;
    cal.waterLevel = lab.waterLevel() / CAL_SCALE;
    cal.dew = Math.min(1, s.dewMass / DEW_FULL);
    const stirring =
      (run.speed > 1 && s.waterMass > 0 && (run.calAt === 'ice' || run.calAt === 'jacket')) ||
      s.t < run.stirUntil;
    cal.stirOffset = stirring ? 0.012 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 9)) : 0;

    views.gen.burner.lit = g.flame !== 'off';
    views.gen.head = g.head;
    views.gen.tubeDeep = run.tubeDeep || !useGame.getState().setupTried.includes('shallow');
    views.gen.boilingOver = lab.boilingOver;

    views.trap.drop = s.drop;
    const into = lab.steaming && s.jet < 0.012;
    views.trap.steam =
      g.rate > 0 ? Math.min(1, g.rate / GEN_PARAMS.rateGs.gentle) * (into ? 0.25 : 1) : 0;
    views.trap.spitting = g.rate > 0 && !lab.steady;

    views.balance.riders = run.riders;
    const onPan = run.calAt === 'balance';
    views.balance.pointer = balancePointer(onPan ? lab.massTotal * 1000 : 0, riderSum(run.riders));
    views.balance.load = onPan ? 'calorimeter' : 'none';
    views.beaker.tilt += ((run.pouring ? 1 : 0) - views.beaker.tilt) * 0.12;
    views.beaker.pouring = run.pouring && views.beaker.tilt > 0.8;
  }, -1);
  return null;
}

/** The reading view: eye level with the thread top of the calorimeter's thermometer. */
function zoomPose(views: Views, out: Pose): boolean {
  const run = useRun.getState();
  if (!run.zoom || run.calAt === 'balance') return false;
  out.target.set(
    calNow.x + THERMO_LOCAL.x + READ_VIEW_SHIFT,
    calNow.y + THERMO_LOCAL.y + threadTopY(SPEC, views.calThermo.temp),
    calNow.z + THERMO_LOCAL.z,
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

/** The small calorimeter with its thermometer, carried between bench, balance, ice and jacket. */
function CalorimeterGroup({ views }: { views: Views }) {
  const ref = useRef<THREE.Group>(null);
  const thermo = useRef<THREE.Group>(null);
  const first = useRef(true);
  const base = useMemo(() => CAL_ON_BENCH.clone(), []);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const run = useRun.getState();
    const target = CAL_AT[run.calAt];
    const k = first.current ? 1 : 1 - Math.exp(-delta * 5);
    first.current = false;
    base.lerp(target, k);
    if (base.distanceToSquared(target) < 1e-8) base.copy(target);
    // carried in an arc over the rims: the lift depends only on the distance still to go
    const away = Math.hypot(base.x - target.x, base.z - target.z);
    g.position.copy(base);
    g.position.y += Math.min(0.12, away * 1.2);
    if (run.calAt === 'balance') g.position.y += views.balance.panOffset;
    calNow.copy(g.position);
    if (thermo.current) thermo.current.visible = run.calAt !== 'balance';
  });
  return (
    <group ref={ref} name="part:calorimeter">
      <group scale={CAL_SCALE}>
        <Calorimeter view={views.calorimeter} lid={false} />
      </group>
      <group ref={thermo} name="part:calThermo" position={THERMO_LOCAL.toArray()}>
        <Thermometer spec={SPEC} view={views.calThermo} />
      </group>
    </group>
  );
}

/** While the calorimeter is weighed its thermometer lies on the bench. */
function ThermometerRest({ views }: { views: Views }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (ref.current) ref.current.visible = useRun.getState().calAt === 'balance';
  });
  return (
    <group ref={ref} position={THERMO_REST.toArray()} rotation={[0, 0.3, Math.PI / 2]}>
      <Thermometer spec={SPEC} view={views.calThermo} />
    </group>
  );
}

/** The trap and jet ride up and down on the clamp; the rubber link follows. */
function TrapGroup({ views }: { views: Views }) {
  const ref = useRef<THREE.Group>(null);
  const link = useRef<THREE.Mesh>(null);
  const a = useMemo(() => new THREE.Vector3(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  useFrame(() => {
    const y = tipY();
    if (ref.current) ref.current.position.y = y;
    const l = link.current;
    if (!l) return;
    a.set(JET_XZ.x + TRAP.dx, y + TRAP.inletTop, JET_XZ.y + TRAP.dz);
    const d = TUBE_END.clone().sub(a);
    l.position.copy(a).addScaledVector(d, 0.5);
    l.quaternion.setFromUnitVectors(up, d.clone().normalize());
    l.scale.set(1, d.length(), 1);
  });
  const rubber = useMemo(() => lambert('#a2452f'), []);
  return (
    <>
      <group ref={ref} name="part:trap" position={[JET_XZ.x, 0.1, JET_XZ.y]}>
        <SteamTrap view={views.trap} />
      </group>
      <mesh ref={link} material={rubber} userData={{ noCollide: true }}>
        <cylinderGeometry args={[0.0045, 0.0045, 1, 8]} />
      </mesh>
    </>
  );
}

function BeakerGroup({ views }: { views: LabViews }) {
  const ref = useRef<THREE.Group>(null);
  const streamLength = BEAKER_POUR.y - (CAL_ON_BENCH.y + 0.03);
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

export function Scene({ lite }: { lite: boolean }) {
  const views = useMemo<Views>(
    () => ({
      ...createViews(),
      gen: createGeneratorView(),
      genThermo: { temp: 29, highlight: false },
      trap: createTrapView(),
    }),
    [],
  );
  const armY = () => tipY() + TRAP.bodyY;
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

      <group name="part:generator" position={LAYOUT.generator.toArray()}>
        <SteamGenerator view={views.gen} lite={lite} />
        <group position={[GEN.thermoX, GEN.waterY - 0.03, GEN.thermoZ]}>
          <Thermometer spec={GEN_SPEC} view={views.genThermo} />
        </group>
      </group>
      <group name="part:genTube">
        <BentTube points={TUBE_POINTS} />
      </group>
      <Item item="screen" at={LAYOUT.screen}>
        <AsbestosScreen />
      </Item>
      <Item item="jacket" at={LAYOUT.jacket}>
        <Jacket />
      </Item>
      <Item item="supports" at={SUPPORTS_AT}>
        <WoodenSupports />
      </Item>
      <group name="part:trapStand" position={LAYOUT.trapStand.toArray()}>
        <TrapStand arm={TRAP_ARM} armY={armY} />
      </group>
      <TrapGroup views={views} />
      <CalorimeterGroup views={views} />
      <ThermometerRest views={views} />
      <group name="part:iceBox" position={LAYOUT.iceBox.toArray()}>
        <IceBox />
      </group>
      <group name="part:balance" position={LAYOUT.balance.toArray()}>
        <Balance view={views.balance} />
      </group>
      <BeakerGroup views={views} />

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
