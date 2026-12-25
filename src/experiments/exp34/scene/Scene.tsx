/**
 * The 3D bench of sheet 34: the metre bridge with the coil's lead block in its left gap and the
 * resistance box in its right gap; behind them the water bath (tripod, gauze, Bunsen burner,
 * beaker with the coil, the stirrer and the thermometer) with two leads to the block; the
 * Leclanché cell and k₂, the galvanometer and the protective resistor (with k₁), the jockey and
 * the student's wires. Rendering reads the simulation and the run store; it owns no physics.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import {
  BridgeBoard,
  ConnectingWire,
  Galvanometer,
  Jockey,
  LeclancheCell,
  PlugKey,
  ProtectiveResistor,
  LeadBlock,
  ResistanceBox,
  type GalvoView,
  type PlugView,
} from '../../../apparatus/MetreBridge';
import { CameraRig } from '../../../apparatus/CameraRig';
import { Tripod } from '../../../apparatus/Tripod';
import { Burner } from '../../../apparatus/Burner';
import { Thermometer } from '../../../apparatus/Thermometer';
import { WaterBath, type WaterBathView } from '../../../apparatus/WaterBath';
import type { BurnerView, ThermometerView } from '../../../apparatus/views';
import { STEAM_THERMOMETER } from '../../../sim/instruments';
import { Placeable } from '../../../apparatus/Placeable';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { COLORS } from '../../../apparatus/palette';
import { driveFrame } from '../driver';
import { useRun } from '../run';
import { useGame } from '../game';
import { COILS } from '../actions';
import { placeItem } from '../stages/s1Setup';
import { CAMERA_PRESETS, FOV } from './cameras';
import {
  BATH_TRIPOD_H,
  BEAKER_BASE,
  COIL_LEADS,
  LAYOUT,
  LAYOUT_RULES,
  THERMO_AT,
  STRAPS,
  TERMINAL_POS,
  TRAY,
  TRAY_POSE,
  jockeyOnWire,
  type SetupItem,
} from './layout';
import { createFollow } from '../../../apparatus/bridgeFollow';
import type { TerminalId } from '../wiring';

/** the jockey's wire end, above its knife edge */
const JOCKEY_TOP = 0.095;
/** lifted this far above the wire between touches, m */
const LIFT = 0.012;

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

/** The jockey is on the wire in the balancing steps, else at its rest place. */
const onWire = () => {
  const st = useGame.getState().stage;
  return st === 'balance' || !!useRun.getState().whatIf;
};

interface Views {
  galvo: GalvoView;
  box: PlugView;
  burner: BurnerView;
  thermo: ThermometerView;
  bath: WaterBathView;
}

