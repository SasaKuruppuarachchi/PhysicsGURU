import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  applyUserView,
  isUserViewChanged,
  LIMITS,
  resetUserView,
  type UserView,
} from '../../src/apparatus/viewControls';

const view = (): UserView => ({
  yaw: 0,
  pitch: 0,
  zoom: 1,
  pan: new THREE.Vector3(),
  active: false,
});
const pose = () => ({
  position: new THREE.Vector3(0, 0.4, 1),
  target: new THREE.Vector3(0, 0.15, 0),
});

describe('look-around view offset', () => {
  it('no offset leaves the preset pose unchanged', () => {
    const p = pose();
    applyUserView(p, view());
    expect(p.position.distanceTo(new THREE.Vector3(0, 0.4, 1))).toBeLessThan(1e-9);
  });
  it('orbit keeps the distance; zoom scales it; both are clamped', () => {
    const v = view();
    v.yaw = 0.5;
    const p = pose();
    const d0 = p.position.distanceTo(p.target);
    applyUserView(p, v);
    expect(p.position.distanceTo(p.target)).toBeCloseTo(d0, 9);
    v.zoom = 99;
    v.yaw = 9;
    const q = pose();
    applyUserView(q, v);
    expect(v.zoom).toBe(LIMITS.zoomMax);
    expect(v.yaw).toBe(LIMITS.yaw);
    expect(q.position.distanceTo(q.target)).toBeCloseTo(d0 * LIMITS.zoomMax, 9);
  });
  it('never looks from below the bench or straight down past the limit', () => {
    const v = view();
    v.pitch = -5; // drag far down
    const p = pose();
    applyUserView(p, v);
    const phi = new THREE.Spherical().setFromVector3(p.position.clone().sub(p.target)).phi;
    expect(phi).toBeCloseTo(LIMITS.phiMax, 9);
  });
  it('pan stays inside the bench box, and reset clears everything', () => {
    const v = view();
    v.pan.set(5, 5, 5);
    const p = pose();
    applyUserView(p, v);
    expect(LIMITS.box.containsPoint(p.target)).toBe(true);
    expect(isUserViewChanged(v)).toBe(true);
    resetUserView(v);
    expect(isUserViewChanged(v)).toBe(false);
  });
});
