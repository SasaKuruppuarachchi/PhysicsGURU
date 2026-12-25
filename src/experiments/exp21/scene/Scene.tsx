/**
 * The 3D bench of sheets 21(i)/(ii): the spectrometer and the sodium lamp. Rendering reads the
 * simulation and the run store; it owns no physics. The beams out of the prism are drawn as a
 * ray diagram in practice; in the exam only the beam into the prism shows (find the images with
 * the telescope).
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import {
  SodiumLamp,
  Spectrometer,
  SPECTRO,
  createSpectroView,
  type SpectroView,
} from '../../../apparatus/Spectrometer';
import { SCREW_AT, SCREWS } from '../../../sim/spectrometer';
import { CameraRig, type Pov, type Region } from '../../../apparatus/CameraRig';
import { eyepiece, placeEyepiece } from '../../../ui/eyepiece';
import { LoupeAnchors, loupesHeight } from '../../../ui/Loupes';
import { useLabView } from '../../../engine/labView';
import { TELESCOPE_VIEW_R } from '../ui/TelescopeView';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { useRun } from '../run';
import { useGame } from '../game';
import { CAMERA_PRESETS, FOV, INSET_FOV, INSET_PRESET } from './cameras';
import { InsetView, insetFrame } from '../../../apparatus/InsetView';
import { LAYOUT, LAYOUT_RULES } from './layout';
import { FarView } from './FarView';

/** Copies the simulation into the apparatus view every frame. */
function ViewBinder({ view }: { view: SpectroView }) {
  useFrame(() => {
    const { spectro: b, whatIf } = useRun.getState();
    const s = b.state;
    view.telescope = s.telescope;
    view.table = s.table;
    // V₁'s index (at v1At on the table) reads C − φ + ψ: the ring turns with the telescope
    view.scaleRot = s.telescope + SPECTRO.v1At - b.hidden.scaleOffset;
    view.slope = b.slope();
    view.screws = SCREWS.map((k) => ({ at: SCREW_AT[k], h: s.screws[k] }));
    view.prism = s.prism ? s.prism.rot : null;
    view.lampOn = s.lampOn;
    view.lit = b.lit();
    const exam = !whatIf && useGame.getState().mode === 'exam';
    view.beams = exam
      ? []
      : b
          .images()
          // "What if…?" for 21(ii) is about the refracted light alone
          .filter((i) => !whatIf || b.sheet === 'i' || i.kind === 'refracted')
          .map((i) => i.at)
          .slice(0, 3);
    view.slit = s.slit;
  }, -1);
  return null;
}

const DEG = Math.PI / 180;

/** A point at radius r from the instrument's axis, in the direction `deg` seen from above. */
const polar = (out: THREE.Vector3, deg: number, r: number, y: number) =>
  out.set(Math.cos(deg * DEG) * r, y, -Math.sin(deg * DEG) * r);

/** The window of vernier V₁ or V₂ on the scale. */
function vernierAt(out: THREE.Vector3, v: number, r = 0.083, y: number = SPECTRO.scaleY + 0.008) {
  const table = useRun.getState().spectro.state.table;
  return polar(out, table + SPECTRO.v1At + (v === 2 ? 180 : 0), r, y);
}

/** A vernier is magnified now: to count its divisions, or being read. */
const atVernier = () => {
  const g = useGame.getState();
  return g.stage === 'count' || g.reading !== null;
};

/** how far behind the eyepiece the camera stands, and how much above it, m */
const BEHIND = 0.17;
const ABOVE = 0.045;

/**
 * The views the camera flies into: over a vernier while it is read, or just behind the telescope
 * and turning with it, so the eyepiece, the prism and the light beyond are seen in one look.
 */
