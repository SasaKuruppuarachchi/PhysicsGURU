import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { isRendered, onlyRendered } from '../../src/apparatus/pickFilter';

describe('pick filter', () => {
  it('drops hits on hidden meshes and on meshes inside hidden groups', () => {
    const shown = new THREE.Mesh();
    const hidden = new THREE.Mesh();
    hidden.visible = false;
    const group = new THREE.Group();
    group.visible = false;
    const inHidden = new THREE.Mesh();
    group.add(inHidden);
    const hit = (object: THREE.Object3D) => ({ object, distance: 1, point: new THREE.Vector3() });
    expect(isRendered(shown)).toBe(true);
    expect(isRendered(inHidden)).toBe(false);
    expect(onlyRendered([hit(hidden), hit(inHidden), hit(shown)]).map((h) => h.object)).toEqual([
      shown,
    ]);
  });
});
