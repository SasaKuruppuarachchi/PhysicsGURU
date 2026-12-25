/**
 * The 3D bench of sheet 35: the potentiometer board (four 1 m wires) in the middle; behind it
 * the accumulator (the power pack for the graph method) with k₁, the box R₀ (graph method), the
 * Leclanché and Daniell cells and the two-way key Q; in front the galvanometer, the protective
 * resistor with k₂ and the jockey; the student's wires. Rendering reads the simulation and the
 * run store; it owns no physics.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import {
  ConnectingWire,
  Galvanometer,
  Jockey,
  LeclancheCell,
  PlugKey,
  ProtectiveResistor,
  ResistanceBox,
  type GalvoView,
  type PlugView,
} from '../../../apparatus/MetreBridge';
import {
  Accumulator,
  DaniellCell,
  PotBoard,
  PowerPack,
  TwoWayKey,
} from '../../../apparatus/Potentiometer';
import { CameraRig } from '../../../apparatus/CameraRig';
import { Placeable } from '../../../apparatus/Placeable';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { driveFrame } from '../driver';
import { useRun } from '../run';
import { useGame } from '../game';
import { COILS } from '../actions';
import { placeItem } from '../stages/s1Setup';
import { CAMERA_PRESETS, FOV } from './cameras';
import {
  BOX_POS,
  LAYOUT,
  LAYOUT_RULES,
  TERMINAL_POS,
  TRAY,
  jockeyOnWire,
  type SetupItem,
} from './layout';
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

/** The jockey is on the wire in the balancing step and in "What if…?", else at its rest place. */
const onWire = () => useGame.getState().stage === 'balance' || !!useRun.getState().whatIf;

interface Views {
  galvo: GalvoView;
  box: PlugView;
}

function ViewBinder({ v }: { v: Views }) {
  useFrame(() => {
    v.galvo.needle = useRun.getState().lab.state.needle;
    v.box.out = useRun.getState().r0Plugs;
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
    // across a join (another wire) it jumps; along a wire it glides
    if (first.current || g.position.distanceTo(want) > 0.05) g.position.copy(want);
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

/** The driver's lead into A: with the box R₀ in, it goes through the box. */
function isDriverLeadToA(a: string, b: string): boolean {
  const other = a === 'pot.A' ? b : b === 'pot.A' ? a : null;
  return other === 'k1.b' || other === 'k1.a' || other === 'acc.+';
}

function Wires({ jockeyTip }: { jockeyTip: THREE.Vector3 }) {
  const wires = useRun((s) => s.wires);
  const boxIn = useRun((s) => s.boxIn);
  const restTip = useMemo(() => TERMINAL_POS.jockey.clone(), []);
  const pos = (t: TerminalId) =>
    t === 'jockey' ? (onWire() ? jockeyTip : restTip) : TERMINAL_POS[t];
  return (
    <>
      {wires.flatMap((w, i) => {
        const color = WIRE_COLORS[i % WIRE_COLORS.length]!;
        const key = `${w.a}-${w.b}-${i}`;
        if (boxIn && isDriverLeadToA(w.a, w.b)) {
          const from = (w.a === 'pot.A' ? w.b : w.a) as TerminalId;
          return [
            <ConnectingWire key={key + 'a'} color={color} ends={() => [pos(from), BOX_POS.a]} />,
            <ConnectingWire
              key={key + 'b'}
              color={color}
              ends={() => [BOX_POS.b, TERMINAL_POS['pot.A']]}
            />,
          ];
        }
        return [
          <ConnectingWire
            key={key}
            color={color}
            ends={() => [pos(w.a as TerminalId), pos(w.b as TerminalId)]}
          />,
        ];
      })}
    </>
  );
}

/** The driver: the accumulator, or the power pack once it is swapped in. */
function Driver() {
  const pack = useRun((s) => s.pack);
  return pack ? <PowerPack /> : <Accumulator />;
}

/** The box R₀ (graph method only). */
function BoxR0({ v }: { v: Views }) {
  const boxIn = useRun((s) => s.boxIn);
  if (!boxIn) return null;
  return (
    <group name="part:box" position={LAYOUT.box.toArray()}>
      <ResistanceBox view={v.box} coils={COILS} />
    </group>
  );
}

export function Scene({ lite }: { lite: boolean }) {
  const v = useMemo<Views>(
    () => ({ galvo: { needle: 0 }, box: { out: COILS.map(() => false) } }),
    [],
  );
  const jockeyTip = useMemo(() => new THREE.Vector3(), []);
  const k1 = () => useRun.getState().lab.state.driverKey;
  const k2 = () => useRun.getState().lab.state.shortProtect;
  const toD = () => {
    const b = useRun.getState().lab.state.branch;
    return b.kind === 'compare' && b.q === 'D';
  };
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
      <group name="part:pot" position={LAYOUT.pot.toArray()}>
        <PotBoard />
      </group>
      <Item item="acc" at={LAYOUT.acc}>
        <Driver />
      </Item>
      <Item item="k1" at={LAYOUT.k1}>
        <PlugKey closed={k1} />
      </Item>
      <BoxR0 v={v} />
      <Item item="lecl" at={LAYOUT.lecl}>
        <LeclancheCell />
      </Item>
      <Item item="dan" at={LAYOUT.dan}>
        <DaniellCell />
      </Item>
      <Item item="q" at={LAYOUT.q}>
        <TwoWayKey toD={toD} />
      </Item>
      <Item item="galvo" at={LAYOUT.galvo}>
        <Galvanometer view={v.galvo} />
      </Item>
      <Item item="protect" at={LAYOUT.protect}>
        <ProtectiveResistor k1={k2} />
      </Item>
      <Item item="jockey" at={LAYOUT.jockey}>
        <RestingJockey />
      </Item>
      <JockeyOnWire tip={jockeyTip} />
      <Wires jockeyTip={jockeyTip} />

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