function throughView(out: Pov, region: Region): boolean {
  if (useRun.getState().whatIf) return false;
  if (atVernier()) {
    const v = useRun.getState().vernier;
    vernierAt(out.target, v);
    vernierAt(out.position, v, 0.2, SPECTRO.scaleY + 0.27);
    out.pxPerRad = Math.min(region.w, region.h * 1.6) * 2.1;
    return true;
  }
  if (useLabView.getState().look !== 'close') return false;
  const at = useRun.getState().spectro.state.telescope;
  // the inset view from above takes the right side
  const inset = insetFrame.el?.offsetWidth ?? 0;
  const free = region.w - inset;
  const r = Math.min(region.h * 0.36, free * 0.44, 110);
  polar(out.position, at, SPECTRO.eyepiece.at + BEHIND, SPECTRO.axisY + ABOVE);
  out.pxPerRad = (r * BEHIND) / SPECTRO.eyepiece.r;
  // the eyepiece low in the view, the prism table above it
  const lift = ((region.h / 2 - r - 6) / out.pxPerRad) * BEHIND;
  polar(out.target, at, SPECTRO.eyepiece.at, SPECTRO.axisY + lift);
  // aim to the right of it (along the camera's right hand), so that it stands left of the inset
  const aside = (inset / 2 / out.pxPerRad) * BEHIND;
  out.target.x += -Math.sin(at * DEG) * aside;
  out.target.z += -Math.cos(at * DEG) * aside;
  return true;
}

/** Lays the view through the telescope on the eyepiece of the 3D instrument. */
function EyepieceView() {
  const { camera, size } = useThree();
  const kit = useMemo(() => ({ c: new THREE.Vector3(), up: new THREE.Vector3() }), []);
  useFrame(() => {
    if (!eyepiece.el) return;
    const at = useRun.getState().spectro.state.telescope;
    polar(kit.c, at, SPECTRO.eyepiece.at, SPECTRO.axisY);
    // the rim's highest point as the camera sees it gives its size on the screen
    kit.up.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(SPECTRO.eyepiece.r);
    kit.up.add(kit.c).project(camera);
    kit.c.project(camera);
    const y = ((1 - kit.c.y) / 2) * size.height;
    placeEyepiece(
      ((kit.c.x + 1) / 2) * size.width,
      y,
      Math.abs(((1 - kit.up.y) / 2) * size.height - y),
      TELESCOPE_VIEW_R,
    );
  });
  return null;
}

/** The lamp stands aside on the bench until it is set behind the slit. */
function LampGroup({ view }: { view: SpectroView }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const at = useRun.getState().spectro.state.lampAtSlit ? LAYOUT.lampAtSlit : LAYOUT.lampAside;
    g.position.lerp(at, 1 - Math.exp(-delta * 8));
  });
  return (
    <group name="part:lamp" ref={ref} position={LAYOUT.lampAside.toArray()}>
      <SodiumLamp view={view} />
    </group>
  );
}

export function Scene({ lite }: { lite: boolean }) {
  const view = useMemo(() => createSpectroView(), []);
  const whatIf = useRun((s) => !!s.whatIf);
  return (
    <>
      <color attach="background" args={['#dfe7ea']} />
      <hemisphereLight args={['#ffffff', '#c9b79a', 1.5]} />
      <directionalLight
        position={[-0.6, 1.2, 0.8]}
        intensity={1.4}
        castShadow={!lite}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-0.6}
        shadow-camera-right={0.6}
        shadow-camera-top={0.6}
        shadow-camera-bottom={-0.4}
        shadow-camera-near={0.5}
        shadow-camera-far={3}
        shadow-bias={-0.0005}
      />
      <Room />
      <group name="part:spectro" position={LAYOUT.spectro.toArray()}>
        <Spectrometer view={view} />
      </group>
      <LampGroup view={view} />
      <FarView axisY={SPECTRO.axisY} />
      <ViewBinder view={view} />
      <CameraRig
        presets={CAMERA_PRESETS}
        fov={FOV}
        preset={() => useRun.getState().camera}
        zoom={() => false}
        pov={throughView}
        povBottom={loupesHeight}
      />
      {!whatIf && <InsetView preset={() => INSET_PRESET} fov={INSET_FOV} />}
      <EyepieceView />
      <LoupeAnchors
        at={(_, out) => {
          vernierAt(out, useRun.getState().vernier);
          return true;
        }}
      />
      <PerfProbe />
      {DEBUG && <LayoutProbe rules={LAYOUT_RULES} />}
    </>
  );
}
