/** The practical's own bench and apparatus, posed from the story time (no state of its own). */
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room, ClampStand } from '../../../apparatus/Room';
import { Tripod, AsbestosScreen } from '../../../apparatus/Tripod';
import { Burner } from '../../../apparatus/Burner';
import { Heater, HEATER } from '../../../apparatus/Heater';
import { Calorimeter, CAL } from '../../../apparatus/Calorimeter';
import { Thermometer } from '../../../apparatus/Thermometer';
import { Balance } from '../../../apparatus/Balance';
import { Stopwatch } from '../../../apparatus/Stopwatch';
import { Beaker } from '../../../apparatus/Beaker';
import { Pieces, Steam } from '../../../apparatus/Effects';
import { COLORS, lambert } from '../../../apparatus/palette';
import { createViews, type LabViews } from '../../../apparatus/views';
import { CALORIMETER_THERMOMETER, STEAM_THERMOMETER } from '../../../sim/instruments';
import {
  CAL_THERMO_POS,
  CAL_TRIPOD_H,
  CHUTE_OUTLET_WORLD,
  CLAMP_Y,
  HEATER_TRIPOD_H,
  LAYOUT,
  STEAM_THERMO_POS,
  TRAY,
  TRAY_POSE,
  type SetupItem,
} from '../scene/layout';
import { FilmItem, FilmSet } from '../../../apparatus/FilmSet';
import { away, DURATION, rig, shotAt, temps, WATER_TOP } from './story';

/** the film's one time value, seconds (set by the player through `clock`) */
const now = { t: 0 };

const COOL_WATER = new THREE.Color(COLORS.water);
const MILD_WATER = new THREE.Color('#8fd3ea');
const CHUTE_START = LAYOUT.heater.clone().add(HEATER.chuteStart);
const LID_REST: [number, number, number] = [0.078, -LAYOUT.calorimeterStand.y + 0.0015, 0.085];

/** A set-up item: built up on the bench, at the end in the tray. */
function Item({ item, children }: { item: SetupItem; children: ReactNode }) {
  return (
    <FilmItem
      clock={now}
      at={LAYOUT[item === 'calorimeter' ? 'calorimeterStand' : item]}
      tray={TRAY[item]}
      pose={TRAY_POSE[item]}
      away={(t) => away(item, t)}
    >
      {children}
    </FilmItem>
  );
}

/**
 * Heat on the move: flat arrows that leave the pieces and enter the water and the copper wall.
 * They exist only while there is a temperature difference (number and size follow the flow), so
 * the picture never says that heat is "stored" in something. One instanced draw call.
 */
const LANES = 11;
const ARROWS = LANES * 3;
function HeatArrows() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geom = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.5, 0.13);
    s.lineTo(0.02, 0.13);
    s.lineTo(0.02, 0.36);
    s.lineTo(0.55, 0);
    s.lineTo(0.02, -0.36);
    s.lineTo(0.02, -0.13);
    s.lineTo(-0.5, -0.13);
    return new THREE.ShapeGeometry(s);
  }, []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffc04d',
        depthTest: false,
        transparent: true,
        fog: false,
      }),
    [],
  );
  const base = LAYOUT.calorimeterStand.y + CAL.bottom;
  // eleven lanes with a train of three arrows each: a fan through the water, and on each side two
  // lanes that end in the copper wall
  const paths = useMemo(
    () =>
      Array.from({ length: LANES }, (_, i) => {
        const f = (i / (LANES - 1)) * 2 - 1; // -1 … 1 from left to right
        const wall = Math.abs(f) > 0.75;
        const a = Math.PI / 2 - f * (wall ? 1.32 : 0.95);
        const x0 = f * 0.016;
        const y0 = base + (wall ? 0.012 : 0.02);
        const toWall =
          (CAL.innerRadius + 0.003 - Math.abs(x0)) / Math.max(0.05, Math.abs(Math.cos(a)));
        const toTop = (WATER_TOP - 0.006 - y0) / Math.sin(a);
        const len = wall ? toWall : Math.min(toTop, toWall - 0.007);
        return { a, x0, y0, len, phase: (i * 0.382) % 1, z: 0.002 };
      }),
    [base],
  );
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const m = ref.current!;
    const flow = temps(now.t).flow;
    m.visible = flow > 0.002;
    if (!m.visible) return;
    const amount = Math.pow(flow, 0.4);
    for (let i = 0; i < ARROWS; i++) {
      const p = paths[i % LANES]!;
      const row = Math.floor(i / LANES);
      const s = (now.t * 0.55 + p.phase + row / 3) % 1;
      // less difference, fewer and smaller arrows: first one per lane goes, then another
      const born = Math.min(1, Math.max(0, amount * 1.3 - row * 0.3) * 2.2);
      const fade = Math.min(1, Math.sin(Math.PI * Math.min(1, s * 0.94 + 0.05)) * 2);
      o.position.set(p.x0 + Math.cos(p.a) * p.len * s, p.y0 + Math.sin(p.a) * p.len * s, p.z);
      o.rotation.set(0, 0, p.a);
      o.scale.setScalar(0.0095 * born * fade + 1e-6);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geom, mat, ARROWS]} frustumCulled={false} renderOrder={5} />
  );
}

