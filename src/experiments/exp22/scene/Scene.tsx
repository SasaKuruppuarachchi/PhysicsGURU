/**
 * The 3D bench of sheets 22(i)/(ii): the metre rule with the lens in its holder at the middle,
 * the backing screen at the far end, the object pin, the search pin (or pin B in its clamp with
 * the mirror method), the plane mirror, the card of the rough focal length, and the student's
 * eye behind the nearest pin. The lens's images are not drawn here: they are seen only from the
 * eye (EyeView). Rendering reads the simulation and the run store; it owns no physics.
 */
import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import {
  AXIS_H,
  BackScreen,
  BenchRule,
  CardScreen,
  EyeMarker,
  HangingPin,
  LensOnHolder,
  MirrorStand,
  PIN_COLORS,
  StandingPin,
  benchX,
} from '../../../apparatus/OpticalBench';
import { CameraRig } from '../../../apparatus/CameraRig';
import { Placeable } from '../../../apparatus/Placeable';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { useRun } from '../run';
import { useGame } from '../game';
import { placeItem } from '../stages/s1Setup';
import { CAMERA_PRESETS, FOV } from './cameras';
import { LAYOUT_RULES, SNAP_ZONES, START_CM, TRAY, type SetupItem } from './layout';
import { LENS_PARAMS as P } from '../../../sim/lensParams';
import { kindOf } from '../content';

function Item({ item, children }: { item: SetupItem; children: React.ReactNode }) {
  return (
    <Placeable
      name={'part:' + item}
      at={SNAP_ZONES[item]}
      tray={TRAY[item]}
      isPlaced={() => useRun.getState().placed[item]}
      canPick={() => useGame.getState().stage === 'setup' && !useRun.getState().placed[item]}
      place={() => placeItem(item)}
    >
      {children}
    </Placeable>
  );
}

/**
 * Its child slides along the rule from the item's first place to `cm()` (null: hidden), so the
 * Placeable keeps one snap zone while the simulation moves the item.
 */
function Slides({
  from,
  cm,
  aside,
  children,
}: {
  from: number;
  cm: () => number | null;
  /** stands beside the rule (not in use), at its first place */
  aside?: () => boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const off = aside?.() ?? false;
    const at = off ? from : cm();
    g.visible = at !== null;
    if (at !== null) g.position.x = benchX(at) - benchX(from);
    g.position.z = off ? ASIDE_Z : 0;
  });
  return <group ref={ref}>{children}</group>;
}

const state = () => useRun.getState().bench.state;
/** an item not in use stands this far in front of the rule, m */
const ASIDE_Z = 0.1;
const inSetup = () => useGame.getState().stage === 'setup';

/** The eye, behind the nearest pin and to the side the slider says. */
function Eye() {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const stage = useGame.getState().stage;
    g.visible = stage === 'real' || stage === 'virtual';
    const b = useRun.getState().bench;
    g.position.set(benchX(b.eyeAt()), AXIS_H, (b.state.eyeSide * P.eyeSideCm) / 100);
  });
  return (
    <group ref={ref}>
      <EyeMarker />
    </group>
  );
}

/** The card stands on the rule only while the rough focal length is found. */
function Card() {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const card = useRun.getState().card;
    g.visible = useGame.getState().stage === 'rough' && card !== null;
    if (card !== null) g.position.x = benchX(card);
  });
  return (
    <group ref={ref} name="part:card">
      <CardScreen />
    </group>
  );
}

export function Scene({ lite }: { lite: boolean }) {
  const kind = kindOf();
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
      <group name="part:rule">
        <BenchRule />
      </group>
      <Item item="lens">
        <Slides from={START_CM.lens} cm={() => state().lens}>
          <LensOnHolder kind={kind} />
        </Slides>
      </Item>
      <Item item="screen">
        <BackScreen />
      </Item>
      <Item item="object">
        <Slides from={START_CM.object} cm={() => state().object}>
          <StandingPin tip={PIN_COLORS.object} />
        </Slides>
      </Item>
      <Item item="search">
        {/* the search pin stands on its foot, or hangs in the clamp as pin B (mirror method) */}
        <Slides
          from={START_CM.search}
          cm={() => (inSetup() ? START_CM.search : state().search)}
          aside={() => !inSetup() && state().search === null && state().pinB === null}
        >
          <StandingPin tip={PIN_COLORS.search} />
        </Slides>
        <Slides from={START_CM.search} cm={() => state().pinB}>
          <HangingPin tip={PIN_COLORS.search} />
        </Slides>
      </Item>
      <Item item="mirror">
        <Slides
          from={START_CM.mirror}
          cm={() => state().mirror}
          aside={() => inSetup() || state().mirror === null}
        >
          <MirrorStand />
        </Slides>
      </Item>
      <Card />
      <Eye />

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
