import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { insetFor, presetPose, type CameraPreset, type Inset } from './cameraPresets';
import { applyUserView, attachViewControls, resetUserView, userView } from './viewControls';
import { panelBox, useLabView } from '../engine/labView';

export interface Pose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

/**
 * A view through something: the student's eye behind a lens, a telescope's eyepiece, a loupe over
 * the rule. The camera flies into it from the stage's view (and back out), so the student sees
 * where the view is taken from; once there it follows the pose exactly, so what the camera shows
 * is what that eye would see (parallax included).
 */
export interface Pov extends Pose {
  /** pixels per radian at the middle of the view (a long focal length magnifies) */
  pxPerRad: number;
}

/** The part of the screen the view through something can use, px. */
export interface Region {
  w: number;
  h: number;
  top: number;
}

/** seconds of the flight into or out of a view through something */
const FLY_S = 1.15;
const smooth = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const calm = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** How far the flight is, 0 (the stage's view) … 1 (looking through); read every frame. */
export const povMix = { value: 0 };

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
  pov,
  povTop,
  povBottom,
}: {
  presets: Readonly<Record<string, CameraPreset>>;
  fov: number;
  /** the current preset id (read every frame) */
  preset: () => string;
  /** fill `out` with the reading view and return true, or return false when not zoomed */
  zoom: (out: Pose) => boolean;
  /** fill `out` with the view through something and return true, or return false when not in one */
  pov?: (out: Pov, region: Region) => boolean;
  /** px at the top of the screen covered by HTML (title, inset view) while looking through */
  povTop?: () => number;
  /** px above the stage panel covered by controls while looking through */
  povBottom?: () => number;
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
  const framed = useRef<Inset>({ bottom: 0, right: 0 });
  const tall = useRef({ id: '', sheet: '', f: 0 });
  /** the stage view's own camera place, kept while the camera is elsewhere */
  const at = useRef(new THREE.Vector3());
  const through = useMemo<Pov>(
    () => ({ position: new THREE.Vector3(), target: new THREE.Vector3(), pxPerRad: 1000 }),
    [],
  );
  const aim = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    povMix.value = 0;
  }, []);
  useEffect(
    () =>
      attachViewControls(gl.domElement, () => ({
        camera: camera as THREE.PerspectiveCamera,
        size: get().size,
        inset: framed.current,
        target: look.current,
        enabled: () => !zoomed.current && povMix.value === 0,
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
    // the half-way sheet is as tall as its content: frame the bench above its real height, and
    // let that only grow within a view, so a longer message does not make the camera breathe
    const sheet = useLabView.getState().sheet;
    const inset = insetFor(size.width, size.height, sheet);
    if (inset.bottom > 0 && panelBox.h > 0) {
      const h = Math.min(0.62, Math.max(0.4, panelBox.h / size.height));
      const same = tall.current.id === id && tall.current.sheet === sheet;
      const f = same ? Math.max(tall.current.f, h) : h;
      tall.current = { id, sheet, f };
      inset.bottom = f;
    }
    framed.current = inset;
    const cam = camera as THREE.PerspectiveCamera;
    zoomed.current = zoom(pose);
    if (!zoomed.current) {
      const p = presets[id];
      if (p) presetPose(p, aspect, pose, inset, fov);
      applyUserView(pose);
    }
    const rate = zoomed.current ? 7 : userView.active ? 22 : 3.5;
    const k = first.current ? 1 : 1 - Math.exp(-delta * rate);
    at.current.lerp(pose.position, k);
    look.current.lerp(pose.target, k);

    // the flight into (or out of) a view through something
    const top = povTop?.() ?? 60;
    const under = inset.bottom > 0 ? panelBox.h || size.height * inset.bottom : 0;
    const bottom = size.height - under - (povBottom?.() ?? 0);
    const region = { w: size.width * (1 - inset.right), h: Math.max(60, bottom - top), top };
    const on = pov?.(through, region) ?? false;
    const step = calm() ? 1 : Math.min(delta, 0.05) / FLY_S;
    povMix.value = Math.min(1, Math.max(0, povMix.value + (on ? step : -step)));
    first.current = false;
    const e = smooth(povMix.value);

    const offX = (inset.right * size.width) / 2;
    const offY = THREE.MathUtils.lerp(
      (inset.bottom * size.height) / 2,
      size.height / 2 - (top + region.h / 2),
      e,
    );
    // focal length in px, eased by ratio so the magnification grows evenly
    const px0 = size.height / 2 / Math.tan(((fov / 2) * Math.PI) / 180);
    const px = px0 * Math.pow(through.pxPerRad / px0, e);
    const f = e === 0 ? fov : (2 * Math.atan(size.height / 2 / px) * 180) / Math.PI;
    if (
      !cam.view ||
      cam.fov !== f ||
      cam.view.offsetX !== offX ||
      cam.view.offsetY !== offY ||
      cam.view.fullWidth !== size.width ||
      cam.view.fullHeight !== size.height
    ) {
      cam.fov = f;
      cam.setViewOffset(size.width, size.height, offX, offY, size.width, size.height);
    }
    camera.position.lerpVectors(at.current, through.position, e);
    aim.lerpVectors(look.current, through.target, e);
    camera.lookAt(aim);
  });
  return null;
}
