/** The practical's own bench and apparatus, posed from the story's time (no state of its own). */
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import { Calorimeter, CAL } from '../../../apparatus/Calorimeter';
import { Thermometer } from '../../../apparatus/Thermometer';
import { Balance } from '../../../apparatus/Balance';
import { Beaker } from '../../../apparatus/Beaker';
import { AsbestosScreen } from '../../../apparatus/Tripod';
import { WoodenSupports } from '../../../apparatus/Ice';
import {
  BentTube,
  createGeneratorView,
  GEN,
  SteamGenerator,
} from '../../../apparatus/SteamGenerator';
import {
  createTrapView,
  IceBox,
  Jacket,
  SteamTrap,
  TRAP,
  TrapStand,
} from '../../../apparatus/SteamTrap';
import { COLORS, lambert } from '../../../apparatus/palette';
import { createViews } from '../../../apparatus/views';
import { FilmItem, FilmSet, Flow, type FilmClock } from '../../../apparatus/FilmSet';
import { linear } from '../../../apparatus/film';
import { GEN_SPEC, SPEC } from '../truth';
import {
  CAL_SCALE,
  JET_XZ,
  LAYOUT,
  SNAP_ZONES,
  THERMO_LOCAL,
  TRAP_ARM,
  TRAY,
  TUBE_END,
  TUBE_POINTS,
  type SetupItem,
} from '../scene/layout';
import {
  ARROWS,
  away,
  calAt,
  CLOSE,
  CONDENSE,
  condensed,
  dropAt,
  dropRadius,
  DROPS,
  dropsShown,
  DURATION,
  forming,
  iceBoxAt,
  LEAVE,
  P,
  rig,
  shotAt,
  steam,
  T_END,
  temps,
  tipY,
  TOP,
  TRAVEL,
  waterLevel,
  way,
} from './story';

function Item({
  clock,
  item,
  children,
}: {
  clock: FilmClock;
  item: SetupItem;
  children: ReactNode;
}) {
  return (
    <FilmItem clock={clock} at={SNAP_ZONES[item]} tray={TRAY[item]} away={(t) => away(item, t)}>
      {children}
    </FilmItem>
  );
}

const HOT = new THREE.Color('#ff8a3c');
const WARM = new THREE.Color('#ffe0a6');
const COLD = new THREE.Color('#bfe9fb');

