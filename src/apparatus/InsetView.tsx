/**
 * A second live 3D view of the same scene, drawn into an HTML frame over the canvas: the whole
 * apparatus stays in sight (and moves) while the main view looks through the lens, the telescope
 * or at the scale. The frame is an ordinary element (its place and size are CSS); the canvas
 * draws under it. While mounted in the scene, this component does the drawing of every frame.
 *
 * Layers: 0 = seen in both views, LAYER_BENCH = only the bench seen from outside (the drawn eye,
 * the rays), LAYER_THROUGH = only what is seen by looking through.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { povMix } from './CameraRig';
import { insetFor, presetPose, type CameraPreset } from './cameraPresets';
import { panelBox } from '../engine/labView';

export const LAYER_BENCH = 1;
export const LAYER_THROUGH = 2;

/** the frame element on screen (null: no inset view now) */
export const insetFrame: { el: HTMLElement | null } = { el: null };

/** The bottom of the frame, px from the top of the screen (below the title when there is none). */
export function insetBottom(): number {
  const el = insetFrame.el;
  return el ? el.getBoundingClientRect().bottom + 2 : 60;
}

export function InsetView({ preset, fov }: { preset: () => CameraPreset; fov: number }) {
  const cam = useMemo(() => {
    const c = new THREE.PerspectiveCamera(fov, 1, 0.05, 12);
    c.layers.enable(LAYER_BENCH);
    return c;
  }, [fov]);
  const pose = useMemo(() => ({ position: new THREE.Vector3(), target: new THREE.Vector3() }), []);
  useFrame(({ gl, scene, camera, size }) => {
    // count both views as one frame (performance probe)
    gl.info.autoReset = false;
    gl.info.reset();
    const inside = povMix.value > 0.9;
    camera.layers.set(0);
    camera.layers.enable(inside ? LAYER_THROUGH : LAYER_BENCH);
    // looking through: the part under the stage panel is not drawn (it saves most of the fill)
    const portrait = insetFor(size.width, size.height).bottom > 0;
    if (povMix.value === 1 && portrait && panelBox.h > 28) {
      const under = panelBox.h - 28;
      gl.setScissor(0, under, size.width, size.height - under);
      gl.setScissorTest(true);
    }
    gl.render(scene, camera);
    gl.setScissorTest(false);
    const el = insetFrame.el;
    if (!el) return;
    const box = gl.domElement.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return;
    const y = size.height - (r.bottom - box.top);
    cam.aspect = r.width / r.height;
    cam.updateProjectionMatrix();
    presetPose(preset(), cam.aspect, pose, undefined, fov);
    cam.position.copy(pose.position);
    cam.lookAt(pose.target);
    const shadows = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false;
    gl.setViewport(r.left - box.left, y, r.width, r.height);
    gl.setScissor(r.left - box.left, y, r.width, r.height);
    gl.setScissorTest(true);
    gl.render(scene, cam);
    gl.setScissorTest(false);
    gl.setViewport(0, 0, size.width, size.height);
    gl.shadowMap.autoUpdate = shadows;
  }, 1);
  return null;
}
