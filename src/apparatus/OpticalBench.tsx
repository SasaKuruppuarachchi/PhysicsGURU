/**
 * The optical bench of sheets 22(i) and 22(ii): a metre rule on the bench (0 cm at x = −0.5 m),
 * a lens in its holder, optical pins in cork bases with coloured tips, a pin hanging from a clamp
 * (pin B of the mirror method), a plane mirror on a stand covering the upper half of the view, the
 * white backing screen and the card for the rough focal length. The pin tips and the lens centre
 * are at AXIS_H above the bench. Geometry only: positions come from the props (the simulation).
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import { COLORS, glass, lambert, vertexColored } from './palette';
import { mergeColored, rodBetween, type ColoredPart } from './geometry';
import { metreScaleTexture } from './textures';

type V3 = [number, number, number];

/** height of the lens centre and the pin tips above the bench, m */
export const AXIS_H = 0.09;
/** the rule's top face, m */
export const RULE_TOP = 0.008;
/** the rule's middle line (z), m */
export const RULE_Z = 0;

/** World x of a mark on the rule, cm. */
export function benchX(cm: number): number {
  return (cm - 50) / 100;
}

/** The metre rule lying flat on the bench, its scale on top (digits only). */
export function BenchRule() {
  const geom = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(1.03, RULE_TOP, 0.04),
          color: COLORS.wood,
          position: [0, RULE_TOP / 2, RULE_Z],
        },
      ]),
    [],
  );
  const scale = useMemo(() => new THREE.MeshLambertMaterial({ map: metreScaleTexture() }), []);
  return (
    <group>
      <mesh geometry={geom} material={vertexColored()} castShadow receiveShadow name="rule" />
      <mesh
        name="rule-scale"
        material={scale}
        position={[0, RULE_TOP + 0.0004, RULE_Z + 0.006]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[1.0 + (2 * 6 * 1.0) / 4096, 0.024]} />
      </mesh>
    </group>
  );
}

/** A holder's foot on the rule with its index mark (a thin dark line at its centre). */
function footParts(w: number, color: string): ColoredPart[] {
  return [
    {
      geometry: new THREE.BoxGeometry(w, 0.012, 0.05),
      color,
      position: [0, RULE_TOP + 0.006, RULE_Z],
    },
    {
      geometry: new THREE.BoxGeometry(0.0012, 0.0006, 0.05),
      color: COLORS.black,
      position: [0, RULE_TOP + 0.0123, RULE_Z],
    },
  ];
}

/** The lens in its holder: a foot, an upright and the lens (convex: thick middle; concave: thin). */
export function LensOnHolder({ kind }: { kind: 'convex' | 'concave' }) {
  const holder = useMemo(
    () =>
      mergeColored([
        ...footParts(0.03, COLORS.black),
        rodBetween([0, RULE_TOP + 0.012, RULE_Z], [0, AXIS_H - 0.026, RULE_Z], 0.003, COLORS.steel),
        {
          geometry: new THREE.TorusGeometry(0.0265, 0.002, 6, 32),
          color: COLORS.steelDark,
          position: [0, AXIS_H, RULE_Z],
          rotation: [0, Math.PI / 2, 0],
        },
      ]),
    [],
  );
  const lens = useMemo(() => {
    const g = new THREE.SphereGeometry(0.026, 24, 12);
    // a convex lens bulges in the middle; a concave one is drawn as a thin disc with a dished face
    g.scale(kind === 'convex' ? 0.16 : 0.08, 1, 1);
    g.rotateY(0);
    return g;
  }, [kind]);
  return (
    <group>
      <mesh geometry={holder} material={vertexColored()} castShadow name="lens-holder" />
      <mesh geometry={lens} material={glass()} position={[0, AXIS_H, RULE_Z]} name="lens" />
    </group>
  );
}

/** a pin's shaft radius and the length of its coloured end, m */
const PIN_R = 0.0007;
const PIN_TIP = 0.011;

/**
 * A pin's shaft from its tip at `tipY`, `len` long, up (hanging) or down (standing): the last
 * centimetre has the `color` of the pin, so its tip (and its image's) is told from the other's.
 */
export function pinShaft(tipY: number, len: number, up: boolean, color: string): ColoredPart[] {
  const s = up ? 1 : -1;
  return [
    rodBetween(
      [0, tipY + s * PIN_TIP, RULE_Z],
      [0, tipY + s * len, RULE_Z],
      PIN_R,
      COLORS.steelDark,
      8,
    ),
    rodBetween([0, tipY + s * 0.0022, RULE_Z], [0, tipY + s * PIN_TIP, RULE_Z], PIN_R, color, 10),
    {
      geometry: new THREE.ConeGeometry(PIN_R, 0.0022, 10),
      color,
      position: [0, tipY + s * 0.0011, RULE_Z],
      rotation: [up ? Math.PI : 0, 0, 0],
    },
  ];
}

