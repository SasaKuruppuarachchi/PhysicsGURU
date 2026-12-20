/**
 * A desk fan (sheet 30: no fans or draughts on the calorimeters) and the glass sheet that keeps
 * the student's breath off the walls (NIE 2017 no. 29). Origin: centre of the base on the bench.
 * The fan faces −x; its blades spin while `isOn()` is true.
 */
import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLORS, glass, lambert } from './palette';

export const FAN = { height: 0.2, radius: 0.07 };

export function DeskFan({
  isOn,
  level,
}: {
  isOn: () => boolean;
  /** blade speed as a share of full speed (sheet 27's speed switch); full when not given */
  level?: () => number;
}) {
  const blades = useRef<THREE.Group>(null);
  const speed = useRef(0);
  useFrame((_, delta) => {
    const target = isOn() ? 18 * (level ? level() : 1) : 0;
    speed.current += (target - speed.current) * Math.min(1, delta * 1.5);
    if (blades.current) blades.current.rotation.x += speed.current * delta;
  });
  const H = FAN.height;
  return (
    <group>
      <mesh name="fan_base" position={[0, 0.008, 0]} material={lambert(COLORS.black)} castShadow>
        <cylinderGeometry args={[0.055, 0.06, 0.016, 20]} />
      </mesh>
      <mesh position={[0, H / 2, 0]} material={lambert(COLORS.steelDark)}>
        <cylinderGeometry args={[0.006, 0.006, H, 8]} />
      </mesh>
      <group position={[0, H, 0]}>
        <mesh
          rotation={[0, 0, Math.PI / 2]}
          position={[0.02, 0, 0]}
          material={lambert(COLORS.black)}
        >
          <cylinderGeometry args={[0.022, 0.026, 0.05, 14]} />
        </mesh>
        <group ref={blades} name="fan_blades" position={[-0.012, 0, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh
              key={i}
              rotation={[(i * 2 * Math.PI) / 3, 0, 0]}
              position={[0, 0, 0]}
              material={lambert('#7fb7d9')}
            >
              <boxGeometry args={[0.004, FAN.radius * 0.85, 0.03]} />
            </mesh>
          ))}
        </group>
        {/* guard */}
        <mesh
          position={[-0.02, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
          material={lambert(COLORS.steel)}
        >
          <torusGeometry args={[FAN.radius, 0.0025, 6, 32]} />
        </mesh>
        <mesh
          position={[-0.004, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
          material={lambert(COLORS.steel)}
        >
          <torusGeometry args={[FAN.radius, 0.0025, 6, 32]} />
        </mesh>
      </group>
    </group>
  );
}

/** A glass sheet standing in two wooden feet. Origin: centre of its bottom edge on the bench. */
export const GLASS_SHEET = { w: 0.24, h: 0.15, t: 0.003 };

export function GlassSheet() {
  const { w, h, t } = GLASS_SHEET;
  return (
    <group>
      <mesh name="screen_glass" position={[0, h / 2 + 0.004, 0]} material={glass()} renderOrder={4}>
        <boxGeometry args={[w, h, t]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * (w / 2 - 0.02), 0.007, 0]}
          material={lambert(COLORS.wood)}
          castShadow
        >
          <boxGeometry args={[0.03, 0.014, 0.03]} />
        </mesh>
      ))}
    </group>
  );
}
