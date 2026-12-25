/**
 * The 3D bench of sheets 22(i)/(ii): the metre rule with the lens in its holder at the middle,
 * the backing screen at the far end, the object pin, the search pin (or pin B in its clamp with
 * the mirror method), the plane mirror, the card of the rough focal length, and the student's
 * eye behind the nearest pin. The images in the lens and the mirror, and the rays, are in Optics.tsx.
 * While an image is looked for, the camera flies into the student's eye and stays there, and the
 * whole bench goes on moving in the inset view. Rendering reads the simulation; it owns no physics.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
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
import { CameraRig, povMix, type Pov, type Region } from '../../../apparatus/CameraRig';
import { InsetView, LAYER_BENCH, LAYER_THROUGH, insetBottom } from '../../../apparatus/InsetView';
import { LoupeAnchors, loupesHeight } from '../../../ui/Loupes';
import { Placeable } from '../../../apparatus/Placeable';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { useRun } from '../run';
import { useGame } from '../game';
import { placeItem } from '../stages/s1Setup';
import { CAMERA_PRESETS, FOV, INSET_FOV, INSET_PRESETS } from './cameras';
import { LAYOUT_RULES, SNAP_ZONES, START_CM, TRAY, type SetupItem } from './layout';
import { LENS_PARAMS as P } from '../../../sim/lensParams';
import { kindOf } from '../content';
import { CardPicture, FoundImage, Rays, ThroughTheLens } from './Optics';
import { imageShown, lookingClose, readingNow, stageShown } from './shown';
import { PAIRS, markOf, type MarkItem } from '../marks';
import { RULE_TOP } from '../../../apparatus/OpticalBench';

function Item({ item, children }: { item: SetupItem; children: React.ReactNode }) {
  return (
    <Placeable
      name={'part:' + item}
      at={SNAP_ZONES[item]}
      tray={TRAY[item]}
      isPlaced={() => useRun.getState().placed[item]}
      canPick={() => inSetup() && !useRun.getState().placed[item]}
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

const bench = () => useRun.getState().bench;
const state = () => bench().state;
/** an item not in use stands this far behind the rule (never between the camera and the bench), m */
const ASIDE_Z = -0.12;
/** the image of this step has just been found: the bench view shows it close */
const foundNow = () => {
  const st = stageShown();
  return !useRun.getState().whatIf && (st === 'real' || st === 'virtual') && imageShown(st);
};
const inset = () => (useGame.getState().stage === 'rough' ? 'rough' : 'bench');
const viewingEye = () =>
  ['real', 'virtual'].includes(useGame.getState().stage) && !useGame.getState().reading;
const inSetup = () => stageShown() === 'setup';

