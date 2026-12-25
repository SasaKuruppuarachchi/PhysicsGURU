/**
 * The 3D bench of sheet 31: the steam generator on its tripod over the burner, the glass tube to
 * Searle's apparatus (the lagged rod in its box, the steam chamber, the coil), the four
 * thermometers, the constant-level tank on its stand with the feed and outlet hoses, the beaker,
 * the four-beam balance and the vernier callipers. Rendering reads the simulation and the run
 * store; it owns no physics.
 */
import { useLayoutEffect, useMemo, useRef } from 'react';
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
  type TankView,
} from '../../../apparatus/Searle';
import { createViews, type LabViews } from '../../../apparatus/views';
import { balancePointer, riderSum, STEAM_THERMOMETER } from '../../../sim/instruments';
import { GEN_PARAMS } from '../../../sim/steamGenerator';
import { THERMO_IDS, type ThermoId } from '../../../sim/searleLab';
import { CameraRig } from '../../../apparatus/CameraRig';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { lambert } from '../../../apparatus/palette';
import { DEBUG } from '../../../app/debug';
import { driveFrame } from '../driver';
import { useRun } from '../run';
import { CAMERA_PRESETS, FOV } from './cameras';
import {
  BEAKER_FULL,
  BEAKER_ON_BALANCE,
  BEAKER_SCALE,
  HOSE_DRAIN,
  HOSE_OVER_BEAKER,
  INLET,
  LAYOUT,
  LAYOUT_RULES,
  TUBE_POINTS,
  tankFloorY,
  thermoAt,
} from './layout';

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

type Views = LabViews & {
  gen: ReturnType<typeof createGeneratorView>;
  genThermo: { temp: number; highlight: boolean };
  searle: ReturnType<typeof createSearleView>;
  tank: TankView;
  thermos: Record<ThermoId, { temp: number; highlight: boolean }>;
};

const hoseEnd = new THREE.Vector3().copy(HOSE_DRAIN);

/** Copies simulation and interaction state into the apparatus views. */
function ViewBinder({ views }: { views: Views }) {
  useFrame((_, delta) => {
    const run = useRun.getState();
    const lab = run.lab;
    const s = lab.state;
    const g = s.gen;
    views.genThermo.temp = g.temp;
    for (const id of THERMO_IDS) views.thermos[id].temp = s.thermo[id];
    views.gen.burner.lit = g.flame !== 'off';
    views.gen.head = g.head;
    views.gen.boilingOver = g.log.boilOverS > 0 && g.head >= GEN_PARAMS.tubeAbove;

    views.searle.vent = Math.min(1, s.vent / 0.01);
    hoseEnd.lerp(s.collecting ? HOSE_OVER_BEAKER : HOSE_DRAIN, 1 - Math.exp(-delta * 6));
    views.searle.hoseEnd.copy(hoseEnd).sub(LAYOUT.searle);
    views.searle.flowing = s.flow > 0;
    views.searle.streamLength = s.collecting ? 0.03 : HOSE_DRAIN.y - 0.005;

    views.tank.supply = run.placed.tank && s.supply;
    views.tank.drop = s.headSet - s.head;

    views.beaker.fill = Math.min(1, s.collected / BEAKER_FULL);
    views.balance.riders = run.riders;
    const onPan = run.beakerAt === 'balance';
    views.balance.pointer = balancePointer(
      onPan ? lab.beakerTotal * 1000 : 0,
      riderSum(run.riders),
    );
    views.balance.load = onPan ? 'calorimeter' : 'none';
  }, -1);
  return null;
}

/** The tank rides on its clamp at the head over the inlet; the feed hose follows. */
function TankGroup({ views }: { views: Views }) {
  const ref = useRef<THREE.Group>(null);
  const hose = useRef<THREE.Mesh>(null);
  const a = useMemo(() => new THREE.Vector3(), []);
  const upv = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const y = () => tankFloorY(useRun.getState().lab.state.headSet);
  useFrame(() => {
    const run = useRun.getState();
    if (ref.current) {
      ref.current.position.y = y();
      ref.current.visible = run.placed.tank;
    }
    const l = hose.current;
    if (!l) return;
    // from the tank's feed pipe down to the coil's inlet
    a.set(LAYOUT.tank.x - TANK.w * 0.2, y() - 0.03, LAYOUT.tank.z);
    const d = INLET.clone().sub(a);
    l.position.copy(a).addScaledVector(d, 0.5);
    l.quaternion.setFromUnitVectors(upv, d.clone().normalize());
    l.scale.set(1, d.length(), 1);
    l.visible = run.placed.tank;
  });
  const rubber = useMemo(() => lambert('#a2452f'), []);
  return (
    <>
      <group name="part:tankStand" position={[LAYOUT.tank.x, 0, LAYOUT.tank.z - 0.06]}>
        <TankStand clampY={() => y() + TANK.h * 0.6} />
      </group>
      <group ref={ref} name="part:tank" position={[LAYOUT.tank.x, 0.1, LAYOUT.tank.z]}>
        <ConstantLevelTank view={views.tank} />
      </group>
      <group name="part:hoses">
        <mesh ref={hose} material={rubber}>
          <cylinderGeometry args={[0.0045, 0.0045, 1, 8]} />
        </mesh>
        <OutletHose />
      </group>
    </>
  );
}

