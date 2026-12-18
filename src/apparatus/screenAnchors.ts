/**
 * HTML elements that follow points of the 3D scene (eye buttons beside a part, labels): the
 * element lives outside the WebGL canvas (all words are HTML), and `useScreenAnchors` moves it
 * every frame to the projected point, without a React re-render. Hidden when off screen.
 */
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export type AnchorElements<K extends string> = Partial<Record<K, HTMLElement | null>>;

/** Inside the Canvas: place each element of `els` at its anchor's screen position. */
export function useScreenAnchors<K extends string>(
  anchors: Readonly<Record<K, THREE.Vector3>>,
  els: AnchorElements<K>,
): void {
  const { camera, size } = useThree();
  const v = new THREE.Vector3();
  useFrame(() => {
    for (const k of Object.keys(anchors) as K[]) {
      const el = els[k];
      if (!el) continue;
      v.copy(anchors[k]).project(camera);
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      const off = v.z > 1 || x < 0 || x > size.width || y < 0 || y > size.height;
      el.style.visibility = off ? 'hidden' : 'visible';
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    }
  });
}
