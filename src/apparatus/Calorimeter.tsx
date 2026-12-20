import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { CalorimeterView } from './views';
import { COLORS, ghostLine, lambert, water } from './palette';
import { applyCut, createCut } from './cutaway';
import { frostTexture, polishedEnvTexture, wireMeshTexture } from './textures';
import { Highlight } from './Highlight';
import { PARAMS } from '../sim/params';

/**
 * The stirrer rod is turned 65° about the calorimeter axis, towards the back: at −x it stood right
 * under the heater's chute outlet and went through the chute (unit test: tests/unit/layout).
 */
const STIRRER_TURN = (65 * Math.PI) / 180;

export const CAL = {
  innerRadius: PARAMS.calorimeterInnerDiameter / 2,
  innerHeight: PARAMS.calorimeterInnerHeight,
  wall: 0.0015,
  bottom: 0.002,
  /** stirrer rod position (local x, z) and thermometer x offset (local) */
  stirrerX: -0.017 * Math.cos(STIRRER_TURN),
  stirrerZ: -0.017 * Math.sin(STIRRER_TURN),
  thermoX: 0.013,
};
/** how far the lid rides up the stems when it is lifted, m */
const LID_LIFT = 0.09;

/** how much of the room a polished wall reflects (0 none … 1 a mirror) */
const POLISH_REFLECTIVITY = 0.45;

export const CAL_HEIGHT = CAL.innerHeight + CAL.bottom;

const waterGeom = new THREE.CylinderGeometry(1, 1, 1, 28).translate(0, 0.5, 0);

/**
 * Polished copper calorimeter with stirrer and lid. Origin = centre of the outside bottom.
 * Parts: calorimeter_body, calorimeter_water, calorimeter_lid, calorimeter_stirrer.
 */