/** From the outlet tee's side pipe to the hose's end (over the drain or the beaker). */
function OutletHose() {
  const ref = useRef<THREE.Mesh>(null);
  const from = useMemo(
    () => LAYOUT.searle.clone().add(new THREE.Vector3(SEARLE.t3x, SEARLE.teeTop - 0.012, 0.075)),
    [],
  );
  const upv = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  useFrame(() => {
    const l = ref.current;
    if (!l) return;
    const d = hoseEnd.clone().sub(from);
    l.position.copy(from).addScaledVector(d, 0.5);
    l.quaternion.setFromUnitVectors(upv, d.clone().normalize());
    l.scale.set(1, d.length(), 1);
  });
  return (
    <mesh ref={ref} material={lambert('#a2452f')}>
      <cylinderGeometry args={[0.0045, 0.0045, 1, 8]} />
    </mesh>
  );
}

/** the drawn rod is as thick as the usual one of the "What if…?" tests */
const DRAWN_D = 0.0375;

/** "What if…?": the rod drawn thinner, or as steel; in the practical it is as the rig draws it. */
function RodLook({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const playing = useRun((s) => s.playing);
  const steel = useRun((s) => s.steelRod);
  const d = useRun((s) => s.lab.hidden.diameter);
  useLayoutEffect(() => {
    const rod = ref.current?.getObjectByName('searle_rod') as THREE.Mesh | undefined;
    const coil = ref.current?.getObjectByName('searle_coil');
    if (!playing || !rod || !coil) return;
    const k = d / DRAWN_D;
    const usual = rod.material;
    if (steel) rod.material = lambert('#a9b6bf');
    for (const o of [rod, coil]) {
      o.scale.set(1, k, k);
      o.position.y = SEARLE.rodY * (1 - k);
    }
    return () => {
      rod.material = usual;
      for (const o of [rod, coil]) {
        o.scale.setScalar(1);
        o.position.y = 0;
      }
    };
  }, [playing, steel, d]);
  return <group ref={ref}>{children}</group>;
}

function BeakerGroup({ views }: { views: LabViews }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const run = useRun.getState();
    g.visible = run.placed.beaker;
    const target = run.beakerAt === 'balance' ? BEAKER_ON_BALANCE : LAYOUT.beaker;
    g.position.lerp(target, 1 - Math.exp(-delta * 5));
    if (run.beakerAt === 'balance') g.position.y = target.y + views.balance.panOffset;
  });
  return (
    <group ref={ref} name="part:beaker" position={LAYOUT.beaker.toArray()}>
      <group scale={BEAKER_SCALE}>
        <Beaker view={views.beaker} streamLength={0.01} />
      </group>
    </group>
  );
}

function Thermometers({ views }: { views: Views }) {
  const spacing = useRun((s) => s.lab.hidden.holeSpacing);
  const ref12 = useRef<THREE.Group>(null);
  const ref34 = useRef<THREE.Group>(null);
  useFrame(() => {
    const p = useRun.getState().placed;
    if (ref12.current) ref12.current.visible = p.thermo12;
    if (ref34.current) ref34.current.visible = p.thermo34;
  });
  const at = (id: ThermoId) => thermoAt(id, spacing).toArray();
  return (
    <group name="part:thermo">
      <group ref={ref12}>
        <group position={at('t1')}>
          <Thermometer spec={STEAM_THERMOMETER} view={views.thermos.t1} />
        </group>
        <group position={at('t2')}>
          <Thermometer spec={STEAM_THERMOMETER} view={views.thermos.t2} />
        </group>
      </group>
      <group ref={ref34}>
        <group position={at('t3')}>
          <Thermometer spec={STEAM_THERMOMETER} view={views.thermos.t3} />
        </group>
        <group position={at('t4')}>
          <Thermometer spec={STEAM_THERMOMETER} view={views.thermos.t4} />
        </group>
      </group>
    </group>
  );
}

function CallipersGroup() {
  const lab = useRun((s) => s.lab);
  const at = useRun((s) => s.calliperAt);
  const tool = useRun((s) => s.dTool);
  const gap =
    at >= 0 ? lab.hidden.diameters[at]! : tool === 'vernier' ? lab.hidden.holeSpacing : 0.012;
  return (
    <group name="part:callipers" position={LAYOUT.callipers.toArray()}>
      <Callipers gap={gap} />
    </group>
  );
}

export function Scene({ lite }: { lite: boolean }) {
  const views = useMemo<Views>(
    () => ({
      ...createViews(),
      gen: createGeneratorView(),
      genThermo: { temp: 29, highlight: false },
      searle: createSearleView(),
      tank: { supply: false, drop: 0 },
      thermos: {
        t1: { temp: 29, highlight: false },
        t2: { temp: 29, highlight: false },
        t3: { temp: 29, highlight: false },
        t4: { temp: 29, highlight: false },
      },
    }),
    [],
  );
  const spacing = useRun((s) => s.lab.hidden.holeSpacing);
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
          <Thermometer spec={STEAM_THERMOMETER} view={views.genThermo} />
        </group>
      </group>
      <group name="part:genTube">
        <BentTube points={TUBE_POINTS} />
      </group>
      <group name="part:searle" position={LAYOUT.searle.toArray()}>
        <RodLook>
          <SearleRig view={views.searle} spacing={spacing} />
        </RodLook>
      </group>
      <Thermometers views={views} />
      <TankGroup views={views} />
      <BeakerGroup views={views} />
      <group name="part:balance" position={LAYOUT.balance.toArray()}>
        <Balance view={views.balance} />
      </group>
      <CallipersGroup />

      <SimDriver />
      <ViewBinder views={views} />
      <CameraRig
        presets={CAMERA_PRESETS}
        fov={FOV}
        preset={() => useRun.getState().camera}
        zoom={() => false}
      />
      <PerfProbe />
      {DEBUG && <LayoutProbe rules={LAYOUT_RULES} />}
    </>
  );
}
