/**
 * The 3D bench of sheet 25: the water bath (tripod, gauze, Bunsen burner, beaker with the
 * stirrer and the thermometer) with the constant-volume bulb deep in the water; its capillary
 * runs over the heat screen to the top of the manometer's closed limb C; the open limb M slides
 * on its stand beside the metre rule; the barometer stands at the back. Rendering reads the
 * simulation and the run store; it owns no physics.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import { CameraRig } from '../../../apparatus/CameraRig';
import { Tripod } from '../../../apparatus/Tripod';
import { Burner } from '../../../apparatus/Burner';
import { Thermometer } from '../../../apparatus/Thermometer';
import { WaterBath, type WaterBathView } from '../../../apparatus/WaterBath';
import { GasBulb, Manometer, type ManometerView } from '../../../apparatus/Manometer';
import type { BurnerView, ThermometerView } from '../../../apparatus/views';
import { STEAM_THERMOMETER } from '../../../sim/instruments';
import { GAS_PARAMS } from '../../../sim/gasParams';
import { Placeable } from '../../../apparatus/Placeable';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { mergeColored } from '../../../apparatus/geometry';
import { COLORS, glass, lambert, vertexColored } from '../../../apparatus/palette';
import { driveFrame } from '../driver';
import { useRun } from '../run';
import { useGame } from '../game';
import { placeItem } from '../stages/s1Setup';
import { CAMERA_PRESETS, FOV } from './cameras';
import {
  BATH_TRIPOD_H,
  BEAKER_BASE,
  BULB_AT,
  BULB_HALF_LIFT,
  BULB_LIFT,
  BULB_R,
  C_TOP_WORLD,
  LAYOUT,
  LAYOUT_RULES,
  THERMO_AT,
  TRAY,
  TRAY_POSE,
  type PlaceItem,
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

interface Views {
  burner: BurnerView;
  thermo: ThermometerView;
  bath: WaterBathView;
}

function ViewBinder({ v }: { v: Views }) {
  useFrame(() => {
    const lab = useRun.getState().lab;
    v.burner.lit = lab.bath.flame !== 'off';
    v.thermo.temp = lab.bath.thermo;
    v.bath.stirring = lab.stirring;
  }, -1);
  return null;
}

function Item({
  item,
  at,
  children,
}: {
  item: PlaceItem;
  at: THREE.Vector3;
  children: React.ReactNode;
}) {
  return (
    <Placeable
      name={'part:' + item}
      at={at}
      tray={TRAY[item]}
      trayPose={TRAY_POSE[item]}
      isPlaced={() => useRun.getState().placed[item]}
      canPick={() => useGame.getState().stage === 'setup' && !useRun.getState().placed[item]}
      place={() => placeItem(item)}
    >
      {children}
    </Placeable>
  );
}

/** The water bath: tripod and burner on the bench, the beaker on the gauze. */
function Bath({ v, lite }: { v: Views; lite: boolean }) {
  return (
    <group name="part:bath">
      <group position={LAYOUT.bath.toArray()}>
        <Tripod height={BATH_TRIPOD_H} ringRadius={0.06} />
        <Burner view={v.burner} lite={lite} />
      </group>
      <group position={BEAKER_BASE.toArray()}>
        <WaterBath view={v.bath} coil={false} />
      </group>
    </group>
  );
}

