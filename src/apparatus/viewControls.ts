/**
 * Look-around camera controls layered on top of the stage's camera preset (shared by all
 * experiments). The preset stays the "home" view; the student adds an offset:
 *
 *   drag (1 finger / left mouse)          orbit around the target
 *   right-drag, Shift+drag, 2-finger move pan
 *   wheel, pinch                          zoom towards the pointer
 *   double-click / double-tap, ⟲ button   back to the stage's view
 *
 * Pan and zoom speeds are scaled to the part of the canvas the 3D view actually shows (the stage
 * panel covers the rest), so a drag moves the scene with the finger at any window size.
 * Dragging an apparatus (set-up stage) claims the pointer first; the camera then stays still.
 */
import * as THREE from 'three';

export interface UserView {
  yaw: number;
  /** + looks more from above */
  pitch: number;
  /** distance multiplier (< 1 = closer) */
  zoom: number;
  pan: THREE.Vector3;
  /** a gesture is in progress (camera follows tightly) */
  active: boolean;
}

export const userView: UserView = {
  yaw: 0,
  pitch: 0,
  zoom: 1,
  pan: new THREE.Vector3(),
  active: false,
};

export const LIMITS = {
  yaw: 1.2,
  /** polar angle from straight above, radians */
  phiMin: 0.12,
  phiMax: 1.5,
  zoomMin: 0.25,
  zoomMax: 2.4,
  /** world box the look-at point must stay in (metres) */
  box: new THREE.Box3(new THREE.Vector3(-0.65, -0.02, -0.35), new THREE.Vector3(0.65, 0.6, 0.45)),
};

/** Set by an apparatus drag handler (pointer down on a movable item) so the camera ignores it. */
export const pointerClaim = { active: false };

export function isUserViewChanged(v = userView): boolean {
  return v.yaw !== 0 || v.pitch !== 0 || v.zoom !== 1 || v.pan.lengthSq() > 0;
}

/** has onChange(true) been sent since the last reset? */
const notified = { value: false };

export function resetUserView(v = userView): void {
  notified.value = false;
  v.yaw = 0;
  v.pitch = 0;
  v.zoom = 1;
  v.pan.set(0, 0, 0);
}

const sph = new THREE.Spherical();
const off = new THREE.Vector3();

/** Apply the student's offset to a preset pose (in place). Clamps the offset to the limits. */
export function applyUserView(
  pose: { position: THREE.Vector3; target: THREE.Vector3 },
  v = userView,
): void {
  v.yaw = THREE.MathUtils.clamp(v.yaw, -LIMITS.yaw, LIMITS.yaw);
  v.zoom = THREE.MathUtils.clamp(v.zoom, LIMITS.zoomMin, LIMITS.zoomMax);
  off.subVectors(pose.position, pose.target);
  sph.setFromVector3(off);
  const phi0 = sph.phi;
  sph.theta += v.yaw;
  sph.phi = THREE.MathUtils.clamp(phi0 - v.pitch, LIMITS.phiMin, LIMITS.phiMax);
  v.pitch = phi0 - sph.phi;
  sph.radius *= v.zoom;
  const t = pose.target.clone().add(v.pan);
  LIMITS.box.clampPoint(t, t);
  v.pan.subVectors(t, pose.target);
  pose.target.copy(t);
  pose.position.setFromSpherical(sph).add(t);
}

export interface ControlsContext {
  camera: THREE.PerspectiveCamera;
  /** canvas size in CSS px */
  size: { width: number; height: number };
  /** share of the canvas covered by the stage panel */
  inset: { bottom: number; right: number };
  /** current look-at point (what the camera is aiming at now) */
  target: THREE.Vector3;
  enabled: () => boolean;
  /** called once when the view first differs from the preset (and on reset) */
  onChange: (changed: boolean) => void;
}

/** World units per CSS pixel at the look-at distance, using the visible part of the canvas. */
function worldPerPixel(c: ControlsContext): number {
  const dist = c.camera.position.distanceTo(c.target);
  const visibleH = c.size.height; // view offset keeps the vertical scale of the full canvas
  return (2 * dist * Math.tan(THREE.MathUtils.degToRad(c.camera.fov / 2))) / visibleH;
}

