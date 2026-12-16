import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLORS } from './palette';

const mat = new THREE.MeshBasicMaterial({
  color: COLORS.highlight,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});
const geom = new THREE.BoxGeometry(1, 1, 1);

/** Pulsing translucent box: "tap here" affordance. Information is also given in text (HUD). */
export function Highlight(props: {
  view: { highlight: boolean };
  position: [number, number, number];
  size: [number, number, number];
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    m.visible = props.view.highlight;
    if (m.visible) {
      const s = 1 + 0.04 * Math.sin(clock.elapsedTime * 5);
      m.scale.set(props.size[0] * s, props.size[1] * s, props.size[2] * s);
    }
  });
  return (
    <mesh
      ref={ref}
      geometry={geom}
      material={mat}
      position={props.position}
      // sized from the start: a hidden unit cube (1 m) would still be hit by taps
      scale={props.size}
      renderOrder={5}
      visible={false}
    />
  );
}