/** The bulb: held above the water until the set-up choice lowers it in. */
function Bulb() {
  const deep = useRun((s) => s.placed.bulb && !s.bulbHalf);
  const radius = useRun((s) => s.bulbScale) * BULB_R;
  /** "What if?" (D94): a drop of water was left inside */
  const wet = useRun((s) => s.lab.hidden.wet === true);
  // the refused "half in" choice shows the bulb half in the water until it goes in deep
  const tried = useGame((g) => g.setupTried.includes('shallow'));
  const half = useRun((s) => s.bulbHalf) || tried;
  const at = useMemo(
    () =>
      deep
        ? BULB_AT.clone()
        : BULB_AT.clone().add(new THREE.Vector3(0, half ? BULB_HALF_LIFT : BULB_LIFT, 0)),
    [deep, half],
  );
  const to = useMemo(() => C_TOP_WORLD.clone().sub(at), [at]);
  return (
    <group name="part:bulb" position={at.toArray()}>
      <GasBulb radius={radius} to={to} />
      {wet && (
        // it lies in the bottom of the bulb; drawn after the bath and the bulb, or it would not show
        <mesh position={[0, -radius * 0.68, 0]} scale={[1, 0.45, 1]} renderOrder={4}>
          <sphereGeometry args={[radius * 0.6, 16, 10]} />
          <meshLambertMaterial color="#0b5c92" transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  );
}

/** A plain board between the burner and the manometer (keeps the mercury and rule cool). */
function HeatScreen() {
  const geom = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.006, 0.3, 0.22),
          color: COLORS.screen,
          position: [0, 0.165, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.05, 0.015, 0.2),
          color: COLORS.steelDark,
          position: [0, 0.0075, 0],
        },
      ]),
    [],
  );
  return <mesh name="heat_screen" geometry={geom} material={vertexColored()} castShadow />;
}

/** The barometer on its stand: a long glass tube standing in a mercury cistern. Part: barometer. */
function Barometer() {
  const atm = useRun.getState().lab.hidden.atmosphere;
  const geom = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.14, 0.02, 0.1),
          color: COLORS.black,
          position: [0, 0.01, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.07, 0.92, 0.012),
          color: COLORS.wood,
          position: [0, 0.48, -0.012],
        },
        {
          geometry: new THREE.CylinderGeometry(0.022, 0.022, 0.04, 16),
          color: COLORS.steelDark,
          position: [0, 0.06, 0.006],
        },
      ]),
    [],
  );
  const col = (atm / 1000) * 1.0;
  return (
    <group name="part:barometer" position={LAYOUT.barometer.toArray()}>
      <mesh geometry={geom} material={vertexColored()} castShadow />
      <mesh material={glass()} position={[0, 0.5, 0.006]}>
        <cylinderGeometry args={[0.004, 0.004, 0.86, 10, 1, true]} />
      </mesh>
      <mesh material={lambert('#8e98a3')} position={[0, 0.07 + col / 2, 0.006]}>
        <cylinderGeometry args={[0.003, 0.003, col, 10]} />
      </mesh>
    </group>
  );
}

const manometerView = (): ManometerView => {
  const lab = useRun.getState().lab;
  const l = lab.levels();
  return { c: l.c, m: l.m, limb: lab.state.limb, pointer: GAS_PARAMS.pointerMm };
};

export function Scene({ lite }: { lite: boolean }) {
  const v = useMemo<Views>(
    () => ({
      burner: { lit: false, highlight: false },
      thermo: { temp: 28, highlight: false },
      bath: { stirring: false },
    }),
    [],
  );
  return (
    <>
      <color attach="background" args={['#e6f0ee']} />
      <hemisphereLight args={['#ffffff', '#c9b79a', 1.6]} />
      <directionalLight
        position={[-0.6, 1.4, 0.8]}
        intensity={1.5}
        castShadow={!lite}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-0.8}
        shadow-camera-right={0.8}
        shadow-camera-top={1.1}
        shadow-camera-bottom={-0.5}
        shadow-camera-near={0.5}
        shadow-camera-far={3}
        shadow-bias={-0.0005}
      />
      <Room />
      <Bath v={v} lite={lite} />
      <Bulb />
      <Item item="thermo" at={THERMO_AT}>
        <Thermometer spec={STEAM_THERMOMETER} view={v.thermo} />
      </Item>
      <Item item="screen" at={LAYOUT.screen}>
        <HeatScreen />
      </Item>
      <group name="part:manometer" position={LAYOUT.manometer.toArray()}>
        <Manometer view={manometerView} />
      </group>
      <Barometer />

      <SimDriver />
      <ViewBinder v={v} />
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