/** The steam's own water: shining drops, red-hot in colour while at 100 °C. One draw call. */
function Drops({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(
    () => ({
      geom: new THREE.SphereGeometry(1, 18, 14),
      mat: new THREE.MeshPhongMaterial({
        specular: '#ffffff',
        shininess: 60,
        transparent: true,
        fog: false,
      }),
      o: new THREE.Object3D(),
    }),
    [],
  );
  useFrame(() => {
    const t = clock.t;
    const m = ref.current!;
    const shown = dropsShown(t);
    m.visible = condensed(t) > 0 && shown > 0.01;
    if (!m.visible) return;
    const hot = (temps(t).drops - T_END) / (P.ts - T_END);
    if (hot > 0.5) kit.mat.color.lerpColors(WARM, HOT, 2 * hot - 1);
    else kit.mat.color.lerpColors(COLD, WARM, 2 * hot);
    kit.mat.emissive.copy(kit.mat.color).multiplyScalar(0.45);
    kit.mat.opacity = 0.95 * shown;
    for (let i = 0; i < DROPS; i++) {
      dropAt(i, t, kit.o.position);
      // they spread as they mix in
      kit.o.scale.setScalar(Math.max(1e-6, dropRadius(i, t) * (1 + 0.8 * (1 - shown))));
      kit.o.updateMatrix();
      m.setMatrixAt(i, kit.o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[kit.geom, kit.mat, DROPS]}
      frustumCulled={false}
      renderOrder={4}
    />
  );
}

/** Steam from the tip into the water: white clouds that shrink to nothing at the drop they feed. */
const CLOUDS = 16;
function SteamIn({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(
    () => ({
      geom: new THREE.IcosahedronGeometry(1, 2),
      mat: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        fog: false,
      }),
      o: new THREE.Object3D(),
      to: new THREE.Vector3(),
    }),
    [],
  );
  useFrame(() => {
    const t = clock.t;
    const m = ref.current!;
    const { o, to } = kit;
    const y = tipY(t);
    // clouds in the air until the tip is near the water, then into it
    const near = 1 - linear(y - TOP, 0.006, 0.02);
    m.visible = steam(t) > 0.01 && t > 1.8;
    if (!m.visible) return;
    dropAt(forming(t), t, to);
    const depth = condensed(t) > 0 ? TOP - to.y : 0.002;
    for (let i = 0; i < CLOUDS; i++) {
      const u = (t * 1.5 + i / CLOUDS) % 1;
      const wide = 0.0016 + 0.0052 * Math.sqrt(u);
      const a = i * 2.4;
      const reach = near * (y - TOP + depth) + (1 - near) * 0.034;
      const side = condensed(t) > 0 ? (to.x - JET_XZ.x) * u * near : 0;
      o.position.set(
        JET_XZ.x + side + Math.cos(a) * wide * 0.5,
        // before it condenses it does not go under
        Math.max(y - 0.001 - reach * u, condensed(t) > 0 ? 0 : TOP),
        JET_XZ.y + 0.002 + Math.sin(a) * wide * 0.5,
      );
      // it shrinks away as it turns into water; in the air it only thins out
      const gone = near * (1 - u ** 3) + (1 - near) * Math.sin(Math.PI * Math.min(1, u + 0.2));
      o.scale.setScalar(Math.max(1e-6, wide * (0.75 + 0.5 * (1 - near)) * gone * steam(t)));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[kit.geom, kit.mat, CLOUDS]}
      frustumCulled={false}
      renderOrder={5}
    />
  );
}

/** The boiling water, seen through the generator's wall while the film passes it. */
const BUBBLES = 26;
function Boiling({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.Mesh>(null);
  const kit = useMemo(
    () => ({
      geom: new THREE.CylinderGeometry(
        GEN.r * 0.93,
        GEN.r * 0.93,
        GEN.waterY - GEN.base - 0.004,
        28,
      ),
      mat: new THREE.MeshLambertMaterial({
        color: COLORS.water,
        emissive: '#1c5a78',
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    }),
    [],
  );
  const shown = (t: number) => 1 - linear(t, 1.9, 2.3);
  useFrame(() => {
    kit.mat.opacity = 0.62 * shown(clock.t);
    ref.current!.visible = shown(clock.t) > 0.01;
  });
  const { x, z } = LAYOUT.generator;
  return (
    <>
      <mesh
        ref={ref}
        geometry={kit.geom}
        material={kit.mat}
        position={[x, (GEN.waterY + GEN.base + 0.004) / 2, z]}
        renderOrder={4}
      />
      <Flow
        clock={clock}
        n={BUBBLES}
        kind="bead"
        color="#f4fcff"
        at={(i, t, out) => {
          if (shown(t) < 0.5) return false;
          // scattered, not in rows
          const [a, b] = [Math.sin(i * 12.99) * 43758.5, Math.sin(i * 78.23) * 12543.1];
          const f = (a - Math.floor(a)) * 2 - 1;
          const u = (t * (0.8 + 0.05 * (i % 5)) + b - Math.floor(b)) % 1;
          out.x = x + f * GEN.r * 0.82 + 0.002 * Math.sin(t * 6 + i);
          out.y = GEN.base + 0.008 + (GEN.waterY - GEN.base - 0.012) * u;
          out.z = z + GEN.r * 0.5;
          out.s = (0.003 + 0.007 * u) * Math.min(1, 6 * (1 - u));
          return true;
        }}
      />
    </>
  );
}

/** The jacket's glass is almost clear while we look through it at the water. */
function ClearJacket({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    ref.current!.traverse((o) => {
      if (o instanceof THREE.Mesh)
        (o.material as THREE.Material).opacity = 0.35 - 0.31 * rig(clock.t).dark;
    });
  });
  return (
    <group ref={ref}>
      <Jacket />
    </group>
  );
}

/** Trap, jet, stand and rubber link ride at the tip's height. */
function Jet({ clock }: { clock: FilmClock }) {
  const trap = useRef<THREE.Group>(null);
  const link = useRef<THREE.Mesh>(null);
  const view = useMemo(() => createTrapView(), []);
  const kit = useMemo(
    () => ({ a: new THREE.Vector3(), d: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) }),
    [],
  );
  useFrame(() => {
    const y = tipY(clock.t);
    trap.current!.position.y = y;
    const { a, d, up } = kit;
    a.set(JET_XZ.x + TRAP.dx, y + TRAP.inletTop, JET_XZ.y + TRAP.dz);
    d.copy(TUBE_END).sub(a);
    const l = link.current!;
    l.position.copy(a).addScaledVector(d, 0.5);
    l.scale.set(1, d.length(), 1);
    l.quaternion.setFromUnitVectors(up, d.normalize());
  });
  return (
    <>
      <group position={LAYOUT.trapStand.toArray()}>
        <TrapStand arm={TRAP_ARM} armY={() => tipY(clock.t) + TRAP.bodyY} />
      </group>
      <group ref={trap} position={[JET_XZ.x, 0.1, JET_XZ.y]}>
        <SteamTrap view={view} />
      </group>
      <mesh ref={link} material={lambert('#a2452f')}>
        <cylinderGeometry args={[0.0045, 0.0045, 1, 8]} />
      </mesh>
    </>
  );
}

/** The small calorimeter with its thermometer: cut open in the jacket, at the end on the bench. */
function Cup({ clock }: { clock: FilmClock }) {
  const cup = useRef<THREE.Group>(null);
  const thermo = useRef<THREE.Group>(null);
  const floor = useRef<THREE.Mesh>(null);
  const views = useMemo(() => createViews(), []);
  const c = views.calorimeter;
  useFrame(() => {
    const t = clock.t;
    const r = rig(t);
    calAt(t, cup.current!.position);
    thermo.current!.position.y = THERMO_LOCAL.y + r.lift;
    c.cutaway = r.cut;
    floor.current!.visible = r.cut > 0.02;
    c.waterLevel = waterLevel(t) / CAL_SCALE;
    c.stirOffset = r.stir / CAL_SCALE;
    views.calThermo.temp = r.thermo;
  }, -1);
  return (
    <group ref={cup}>
      <group scale={CAL_SCALE}>
        <Calorimeter view={c} lid={false} />
        {/* the copper floor, just over the water's own lower face (they lie in one plane) */}
        <mesh ref={floor} position={[0, CAL.bottom + 0.0002, 0]} material={lambert(COLORS.copper)}>
          <cylinderGeometry
            args={[CAL.innerRadius, CAL.innerRadius, 0.0003, 28, 1, false, Math.PI / 2, Math.PI]}
          />
        </mesh>
      </group>
      <group ref={thermo} position={THERMO_LOCAL.toArray()}>
        <Thermometer spec={SPEC} view={views.calThermo} />
      </group>
    </group>
  );
}

export function Stage({ lite, clock }: { lite: boolean; clock: FilmClock }) {
  const gen = useMemo(() => createGeneratorView(), []);
  const views = useMemo(() => createViews(), []);
  const iceBox = useRef<THREE.Group>(null);
  const genThermo = useMemo(() => ({ temp: 100, highlight: false }), []);
  const kit = useMemo(() => ({ at: new THREE.Vector3() }), []);
  useFrame(() => {
    const r = rig(clock.t);
    gen.burner.lit = r.lit;
    gen.head = r.head;
    genThermo.temp = r.genT;
    iceBoxAt(clock.t, LAYOUT.iceBox, iceBox.current!.position);
  }, -1);
  const path = useMemo(() => {
    let y = NaN;
    let pts: THREE.Vector3[] = [];
    let len: number[] = [];
    return (s: number, tip: number, out: THREE.Vector3) => {
      if (tip !== y) {
        y = tip;
        pts = way(tip);
        len = pts.map((p, i) => (i ? p.distanceTo(pts[i - 1]!) : 0));
      }
      let d = s * len.reduce((a, b) => a + b, 0);
      let i = 1;
      while (i < pts.length - 1 && d > len[i]!) d -= len[i++]!;
      return out.lerpVectors(pts[i - 1]!, pts[i]!, Math.min(1, d / Math.max(1e-6, len[i]!)));
    };
  }, []);
  return (
    <>
      <FilmSet
        clock={clock}
        lite={lite}
        duration={DURATION}
        shotAt={shotAt}
        dark={(t) => rig(t).dark}
      />
      <Room />
      <group position={LAYOUT.generator.toArray()}>
        <SteamGenerator view={gen} lite={lite} />
        <group position={[GEN.thermoX, GEN.waterY - 0.03, GEN.thermoZ]}>
          <Thermometer spec={GEN_SPEC} view={genThermo} />
        </group>
      </group>
      <BentTube points={TUBE_POINTS} />
      <Item clock={clock} item="screen">
        <AsbestosScreen />
      </Item>
      <Item clock={clock} item="jacket">
        <ClearJacket clock={clock} />
      </Item>
      <Item clock={clock} item="supports">
        <WoodenSupports />
      </Item>
      <Jet clock={clock} />
      <Cup clock={clock} />
      <group ref={iceBox}>
        <IceBox />
      </group>
      <group position={LAYOUT.balance.toArray()}>
        <Balance view={views.balance} />
      </group>
      <group position={LAYOUT.beakerRest.toArray()}>
        <Beaker view={views.beaker} streamLength={0.1} />
      </group>
      <Boiling clock={clock} />
      <Drops clock={clock} />
      <SteamIn clock={clock} />
      {/* steam on its way through the tubes, seen through their walls */}
      <Flow
        clock={clock}
        n={46}
        kind="bead"
        color="#ffffff"
        at={(i, t, out) => {
          if (steam(t) < 0.5) return false;
          const s = (t * 0.16 + i / 46) % 1;
          const p = path(s, tipY(t), kit.at);
          out.x = p.x;
          out.y = p.y;
          out.z = p.z;
          out.s = 0.0042 + 0.0014 * Math.sin(i * 2.1);
          return true;
        }}
      />
      {/* heat: out of the condensing steam into the water and the copper wall */}
      <Flow
        clock={clock}
        n={ARROWS}
        kind="arrow"
        color="#ffc04d"
        at={(i, t, out) => {
          const u = (t - LEAVE[i]!) / TRAVEL;
          if (u <= 0 || u >= 1 || t >= CLOSE.from) return false;
          const a = -Math.PI / 2 + (((i * 0.382) % 1) - 0.5) * 1.5 * Math.PI;
          const from = dropAt(
            LEAVE[i]! > CONDENSE.to ? (i * 4) % DROPS : forming(LEAVE[i]!),
            t,
            kit.at,
          );
          const r = 0.005 + 0.021 * u;
          out.x = Math.max(-0.0255, Math.min(0.0255, from.x + Math.cos(a) * r));
          out.y = Math.min(TOP - 0.002, from.y + Math.sin(a) * r);
          out.z = 0.022;
          out.a = a;
          out.s = 0.0072 * Math.min(1, 5 * u, 5 * (1 - u));
          return true;
        }}
      />
    </>
  );
}