/** Drawn only when the bench is seen from outside, not when looking through the lens. */
function BenchOnly({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useEffect(() => {
    ref.current?.traverse((o) => o.layers.set(LAYER_BENCH));
  }, []);
  return <group ref={ref}>{children}</group>;
}

/** Looking close up now (into the eye, or at the card). */
const closeUp = () => {
  const st = stageShown();
  return lookingClose() && (st === 'rough' || st === 'real' || st === 'virtual');
};

/** Half way between the two marks being read, and how far apart they are, m. */
function readSpan(): { mid: number; w: number } | null {
  const q = readingNow()?.q;
  if (!q) return null;
  const [a, b] = PAIRS[q].map(markOf);
  if (a === null || b === null || a === undefined || b === undefined) return null;
  return { mid: benchX((a + b) / 2), w: Math.abs(a - b) / 100 };
}

const EYE_PX = 5600;

/** The views the camera flies into: the rule while reading, the card, or the student's own eye. */
function throughView(out: Pov, region: Region): boolean {
  const read = readSpan();
  if (read) {
    // over the rule, with both marks above the loupes
    const d = 0.55;
    out.target.set(read.mid, RULE_TOP, 0.05);
    out.position.set(read.mid, RULE_TOP + d * 0.72, 0.05 + d * 0.69);
    out.pxPerRad = Math.min(region.h * 4.2, (region.w * 0.8 * d) / (read.w + 0.03));
    return true;
  }
  if (!closeUp()) return false;
  const run = useRun.getState();
  const b = run.bench;
  if (stageShown() === 'rough') {
    const x = benchX(run.card ?? 25);
    out.target.set(x + 0.01, AXIS_H, 0);
    out.position.set(x + 0.2, AXIS_H + 0.07, 0.19);
    out.pxPerRad = Math.min(region.w * 1.1, region.h * 1.9);
    return true;
  }
  out.position.set(benchX(b.eyeAt()), AXIS_H, (b.state.eyeSide * P.eyeSideCm) / 100);
  // the eye keeps looking at the pin it matches (or at B's image in the mirror)
  const at = b.matchPoint() ?? b.centre();
  out.target.set(benchX(at), AXIS_H, 0);
  out.pxPerRad = (EYE_PX * Math.min(region.w, 480)) / 412;
  return true;
}

/** The eye, behind the nearest pin and to the side the slider says. */
function Eye() {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const stage = stageShown();
    g.visible = stage === 'real' || stage === 'virtual';
    const b = useRun.getState().bench;
    g.position.set(benchX(b.eyeAt()), AXIS_H, (b.state.eyeSide * P.eyeSideCm) / 100);
  });
  return (
    <group ref={ref}>
      {/* seen from outside only: never from inside itself */}
      <BenchOnly>
        <EyeMarker />
      </BenchOnly>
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
    g.visible = stageShown() === 'rough' && card !== null;
    if (card !== null) g.position.x = benchX(card);
  });
  return (
    <group ref={ref} name="part:card">
      <CardScreen />
      <CardPicture />
    </group>
  );
}

/** Without the inset view: what only the bench, or only the eye, may see. */
function OneView() {
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    camera.layers.set(0);
    camera.layers.enable(povMix.value > 0.5 ? LAYER_THROUGH : LAYER_BENCH);
  });
  return null;
}

export function Scene({ lite }: { lite: boolean }) {
  const whatIf = useRun((s) => !!s.whatIf);
  // a "What if…?" test brings its own lens, whichever sheet is open
  const itsKind = useRun((s) => s.bench.kind);
  const kind = whatIf ? itsKind : kindOf();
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
          cm={() => {
            const at = state().search;
            if (inSetup()) return START_CM.search;
            // from the eye the tip counts, which leans a hair off its index mark
            const lean = povMix.value === 1 && !readingNow();
            return at === null ? null : at + (lean ? bench().hidden.lean.search : 0);
          }}
          aside={() => !inSetup() && state().search === null && state().pinB === null}
        >
          <StandingPin tip={PIN_COLORS.search} />
        </Slides>
        <Slides from={START_CM.search} cm={() => state().pinB}>
          {/* the eye looks past B itself, at its image in the mirror */}
          <BenchOnly>
            <HangingPin tip={PIN_COLORS.search} />
          </BenchOnly>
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
      <ThroughTheLens />
      <Rays />
      <FoundImage />

      <CameraRig
        presets={CAMERA_PRESETS}
        fov={FOV}
        preset={() => (foundNow() ? 'found' : useRun.getState().camera)}
        zoom={() => false}
        pov={throughView}
        povTop={() => (whatIf ? 60 : insetBottom())}
        povBottom={() => (whatIf || inSetup() || !viewingEye() ? loupesHeight() : 50)}
      />
      {whatIf ? <OneView /> : <InsetView preset={() => INSET_PRESETS[inset()]} fov={INSET_FOV} />}
      <LoupeAnchors
        at={(id, out) => {
          const cm = markOf(id as MarkItem);
          if (cm === null) return false;
          out.set(benchX(cm), RULE_TOP + 0.012, 0.025);
          return true;
        }}
      />
      <PerfProbe />
      {DEBUG && <LayoutProbe rules={LAYOUT_RULES} />}
    </>
  );
}
