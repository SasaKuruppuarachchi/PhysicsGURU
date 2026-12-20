/**
 * The 3D bench of sheets 21(i)/(ii): the spectrometer and the sodium lamp. Rendering reads the
 * simulation and the run store; it owns no physics. The beams out of the prism are drawn as a
 * ray diagram in practice; in the exam only the beam into the prism shows (find the images with
 * the telescope).
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import {
  SodiumLamp,
  Spectrometer,
  SPECTRO,
  createSpectroView,
  type SpectroView,
} from '../../../apparatus/Spectrometer';
import { SCREW_AT, SCREWS } from '../../../sim/spectrometer';
import { CameraRig } from '../../../apparatus/CameraRig';
import { PerfProbe } from '../../../engine/PerfProbe';
import { LayoutProbe } from '../../../apparatus/LayoutProbe';
import { DEBUG } from '../../../app/debug';
import { useRun } from '../run';
import { useGame } from '../game';
import { CAMERA_PRESETS, FOV } from './cameras';
import { LAYOUT, LAYOUT_RULES } from './layout';

/** Copies the simulation into the apparatus view every frame. */
function ViewBinder({ view }: { view: SpectroView }) {
  useFrame(() => {
    const b = useRun.getState().spectro;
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
    const exam = useGame.getState().mode === 'exam';
    view.beams = exam
      ? []
      : b
          .images()
          .map((i) => i.at)
          .slice(0, 3);
    view.slit = s.slit;
  }, -1);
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
      <ViewBinder view={view} />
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
