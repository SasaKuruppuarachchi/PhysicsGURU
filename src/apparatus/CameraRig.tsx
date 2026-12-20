import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { insetFor, presetPose, type CameraPreset } from './cameraPresets';
import { applyUserView, attachViewControls, resetUserView, userView } from './viewControls';
import { useLabView } from '../engine/labView';

export interface Pose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

/**
 * Smoothly moves the camera to the stage's preset, or to a close reading view, with the
 * look-around gestures (drag / pinch / wheel) on top of the preset. The subject stays in the part
 * of the screen that the stage panel does not cover.
 */
export function CameraRig({
  presets,
  fov,
  preset,
  zoom,
}: {
  presets: Readonly<Record<string, CameraPreset>>;
  fov: number;
  /** the current preset id (read every frame) */
  preset: () => string;
  /** fill `out` with the reading view and return true, or return false when not zoomed */
  zoom: (out: Pose) => boolean;
}) {
  const { camera, size, gl, get } = useThree();
  const pose = useMemo<Pose>(
    () => ({ position: new THREE.Vector3(), target: new THREE.Vector3() }),
    [],
  );
  const look = useRef(new THREE.Vector3(0, 0.15, 0));
  const first = useRef(true);
  const lastPreset = useRef<string | null>(null);
  const zoomed = useRef(false);
  useEffect(
    () =>
      attachViewControls(gl.domElement, () => ({
        camera: camera as THREE.PerspectiveCamera,
        size: get().size,
        inset: insetFor(get().size.width, get().size.height, useLabView.getState().sheet),
        target: look.current,
        enabled: () => !zoomed.current,
        onChange: (changed) => useLabView.setState({ viewChanged: changed }),
      })),
    [gl, camera, get],
  );
  useFrame((_, delta) => {
    const id = preset();
    // a new stage view starts from its curated preset
    if (id !== lastPreset.current) {
      if (lastPreset.current !== null && useLabView.getState().viewChanged) {
        resetUserView();
        useLabView.setState({ viewChanged: false });
      }
      lastPreset.current = id;
    }
    const aspect = size.width / Math.max(1, size.height);
    const inset = insetFor(size.width, size.height, useLabView.getState().sheet);
    const cam = camera as THREE.PerspectiveCamera;
    const offX = (inset.right * size.width) / 2;
    const offY = (inset.bottom * size.height) / 2;
    if (
      !cam.view ||
      cam.view.offsetX !== offX ||
      cam.view.offsetY !== offY ||
      cam.view.fullWidth !== size.width ||
      cam.view.fullHeight !== size.height
    ) {
      cam.setViewOffset(size.width, size.height, offX, offY, size.width, size.height);
    }
    zoomed.current = zoom(pose);
    if (!zoomed.current) {
      const p = presets[id];
      if (p) presetPose(p, aspect, pose, inset, fov);
      applyUserView(pose);
    }
    const rate = zoomed.current ? 7 : userView.active ? 22 : 3.5;
    const k = first.current ? 1 : 1 - Math.exp(-delta * rate);
    first.current = false;
    camera.position.lerp(pose.position, k);
    look.current.lerp(pose.target, k);
    camera.lookAt(look.current);
  });
  return null;
}