function ViewBinder({ v }: { v: Views }) {
  useFrame(() => {
    const lab = useRun.getState().lab;
    v.galvo.needle = lab.state.needle;
    v.box.out = lab.state.plugsOut;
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
  item: SetupItem;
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

/** The jockey on the wire: follows x, down while pressed. */
function JockeyOnWire({ tip }: { tip: THREE.Vector3 }) {
  const ref = useRef<THREE.Group>(null);
  const first = useRef(true);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    g.visible = onWire();
    const s = useRun.getState().lab.state;
    const want = jockeyOnWire(s.x, s.pressed ? 0 : LIFT);
    if (first.current) g.position.copy(want);
    else g.position.lerp(want, 1 - Math.exp(-delta * 25));
    first.current = false;
    tip.copy(g.position).y += JOCKEY_TOP;
  });
  return (
    <group ref={ref}>
      <Jockey />
    </group>
  );
}

const WIRE_COLORS = ['#c0392b', '#1f2d3d', '#2d6cdf', '#c0392b', '#1f2d3d', '#2d6cdf', '#7a4bb0'];

function Wires({ jockeyTip }: { jockeyTip: THREE.Vector3 }) {
  const wires = useRun((s) => s.wires);
  const restTip = useMemo(() => TERMINAL_POS.jockey.clone(), []);
  const pos = (t: TerminalId) =>
    t === 'jockey' ? (onWire() ? jockeyTip : restTip) : TERMINAL_POS[t];
  return (
    <>
      {wires.map((w, i) => (
        <ConnectingWire
          key={`${w.a}-${w.b}-${i}`}
          color={WIRE_COLORS[i % WIRE_COLORS.length]!}
          ends={() => [pos(w.a as TerminalId), pos(w.b as TerminalId)]}
        />
      ))}
    </>
  );
}

/** Short copper straps from the gap posts to the box and the coil (once they are placed). */
function Straps() {
  const longLeads = useRun((s) => !!s.whatIf?.longLeads);
  return (
    <>
      {STRAPS.map((s, i) => (
        <ConnectingWire
          key={i}
          color={COLORS.copperDark}
          rise={0.015}
          ends={() => (useRun.getState().placed.box ? [s.from, s.to] : null)}
        />
      ))}
      {COIL_LEADS.map((s, i) => (
        <ConnectingWire
          key={'lead' + i}
          color={i === 0 ? '#c0392b' : '#1f2d3d'}
          rise={longLeads ? 0.16 + 0.05 * i : 0.015}
          ends={() => (useRun.getState().placed.coil ? [s.from, s.to] : null)}
        />
      ))}
    </>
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
        <WaterBath view={v.bath} />
      </group>
    </group>
  );
}

export function Scene({ lite }: { lite: boolean }) {
  const v = useMemo<Views>(
    () => ({
      galvo: { needle: 0 },
      box: { out: COILS.map(() => false) },
      burner: { lit: false, highlight: false },
      thermo: { temp: 28, highlight: false },
      bath: { stirring: false },
    }),
    [],
  );
  const jockeyTip = useMemo(() => new THREE.Vector3(), []);
  const size = useThree((s) => s.size);
  const follow = useMemo(() => createFollow(LAYOUT.galvo, FOV), []);
  const k1 = () => useRun.getState().lab.state.k1;
  const k2 = () => useRun.getState().lab.state.k2;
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
      <group name="part:bridge" position={LAYOUT.bridge.toArray()}>
        <BridgeBoard />
      </group>
      <Item item="box" at={LAYOUT.box}>
        <ResistanceBox view={v.box} coils={COILS} />
      </Item>
      <Item item="coil" at={LAYOUT.coil}>
        <LeadBlock />
      </Item>
      <Bath v={v} lite={lite} />
      <Item item="thermo" at={THERMO_AT}>
        <Thermometer spec={STEAM_THERMOMETER} view={v.thermo} />
      </Item>
      <Item item="cell" at={LAYOUT.cell}>
        <LeclancheCell />
      </Item>
      <Item item="k2" at={LAYOUT.k2}>
        <PlugKey closed={k2} />
      </Item>
      <Item item="galvo" at={LAYOUT.galvo}>
        <Galvanometer view={v.galvo} />
      </Item>
      <Item item="protect" at={LAYOUT.protect}>
        <ProtectiveResistor k1={k1} />
      </Item>
      <Item item="jockey" at={LAYOUT.jockey}>
        <RestingJockey />
      </Item>
      <JockeyOnWire tip={jockeyTip} />
      <Straps />
      <Wires jockeyTip={jockeyTip} />

      <SimDriver />
      <ViewBinder v={v} />
      <CameraRig
        presets={CAMERA_PRESETS}
        fov={FOV}
        preset={() => useRun.getState().camera}
        zoom={(out) => {
          const { whatIf, lab, camera } = useRun.getState();
          return follow(out, !!whatIf?.follow, lab.state.x, size, CAMERA_PRESETS[camera]);
        }}
      />
      <PerfProbe />
      {DEBUG && <LayoutProbe rules={LAYOUT_RULES} />}
    </>
  );
}

/** The jockey standing at its rest place (hidden while it is on the wire). */
function RestingJockey() {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (ref.current) ref.current.visible = !onWire();
  });
  return (
    <group ref={ref}>
      <Jockey />
    </group>
  );
}
