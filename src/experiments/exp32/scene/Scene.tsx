/**
 * The 3D bench of sheet 32: the dry cell, the tap key, the milliammeter and R₁ behind; the
 * rheostat and the millivoltmeter in front; and the student's wires. Rendering reads the
 * simulation and the run store; it owns no physics.
 */
import { useMemo, useRef } from 'react';
import type * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import { ConnectingWire } from '../../../apparatus/MetreBridge';
import {
  AnalogMeter,
  DryCell,
  FixedResistor,
  Rheostat,
  TapKey,
  type MeterView,
  type RheostatView,
} from '../../../apparatus/CellMeters';
import { CameraRig } from '../../../apparatus/CameraRig';
import { Placeable } from '../../../apparatus/Placeable';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { driveFrame } from '../driver';
import { useRun } from '../run';
import { useGame } from '../game';
import { placeItem } from '../stages/s1Setup';
import { CAMERA_PRESETS, FOV } from './cameras';
import {
  LAYOUT,
  LAYOUT_RULES,
  SECOND_CELL,
  SECOND_CELL_POS,
  TERMINAL_POS,
  TRAY,
  type SetupItem,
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

function ViewBinder({ amm, volt, rh }: { amm: MeterView; volt: MeterView; rh: RheostatView }) {
  useFrame(() => {
    const s = useRun.getState().lab.state;
    amm.needle = s.needle.amm;
    volt.needle = s.needle.volt;
    rh.slider = s.slider;
  }, -1);
  return null;
}

function Item({ item, children }: { item: SetupItem; children: React.ReactNode }) {
  return (
    <Placeable
      name={'part:' + item}
      at={LAYOUT[item]}
      tray={TRAY[item]}
      isPlaced={() => useRun.getState().placed[item]}
      canPick={() => {
        const run = useRun.getState();
        return useGame.getState().stage === 'setup' && !run.placed[item] && !run.whatIf;
      }}
      place={() => placeItem(item)}
    >
      {children}
    </Placeable>
  );
}

const WIRE_COLORS = ['#c0392b', '#1f2d3d', '#2d6cdf', '#c0392b', '#1f2d3d', '#2d6cdf', '#7a4bb0'];

const POS: Readonly<Record<string, THREE.Vector3>> = { ...TERMINAL_POS, ...SECOND_CELL_POS };

function Wires() {
  const wires = useRun((s) => s.wires);
  return (
    <>
      {wires.map((w, i) => (
        <ConnectingWire
          key={`${w.a}-${w.b}-${i}`}
          color={WIRE_COLORS[i % WIRE_COLORS.length]!}
          ends={() => [POS[w.a]!, POS[w.b]!]}
        />
      ))}
    </>
  );
}

/** The second cell of "two cells in a row" ("What if…?"). */
function SecondCell() {
  const on = useRun((s) => s.whatIf?.secondCell);
  return on ? (
    <group position={SECOND_CELL.toArray()}>
      <DryCell />
    </group>
  ) : null;
}

export function Scene({ lite }: { lite: boolean }) {
  const amm = useMemo<MeterView>(() => ({ needle: 0 }), []);
  const volt = useMemo<MeterView>(() => ({ needle: 0 }), []);
  const rh = useMemo<RheostatView>(() => ({ slider: 1 }), []);
  const down = () => useRun.getState().lab.state.keyDown;
  return (
    <>
      <color attach="background" args={['#e6f0ee']} />
      <hemisphereLight args={['#ffffff', '#c9b79a', 1.6]} />
      <directionalLight
        position={[-0.6, 1.2, 0.8]}
        intensity={1.5}
        castShadow={!lite}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-0.8}
        shadow-camera-right={0.8}
        shadow-camera-top={0.7}
        shadow-camera-bottom={-0.5}
        shadow-camera-near={0.5}
        shadow-camera-far={3}
        shadow-bias={-0.0005}
      />
      <Room />
      <Item item="cell">
        <DryCell />
      </Item>
      <Item item="key">
        <TapKey down={down} />
      </Item>
      <Item item="amm">
        <AnalogMeter view={amm} name="ammeter" />
      </Item>
      <Item item="r1">
        <FixedResistor />
      </Item>
      <Item item="rheostat">
        <Rheostat view={rh} />
      </Item>
      <Item item="volt">
        <AnalogMeter view={volt} name="voltmeter" />
      </Item>
      <SecondCell />
      <Wires />

      <SimDriver />
      <ViewBinder amm={amm} volt={volt} rh={rh} />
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
