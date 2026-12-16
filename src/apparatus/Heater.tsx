import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { HeaterView } from './views';
import { COLORS, lambert, vertexColored, water } from './palette';
import { applyCut, createCut } from './cutaway';
import { mergeColored } from './geometry';
import { Highlight } from './Highlight';

export const HEATER = {
  radius: 0.06,
  height: 0.22,
  /** where the sample tube meets the chute, local */
  chuteStart: new THREE.Vector3(0, 0.1, 0),
  chuteAngle: (25 * Math.PI) / 180,
  chuteLength: 0.28,
  /** top cork, where the steam thermometer enters (local) */
  corkY: 0.228,
  /** bulb of the steam thermometer sits among the pieces (local y) */
  thermoBulbY: 0.115,
  /** sample tube inside the steam jacket (seen in the cross-section) */
  tubeRadius: 0.02,
  /** jacket water depth (local y of its surface) */
  waterTop: 0.062,
  vent: new THREE.Vector3(0.032, 0.25, 0),
};

/** Chute outlet in heater-local coordinates. */
export function chuteOutlet(): THREE.Vector3 {
  const d = new THREE.Vector3(Math.cos(HEATER.chuteAngle), -Math.sin(HEATER.chuteAngle), 0);
  return HEATER.chuteStart.clone().addScaledVector(d, HEATER.chuteLength);
}

/**
 * Nicholson (steam) heater with a sample tube that ends in a chute closed by a stopper.
 * Origin = centre of the base. Parts: heater_body, heater_chute, heater_stopper, heater_vent.
 */
export function Heater({ view, axisZ = 0 }: { view: HeaterView; axisZ?: number }) {
  const stopper = useRef<THREE.Group>(null);
  const inside = useRef<THREE.Group>(null);
  // own materials, so the cross-section clips only this heater
  const cut = useMemo(() => createCut(axisZ), [axisZ]);
  const mats = useMemo(() => {
    const body = vertexColored().clone();
    body.side = THREE.DoubleSide;
    const tube = new THREE.MeshLambertMaterial({ color: COLORS.steel, side: THREE.DoubleSide });
    const jacketWater = water().clone();
    jacketWater.side = THREE.DoubleSide;
    return { body, tube, jacketWater };
  }, []);
  const body = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.CylinderGeometry(HEATER.radius, HEATER.radius, HEATER.height, 24),
          color: COLORS.steel,
          position: [0, HEATER.height / 2, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(
            HEATER.radius * 1.02,
            HEATER.radius * 1.02,
            0.008,
            24,
          ),
          color: COLORS.steelDark,
          position: [0, HEATER.height, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(
            HEATER.radius * 1.02,
            HEATER.radius * 1.02,
            0.008,
            24,
          ),
          color: COLORS.steelDark,
          position: [0, 0.004, 0],
        },
        // handle
        {
          geometry: new THREE.BoxGeometry(0.012, 0.12, 0.02),
          color: COLORS.black,
          position: [-HEATER.radius - 0.03, 0.12, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.035, 0.012, 0.016),
          color: COLORS.black,
          position: [-HEATER.radius - 0.014, 0.175, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.035, 0.012, 0.016),
          color: COLORS.black,
          position: [-HEATER.radius - 0.014, 0.065, 0],
        },
        // top cork for the thermometer
        {
          geometry: new THREE.CylinderGeometry(0.011, 0.013, 0.016, 12),
          color: COLORS.cork,
          position: [0, HEATER.corkY, 0],
        },
        // vent pipe
        {
          geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.035, 8),
          color: COLORS.steelDark,
          position: [HEATER.vent.x, HEATER.height + 0.015, 0],
        },
        // water gauge strip (decorative)
        {
          geometry: new THREE.BoxGeometry(0.008, 0.1, 0.004),
          color: COLORS.water,
          position: [0, 0.07, HEATER.radius + 0.001],
        },
      ]),
    [],
  );

  const chute = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.012, 0.012, HEATER.chuteLength, 14, 1, true);
    return g;
  }, []);
  const outlet = useMemo(() => chuteOutlet(), []);
  const mid = useMemo(() => HEATER.chuteStart.clone().lerp(outlet, 0.5), [outlet]);
  const chuteMat = useMemo(
    () => new THREE.MeshLambertMaterial({ color: COLORS.steelDark, side: THREE.DoubleSide }),
    [],
  );

  useFrame(() => {
    applyCut(cut, view.cutaway, [mats.body, chuteMat, mats.tube, mats.jacketWater]);
    if (inside.current) inside.current.visible = view.cutaway > 0.01;
    const s = stopper.current;
    if (!s) return;
    const o = view.stopperOpen;
    // slide out along the chute, then lift it aside towards the student, clear of the
    // calorimeter mouth below the outlet (it used to drop into the water, by the thermometer)
    const dir = new THREE.Vector3(Math.cos(HEATER.chuteAngle), -Math.sin(HEATER.chuteAngle), 0);
    const aside = Math.max(0, o - 0.5) * 2;
    s.position.copy(outlet).addScaledVector(dir, 0.012 + 0.03 * Math.min(1, o * 2));
    s.position.y += 0.02 * aside;
    s.position.z += 0.07 * aside;
    s.rotation.z = -HEATER.chuteAngle + Math.PI / 2 - 1.2 * aside;
  });

  return (
    <group>
      <mesh
        name="heater_body"
        geometry={body}
        material={mats.body}
        castShadow
        receiveShadow
        userData={{ base: true }} // it stands on its body; the chute reaches lower, beside the tripod
      />
      {/* inside, only drawn in the cross-section: sample tube and the boiling water of the jacket */}
      <group name="heater_inside" ref={inside} visible={false}>
        <mesh material={mats.tube} position={[0, (HEATER.chuteStart.y + HEATER.corkY) / 2, 0]}>
          <cylinderGeometry
            args={[
              HEATER.tubeRadius,
              HEATER.tubeRadius,
              HEATER.corkY - HEATER.chuteStart.y,
              20,
              1,
              true,
            ]}
          />
        </mesh>
        <mesh material={mats.tube} position={[0, HEATER.chuteStart.y - 0.004, 0]}>
          <cylinderGeometry args={[HEATER.tubeRadius, 0.012, 0.008, 20, 1, true]} />
        </mesh>
        <mesh material={mats.jacketWater} position={[0, (0.008 + HEATER.waterTop) / 2, 0]}>
          <cylinderGeometry
            args={[HEATER.radius * 0.96, HEATER.radius * 0.96, HEATER.waterTop - 0.008, 24]}
          />
        </mesh>
      </group>
      <mesh
        name="heater_chute"
        geometry={chute}
        material={chuteMat}
        position={mid.toArray()}
        rotation={[0, 0, Math.PI / 2 - HEATER.chuteAngle]}
        castShadow
      />
      <group name="heater_stopper" ref={stopper}>
        <mesh material={lambert(COLORS.cork)}>
          <cylinderGeometry args={[0.0125, 0.0105, 0.022, 12]} />
        </mesh>
      </group>
      <group name="heater_vent" position={[HEATER.vent.x, HEATER.vent.y, 0]} />
      <Highlight view={view} position={[0.12, 0.1, 0]} size={[0.34, 0.28, 0.16]} />
    </group>
  );
}