export function Calorimeter({
  view,
  lidRest = [0.075, -0.1, 0.085],
  axisZ = 0,
  gauzeStirrer = false,
  polished = false,
  lid: withLid = true,
  stirrer: withStirrer = true,
  tint,
}: {
  view: CalorimeterView;
  /** colour of the contents now, read every frame (sheet 27: water, then coconut oil) */
  tint?: () => string;
  /** a shiny polished wall (sheet 30: the dew film shows as a dull patch on it) */
  polished?: boolean;
  /** draw the lid / the stirrer (sheet 30's reference calorimeter has neither, and no lid is used) */
  lid?: boolean;
  stirrer?: boolean;
  /** a wire-gauze disc instead of the ring (sheet 28: it holds the ice under the water) */
  gauzeStirrer?: boolean;
  /** where the lid lies when set aside (local coordinates, on the bench) */
  lidRest?: [number, number, number];
  /** world z of the calorimeter axis (for the cross-section plane) */
  axisZ?: number;
}) {
  const waterRef = useRef<THREE.Mesh>(null);
  const lid = useRef<THREE.Group>(null);
  const stirrer = useRef<THREE.Group>(null);
  const ghost = useRef<THREE.Mesh>(null);
  const r = CAL.innerRadius + CAL.wall;
  const bodyMat = useMemo(
    () =>
      polished
        ? new THREE.MeshPhongMaterial({
            color: COLORS.copper,
            side: THREE.DoubleSide,
            emissive: '#3a1a08',
            specular: '#ffe2c4',
            shininess: 90,
            envMap: polishedEnvTexture(),
            combine: THREE.MixOperation,
            reflectivity: POLISH_REFLECTIVITY,
          })
        : new THREE.MeshLambertMaterial({
            color: COLORS.copper,
            side: THREE.DoubleSide,
            emissive: '#3a1a08',
          }),
    [polished],
  );
  // own materials: the cross-section clips only the calorimeter; the marker fades in and out
  const cut = useMemo(() => createCut(axisZ), [axisZ]);
  const mats = useMemo(() => {
    const w = water().clone();
    w.side = THREE.DoubleSide;
    const rim = lambert(COLORS.copperDark).clone();
    const ghostMat = ghostLine().clone();
    const lidMat = lambert(COLORS.black).clone();
    const dew = new THREE.MeshLambertMaterial({
      color: '#f4fbff',
      map: frostTexture(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const gauze = new THREE.MeshLambertMaterial({
      map: wireMeshTexture(),
      transparent: true,
      alphaTest: 0.3,
      side: THREE.DoubleSide,
    });
    return {
      water: w,
      rim,
      lid: lidMat,
      ghost: ghostMat,
      ghostOpacity: ghostMat.opacity,
      dew,
      gauze,
    };
  }, []);
  const dewRef = useRef<THREE.Mesh>(null);
  const ghostFade = useRef({ a: 0, level: 0 });

  useFrame((_, delta) => {
    applyCut(cut, view.cutaway, [bodyMat, mats.water, mats.rim, mats.lid, mats.dew]);
    if (tint) mats.water.color.set(tint());
    // dew: a misty film on the outer wall (the panel also says so in words)
    // a thin film first only dulls the shine; the misty frost shows once the film is heavy
    const d = Math.min(1, Math.max(0, view.dew));
    const frost = polished ? Math.min(1, Math.max(0, (d - 0.45) / 0.55)) ** 1.5 : d;
    mats.dew.opacity = (polished ? 0.7 : 0.55) * frost;
    if (dewRef.current) dewRef.current.visible = frost > 0.01;
    // the film dulls the shine: the reflection fades as the dew grows
    if (bodyMat instanceof THREE.MeshPhongMaterial)
      bodyMat.reflectivity = POLISH_REFLECTIVITY * (1 - 0.75 * Math.min(1, Math.max(0, view.dew)));
    const w = waterRef.current;
    if (w) {
      const h = Math.max(0, Math.min(CAL.innerHeight + 0.004, view.waterLevel));
      w.visible = h > 0.0005;
      w.scale.set(CAL.innerRadius * 0.995, Math.max(h, 0.0001), CAL.innerRadius * 0.995);
    }
    const l = lid.current;
    if (l) {
      const o = view.lidOpen;
      const a = Math.min(1, Math.max(0, view.lidAside));
      // lifted straight up along the thermometer and stirrer stems that pass through it (a piece
      // or the sample goes in under it), blended towards lying flat on the bench (pouring water)
      const oy = CAL_HEIGHT + 0.0015 + LID_LIFT * Math.sin(Math.min(1, o) * Math.PI * 0.5);
      l.position.set(
        lidRest[0] * a,
        oy + (lidRest[1] - oy) * a + 0.06 * Math.sin(Math.PI * a),
        lidRest[2] * a,
      );
      l.rotation.z = 0;
    }
    const s = stirrer.current;
    if (s) s.position.y = view.stirOffset;
    const g = ghost.current;
    if (g) {
      const f = ghostFade.current;
      if (view.ghostLevel !== null) f.level = view.ghostLevel;
      const target = view.ghostLevel !== null ? 1 : 0;
      f.a += (target - f.a) * (1 - Math.exp(-delta * 4)); // ≈ 0.5 s fade
      if (Math.abs(target - f.a) < 0.01) f.a = target;
      g.visible = f.a > 0.01;
      g.position.y = CAL.bottom + f.level;
      mats.ghost.opacity = mats.ghostOpacity * f.a;
    }
  });

  return (
    <group>
      <group name="calorimeter_body">
        <mesh position={[0, CAL_HEIGHT / 2, 0]} material={bodyMat} castShadow>
          <cylinderGeometry args={[r, r, CAL_HEIGHT, 28, 1, true]} />
        </mesh>
        <mesh position={[0, CAL.bottom / 2, 0]} material={bodyMat}>
          <cylinderGeometry args={[r, r, CAL.bottom, 28]} />
        </mesh>
        <mesh position={[0, CAL_HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.rim}>
          <torusGeometry args={[r, 0.0018, 6, 28]} />
        </mesh>
        <mesh
          ref={dewRef}
          name="calorimeter_dew"
          position={[0, CAL_HEIGHT / 2, 0]}
          material={mats.dew}
          visible={false}
          renderOrder={3}
          userData={{ noCollide: true }}
        >
          <cylinderGeometry args={[r + 0.0006, r + 0.0006, CAL_HEIGHT * 0.98, 28, 1, true]} />
        </mesh>
      </group>
      <mesh
        name="calorimeter_water"
        ref={waterRef}
        geometry={waterGeom}
        material={mats.water}
        position={[0, CAL.bottom, 0]}
        renderOrder={1}
      />
      <mesh
        ref={ghost}
        material={mats.ghost}
        rotation={[Math.PI / 2, 0, 0]}
        renderOrder={6}
        visible={false}
      >
        <torusGeometry args={[r + 0.001, 0.0009, 4, 32]} />
      </mesh>
      <group name="calorimeter_stirrer" ref={stirrer} visible={withStirrer}>
        <mesh position={[CAL.stirrerX, 0.075, CAL.stirrerZ]} material={lambert(COLORS.copperDark)}>
          <cylinderGeometry args={[0.0014, 0.0014, 0.13, 6]} />
        </mesh>
        <mesh
          position={[0, 0.008, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={lambert(COLORS.copperDark)}
        >
          <torusGeometry args={[CAL.innerRadius * 0.78, 0.0014, 4, 24]} />
        </mesh>
        {gauzeStirrer && (
          <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.gauze}>
            <circleGeometry args={[CAL.innerRadius * 0.78, 24]} />
          </mesh>
        )}
        <mesh position={[CAL.stirrerX, 0.141, CAL.stirrerZ]} material={lambert(COLORS.black)}>
          <sphereGeometry args={[0.004, 8, 6]} />
        </mesh>
      </group>
      <group
        name="calorimeter_lid"
        ref={lid}
        position={[0, CAL_HEIGHT + 0.0015, 0]}
        visible={withLid}
      >
        <mesh material={mats.lid} castShadow>
          <cylinderGeometry args={[r + 0.003, r + 0.003, 0.003, 28]} />
        </mesh>
        <mesh position={[0.0, 0.004, -0.012]} material={mats.lid}>
          <boxGeometry args={[0.012, 0.005, 0.006]} />
        </mesh>
      </group>
      <Highlight
        view={view}
        position={[0, CAL_HEIGHT / 2, 0]}
        size={[0.085, CAL_HEIGHT + 0.02, 0.085]}
      />
    </group>
  );
}