/** Drops thrown up where the pieces hit the water. One instanced draw call. */
const DROPS = 14;
function Drops() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const m = ref.current!;
    m.visible = now.t > 3.6 && now.t < 4.9;
    if (!m.visible) return;
    for (let i = 0; i < DROPS; i++) {
      const s = now.t - 3.65 - (i / DROPS) * 0.7;
      const a = i * 2.4;
      const v = 0.05 + 0.02 * (i % 3);
      const y = WATER_TOP + 0.32 * s * (1 + 0.15 * (i % 4)) - 1.5 * s * s;
      o.position.set(-0.004 + Math.cos(a) * v * s, y, -0.004 + Math.sin(a) * v * s * 0.5);
      o.scale.setScalar(s > 0 && y > WATER_TOP - 0.002 ? 0.0016 : 1e-6);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, DROPS]}
      material={lambert('#bfe6f7')}
      frustumCulled={false}
    >
      <icosahedronGeometry args={[1, 1]} />
    </instancedMesh>
  );
}

/** Copies the story into the apparatus views. */
function Rig({ views }: { views: LabViews }) {
  useFrame(() => {
    const r = rig(now.t);
    views.steamThermo.temp = r.steamT;
    views.calThermo.temp = r.calT;
    views.heater.cutaway = r.heaterCut;
    views.heater.stopperOpen = r.stopper;
    views.heater.steam = r.steam;
    views.burner.lit = r.lit;
    views.calorimeter.cutaway = r.calCut;
    views.calorimeter.waterLevel = r.waterLevel;
    views.calorimeter.lidAside = r.lidAside;
    views.calorimeter.stirOffset = r.stir;
    views.pieces.where = r.where;
    views.pieces.progress = r.progress;
  }, -1);
  return null;
}

export function Stage({ lite, clock }: { lite: boolean; clock: { t: number } }) {
  useFrame(() => {
    now.t = clock.t;
  }, -3);
  const thermo = useRef<THREE.Group>(null);
  useFrame(() => {
    if (thermo.current) thermo.current.position.y = CAL_THERMO_POS.y + rig(now.t).lift;
  });
  const views = useMemo(() => createViews(), []);
  const vent = useMemo(() => LAYOUT.heater.clone().add(HEATER.vent), []);
  const pileAt = useMemo(
    () => LAYOUT.calorimeterStand.clone().add(new THREE.Vector3(0, CAL.bottom, 0)),
    [],
  );
  const tint = useMemo(() => {
    const c = new THREE.Color();
    return () => {
      const k = Math.min(1, Math.max(0, (temps(now.t).water - 28) / 7));
      return '#' + c.lerpColors(COOL_WATER, MILD_WATER, now.t > 15.8 ? 0 : k).getHexString();
    };
  }, []);
  return (
    <>
      <FilmSet
        clock={now}
        lite={lite}
        duration={DURATION}
        shotAt={shotAt}
        dark={(t) => rig(t).dark}
      />
      <Rig views={views} />
      <Room />
      <Item item="heaterTripod">
        <Tripod height={HEATER_TRIPOD_H} />
      </Item>
      <Item item="burner">
        <Burner view={views.burner} lite={lite} />
      </Item>
      <Item item="heater">
        <Heater view={views.heater} />
        <group position={[0, STEAM_THERMO_POS.y - LAYOUT.heater.y, 0]}>
          <Thermometer spec={STEAM_THERMOMETER} view={views.steamThermo} />
        </group>
      </Item>
      <Item item="screen">
        <AsbestosScreen />
      </Item>
      <Item item="calTripod">
        <Tripod height={CAL_TRIPOD_H} ringRadius={0.04} />
      </Item>
      <Item item="calorimeter">
        <Calorimeter view={views.calorimeter} lidRest={LID_REST} tint={tint} />
      </Item>
      <group position={LAYOUT.clampStand.toArray()}>
        <ClampStand armLength={LAYOUT.clampStand.x - CAL_THERMO_POS.x} clampY={CLAMP_Y} />
      </group>
      <group ref={thermo} position={CAL_THERMO_POS.toArray()}>
        <Thermometer spec={CALORIMETER_THERMOMETER} view={views.calThermo} />
      </group>
      <group position={LAYOUT.balance.toArray()}>
        <Balance view={views.balance} />
      </group>
      <group position={LAYOUT.stopwatch.toArray()}>
        <Stopwatch view={views.stopwatch} />
      </group>
      <group position={LAYOUT.beakerRest.toArray()}>
        <Beaker view={views.beaker} streamLength={0.1} />
      </group>
      <Steam view={views.heater} origin={vent} count={3} />
      <Pieces
        view={views.pieces}
        tube={CHUTE_START}
        chuteStart={CHUTE_START}
        from={CHUTE_OUTLET_WORLD}
        to={() => pileAt}
        visibleInside={() => views.calorimeter.cutaway > 0.02}
        visibleInHeater={() => views.heater.cutaway > 0.02 && now.t < 15}
      />
      <Drops />
      <HeatArrows />
    </>
  );
}