/** Attach the gestures to the canvas; returns a cleanup function. */
export function attachViewControls(el: HTMLElement, getCtx: () => ControlsContext): () => void {
  const pts = new Map<number, { x: number; y: number }>();
  let mode: 'none' | 'orbit' | 'pan' = 'none';
  let travelled = 0;
  let pinch = 0;
  let lastMid = { x: 0, y: 0 };
  let lastTap = 0;
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();

  const changed = (c: ControlsContext) => {
    if (!notified.value) {
      notified.value = true;
      c.onChange(true);
    }
  };

  const pan = (c: ControlsContext, dx: number, dy: number) => {
    const k = worldPerPixel(c);
    c.camera.matrixWorld.extractBasis(right, up, new THREE.Vector3());
    userView.pan.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
    changed(c);
  };

  const zoomAt = (c: ControlsContext, factor: number, clientX: number, clientY: number) => {
    const before = userView.zoom;
    const after = THREE.MathUtils.clamp(before * factor, LIMITS.zoomMin, LIMITS.zoomMax);
    if (after === before) return;
    // Keep the point under the pointer where it is: move the target towards it.
    const r = el.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, c.camera);
    plane.setFromNormalAndCoplanarPoint(
      c.camera.getWorldDirection(new THREE.Vector3()).negate(),
      c.target,
    );
    if (ray.ray.intersectPlane(plane, hit)) {
      userView.pan.addScaledVector(hit.sub(c.target), 1 - after / before);
    }
    userView.zoom = after;
    changed(c);
  };

  const onDown = (e: PointerEvent) => {
    const c = getCtx();
    if (!c.enabled()) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    travelled = 0;
    mode = e.button === 2 || e.shiftKey ? 'pan' : 'orbit';
    if (pts.size === 2) {
      const [a, b] = [...pts.values()] as [{ x: number; y: number }, { x: number; y: number }];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
      lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
  };

  const onMove = (e: PointerEvent) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const c = getCtx();
    if (pointerClaim.active || !c.enabled()) {
      p.x = e.clientX;
      p.y = e.clientY;
      return;
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    travelled += Math.abs(dx) + Math.abs(dy);
    if (travelled < 6) return; // still a tap
    if (!userView.active) {
      userView.active = true;
      el.setPointerCapture?.(e.pointerId);
    }
    if (pts.size >= 2) {
      const [a, b] = [...pts.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (pinch > 0 && d > 0) zoomAt(c, pinch / d, mid.x, mid.y);
      pan(c, (mid.x - lastMid.x) / 2, (mid.y - lastMid.y) / 2); // each finger reports half
      pinch = d;
      lastMid = mid;
      return;
    }
    if (mode === 'pan') return pan(c, dx, dy);
    const visibleW = c.size.width * (1 - c.inset.right);
    const visibleH = c.size.height * (1 - c.inset.bottom);
    userView.yaw -= (dx / Math.max(200, visibleW)) * Math.PI;
    userView.pitch += (dy / Math.max(200, visibleH)) * (Math.PI / 2);
    changed(c);
  };

  const onUp = (e: PointerEvent) => {
    if (!pts.delete(e.pointerId)) return;
    if (pts.size === 0) {
      userView.active = false;
      pointerClaim.active = false;
      mode = 'none';
      // double-tap (touch) resets; mouse uses dblclick
      if (e.pointerType !== 'mouse' && travelled < 6) {
        const now = performance.now();
        if (now - lastTap < 320) reset();
        lastTap = now;
      }
    }
    pinch = 0;
  };

  const onWheel = (e: WheelEvent) => {
    const c = getCtx();
    if (!c.enabled()) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    zoomAt(c, Math.exp(e.deltaY * unit * 0.0015), e.clientX, e.clientY);
  };

  const reset = () => {
    resetUserView();
    getCtx().onChange(false);
  };
  const onDbl = () => {
    if (getCtx().enabled()) reset();
  };
  const onMenu = (e: Event) => e.preventDefault();

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('dblclick', onDbl);
  el.addEventListener('contextmenu', onMenu);
  return () => {
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onUp);
    el.removeEventListener('wheel', onWheel);
    el.removeEventListener('dblclick', onDbl);
    el.removeEventListener('contextmenu', onMenu);
  };
}