/** An optical pin standing in a cork base, its tip at AXIS_H; the pin's end has `tip` colour. */
export function StandingPin({ tip }: { tip: string }) {
  const geom = useMemo(
    () =>
      mergeColored([
        ...footParts(0.024, COLORS.cork),
        ...pinShaft(AXIS_H, AXIS_H - RULE_TOP - 0.012, false, tip),
      ]),
    [tip],
  );
  return <mesh geometry={geom} material={vertexColored()} castShadow name="pin" />;
}

/** Pin B: hanging tip-down from a clamp on a stand, so its tip is at AXIS_H from above. */
export function HangingPin({ tip }: { tip: string }) {
  const geom = useMemo(
    () =>
      mergeColored([
        ...footParts(0.03, COLORS.black),
        rodBetween(
          [0, RULE_TOP + 0.012, RULE_Z - 0.02],
          [0, 0.19, RULE_Z - 0.02],
          0.003,
          COLORS.steel,
        ),
        rodBetween([0, 0.185, RULE_Z - 0.02], [0, 0.185, RULE_Z], 0.0025, COLORS.steelDark),
        ...pinShaft(AXIS_H, 0.18 - AXIS_H, true, tip),
        {
          geometry: new THREE.CylinderGeometry(0.0026, 0.0026, 0.012, 8),
          color: COLORS.black,
          position: [0, 0.183, RULE_Z],
        },
      ]),
    [tip],
  );
  return <mesh geometry={geom} material={vertexColored()} castShadow name="pin-b" />;
}

/** The plane mirror on a stand, facing the eye (−x); its lower edge at AXIS_H. */
export function MirrorStand() {
  const stand = useMemo(
    () =>
      mergeColored([
        ...footParts(0.03, COLORS.black),
        rodBetween(
          [0.004, RULE_TOP + 0.012, RULE_Z - 0.03],
          [0.004, AXIS_H + 0.03, RULE_Z - 0.03],
          0.003,
          COLORS.steel,
        ),
        {
          geometry: new THREE.BoxGeometry(0.006, 0.06, 0.07),
          color: COLORS.black,
          position: [0.004, AXIS_H + 0.03, RULE_Z],
        },
      ]),
    [],
  );
  const face = useMemo(
    () => new THREE.MeshLambertMaterial({ color: '#cfe0ea', emissive: '#3b5566' }),
    [],
  );
  return (
    <group>
      <mesh geometry={stand} material={vertexColored()} castShadow name="mirror-stand" />
      <mesh material={face} position={[0.0005, AXIS_H + 0.0285, RULE_Z]} name="mirror">
        <boxGeometry args={[0.001, 0.057, 0.066]} />
      </mesh>
    </group>
  );
}

/** The white backing screen behind the object pin (so its image is seen clearly). */
export function BackScreen() {
  const geom = useMemo(
    () =>
      mergeColored([
        ...footParts(0.04, COLORS.wood),
        {
          geometry: new THREE.BoxGeometry(0.006, 0.2, 0.22),
          color: COLORS.paper,
          position: [0, RULE_TOP + 0.012 + 0.1, RULE_Z],
        },
      ]),
    [],
  );
  return <mesh geometry={geom} material={vertexColored()} castShadow name="screen" />;
}

/** A white card on a foot (the image of a distant window is caught on it). */
export function CardScreen() {
  const geom = useMemo(
    () =>
      mergeColored([
        ...footParts(0.03, COLORS.wood),
        {
          geometry: new THREE.BoxGeometry(0.003, 0.12, 0.1),
          color: COLORS.white,
          position: [0, AXIS_H, RULE_Z],
        },
      ]),
    [],
  );
  return <mesh geometry={geom} material={vertexColored()} castShadow name="card" />;
}

/** The student's eye, drawn as a ball with an iris, looking along +x. */
export function EyeMarker() {
  const white = useMemo(() => lambert(COLORS.white), []);
  const iris = useMemo(() => lambert('#2d6cdf'), []);
  return (
    <group name="eye">
      <mesh material={white}>
        <sphereGeometry args={[0.012, 16, 10]} />
      </mesh>
      <mesh material={iris} position={[0.0105, 0, 0]} scale={[0.4, 1, 1]}>
        <sphereGeometry args={[0.006, 12, 8]} />
      </mesh>
    </group>
  );
}

export const PIN_COLORS = { object: '#d8362f', search: '#2d6cdf' } as const;
export type { V3 };
