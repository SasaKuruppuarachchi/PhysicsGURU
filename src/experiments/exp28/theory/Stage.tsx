/** The practical's own bench and apparatus, posed from the story's time (no state of its own). */
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ClampStand, Room } from '../../../apparatus/Room';
import { Calorimeter, CAL } from '../../../apparatus/Calorimeter';
import { Thermometer } from '../../../apparatus/Thermometer';
import { Balance } from '../../../apparatus/Balance';
import { Beaker } from '../../../apparatus/Beaker';
import { FilterPaper, IceBowl, WoodenSupports } from '../../../apparatus/Ice';
import { applyCut, createCut } from '../../../apparatus/cutaway';
import { mergeColored } from '../../../apparatus/geometry';
import { COLORS, vertexColored } from '../../../apparatus/palette';
import { createViews, type LabViews } from '../../../apparatus/views';
import { FilmItem, FilmSet, Flow, type FilmClock } from '../../../apparatus/FilmSet';
import { linear, ramp } from '../../../apparatus/film';
import { SPEC } from '../truth';
import { CLAMP_Y, LAYOUT, THERMO_IN, TRAY, type SetupItem } from '../scene/layout';
import {
  ARRIVE,
  ARROWS,
  away,
  CLOSE,
  DURATION,
  edge,
  FLOOR,
  MELT,
  melted,
  P,
  pieceAt,
  pool,
  poolShown,
  rig,
  shotAt,
  SLOTS,
  tongs,
  TRAVEL,
  WARM,
} from './story';

const LID_REST: [number, number, number] = [-0.075, -LAYOUT.calorimeter.y + 0.0015, 0.07];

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
    <FilmItem clock={clock} at={LAYOUT[item]} tray={TRAY[item]} away={(t) => away(item, t)}>
      {children}
    </FilmItem>
  );
}

/** Copies the story into the apparatus views. */
function Rig({ clock, views }: { clock: FilmClock; views: LabViews }) {
  useFrame(() => {
    const r = rig(clock.t);
    const c = views.calorimeter;
    views.calThermo.temp = r.thermo;
    c.cutaway = r.cut;
    c.lidAside = r.lidAside;
    c.waterLevel = r.waterLevel;
    c.stirOffset = r.stir;
  }, -1);
  return null;
}

/**
 * The ice pieces: cubes that lose their corners and shrink as they melt (their mass follows the
 * story), clear with a cloudy heart, as real ice. Two instanced draw calls, and one for the tongs.
 */
function Ice({ clock }: { clock: FilmClock }) {
  const cube = useRef<THREE.InstancedMesh>(null);
  const heart = useRef<THREE.InstancedMesh>(null);
  const hold = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(() => {
    const geom = new THREE.BoxGeometry(1, 1, 1, 7, 7, 7);
    // points crowd towards the edges, so that the rounding is smooth
    const flat = Float32Array.from(
      geom.getAttribute('position').array,
      (x) => Math.sign(x) * 0.5 * (2 * Math.abs(x)) ** 0.7,
    );
    const arm = new THREE.BoxGeometry(0.0022, 0.1, 0.004);
    return {
      geom,
      flat,
      clear: new THREE.MeshPhongMaterial({
        color: '#dff5ff',
        emissive: '#6fb4d8',
        emissiveIntensity: 0.42,
        specular: '#ffffff',
        shininess: 70,
        transparent: true,
        opacity: 0.8,
      }),
      cloudy: new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#a9d8ee' }),
      bubble: new THREE.IcosahedronGeometry(0.5, 1),
      arms: mergeColored([
        {
          geometry: arm,
          color: COLORS.steel,
          position: [-0.0098, 0.045, 0],
          rotation: [0, 0, 0.05],
        },
        {
          geometry: arm,
          color: COLORS.steel,
          position: [0.0098, 0.045, 0],
          rotation: [0, 0, -0.05],
        },
        {
          geometry: new THREE.BoxGeometry(0.016, 0.004, 0.006),
          color: COLORS.steelDark,
          position: [0, 0.095, 0],
        },
      ]),
      o: new THREE.Object3D(),
      p: new THREE.Vector3(),
      n: new THREE.Vector3(),
    };
  }, []);
  /** corner radius now, as a share of the edge */
  const round = (r: number) => {
    const pos = kit.geom.getAttribute('position');
    const nor = kit.geom.getAttribute('normal');
    const h = 0.5 - r;
    const { p, n } = kit;
    for (let i = 0; i < pos.count; i++) {
      n.fromArray(kit.flat, i * 3);
      p.copy(n).clampScalar(-h, h);
      n.sub(p).normalize();
      pos.setXYZ(i, p.x + n.x * r, p.y + n.y * r, p.z + n.z * r);
      nor.setXYZ(i, n.x, n.y, n.z);
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
  };
  useFrame(() => {
    const t = clock.t;
    const { o, p } = kit;
    const s = edge(t);
    const there = t < MELT.to;
    cube.current!.visible = heart.current!.visible = there;
    if (there) round(0.1 + 0.33 * melted(t));
    let any = false;
    for (let i = 0; i < P.pieces; i++) {
      pieceAt(i, t, p);
      const h = tongs(i, t);
      // turned a little on the way, then it lies flat under the gauze
      const flat = ramp(t, 3.6, 4.35);
      o.position.copy(p);
      o.rotation.set(0.35 * (1 - flat) * Math.sin(i + 1), 0.35 + i * 1.1, 0.25 * (1 - flat));
      o.scale.setScalar(Math.max(1e-6, s));
      o.updateMatrix();
      cube.current!.setMatrixAt(i, o.matrix);
      o.scale.setScalar(Math.max(1e-6, s * 0.42));
      o.updateMatrix();
      heart.current!.setMatrixAt(i, o.matrix);
      // the tongs lean to the left, let go and draw back
      o.rotation.set(0, 0, h.lean);
      o.position.x -= Math.sin(h.lean) * 0.12 * h.back;
      o.position.y += Math.cos(h.lean) * 0.12 * h.back + h.above;
      const on = h.back < 1 && h.above < 0.119;
      any ||= on;
      o.scale.setScalar(on ? 1 - 0.6 * h.back : 1e-6);
      o.updateMatrix();
      hold.current!.setMatrixAt(i, o.matrix);
    }
    hold.current!.visible = any;
    for (const m of [cube, heart, hold]) m.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={heart} args={[kit.bubble, kit.cloudy, P.pieces]} frustumCulled={false} />
      <instancedMesh
        ref={cube}
        args={[kit.geom, kit.clear, P.pieces]}
        frustumCulled={false}
        renderOrder={3}
      />
      <instancedMesh
        ref={hold}
        args={[kit.arms, vertexColored(), P.pieces]}
        frustumCulled={false}
      />
    </>
  );
}

/** The melted water: a cold, pale layer on the calorimeter's floor until it is stirred in. */
function Pool({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.Mesh>(null);
  const base = useRef<THREE.Mesh>(null);
  const cut = useMemo(() => createCut(), []);
  const kit = useMemo(
    () => ({
      geom: new THREE.CylinderGeometry(1, 1, 1, 28).translate(0, 0.5, 0),
      mat: new THREE.MeshLambertMaterial({
        color: '#e6f8ff',
        emissive: '#4f9cc4',
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      copper: new THREE.MeshLambertMaterial({ color: COLORS.copper }),
    }),
    [],
  );
  useFrame(() => {
    const m = ref.current!;
    const c = rig(clock.t).cut;
    applyCut(cut, c, [kit.mat, kit.copper]);
    base.current!.visible = c > 0.02;
    const h = pool(clock.t);
    const shown = poolShown(clock.t);
    m.visible = h > 1e-5 && shown > 0.01;
    kit.mat.opacity = 0.85 * shown;
    // it spreads through the water as it warms
    const spread = 1 + 5 * (1 - shown);
    m.scale.set(CAL.innerRadius * 0.99, Math.max(1e-5, h * spread), CAL.innerRadius * 0.99);
  });
  return (
    <>
      <mesh
        ref={ref}
        geometry={kit.geom}
        material={kit.mat}
        position={[0, FLOOR + 0.0005, 0]}
        renderOrder={2}
      />
      {/* the copper floor, just over the water's own lower face (they lie in one plane) */}
      <mesh ref={base} material={kit.copper} position={[0, FLOOR + 0.0002, 0]}>
        <cylinderGeometry args={[CAL.innerRadius, CAL.innerRadius, 0.0004, 28]} />
      </mesh>
    </>
  );
}

/** Where the arrows go: piece, angle they come from (°, 0 = right), length of the way (m). */
const LANES: readonly (readonly [number, number, number])[] = [
  [0, -100, 0.017],
  [1, 175, 0.004],
  [2, 5, 0.004],
  [0, -50, 0.018],
  [1, -120, 0.018],
  [2, -65, 0.018],
  [0, -140, 0.016],
  [4, -80, 0.019],
  [1, -160, 0.012],
  [2, -20, 0.012],
];

export function Stage({ lite, clock }: { lite: boolean; clock: FilmClock }) {
  const views = useMemo(() => createViews(), []);
  const thermo = useRef<THREE.Group>(null);
  const at = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    thermo.current!.position.y = THERMO_IN.y + rig(clock.t).lift;
  });
  return (
    <>
      <FilmSet
        clock={clock}
        lite={lite}
        duration={DURATION}
        shotAt={shotAt}
        dark={(t) => rig(t).dark}
      />
      <Rig clock={clock} views={views} />
      <Room />
      <Item clock={clock} item="supports">
        <WoodenSupports />
      </Item>
      <Item clock={clock} item="calorimeter">
        <Calorimeter view={views.calorimeter} lidRest={LID_REST} gauzeStirrer />
      </Item>
      <Item clock={clock} item="iceBowl">
        <IceBowl />
      </Item>
      <Item clock={clock} item="paper">
        <FilterPaper />
      </Item>
      <group position={LAYOUT.clampStand.toArray()}>
        <ClampStand armLength={LAYOUT.clampStand.x - THERMO_IN.x} clampY={CLAMP_Y} />
      </group>
      <group ref={thermo} position={THERMO_IN.toArray()}>
        <Thermometer spec={SPEC} view={views.calThermo} />
      </group>
      <group position={LAYOUT.balance.toArray()}>
        <Balance view={views.balance} />
      </group>
      <group position={LAYOUT.beakerRest.toArray()}>
        <Beaker view={views.beaker} streamLength={0.1} />
      </group>
      <Ice clock={clock} />
      <Pool clock={clock} />
      {/* heat: out of the warm water and the copper wall, into the ice, then into its water */}
      <Flow
        clock={clock}
        n={ARROWS}
        kind="arrow"
        color="#ffc04d"
        at={(i, t, out) => {
          const u = (t - ARRIVE[i]! + TRAVEL) / TRAVEL;
          if (u <= 0 || u >= 1 || t >= CLOSE.from) return false;
          out.s = 0.0085 * Math.min(1, 5 * u, 6 * (1 - u));
          out.z = 0.02;
          if (ARRIVE[i]! > WARM.from) {
            // down into the melted water on the floor
            out.x = (((i * 0.382) % 1) * 2 - 1) * 0.025;
            out.y = FLOOR + 0.03 - 0.026 * u;
            out.a = -Math.PI / 2;
            return true;
          }
          const [k, deg, way] = LANES[i % LANES.length]!;
          const a = (deg * Math.PI) / 180;
          pieceAt(k, t, at);
          const r = edge(t) * 0.55 + 0.002 + way * (1 - u);
          out.x = Math.max(-0.031, Math.min(0.031, at.x + Math.cos(a) * r));
          out.y = at.y + Math.sin(a) * r;
          out.a = a + Math.PI;
          return true;
        }}
      />
      {/* melted water sinks: 0 °C water is heavier than the warm water round it */}
      <Flow
        clock={clock}
        n={20}
        kind="bead"
        color="#eafaff"
        at={(i, t, out) => {
          if (t < MELT.from || t > MELT.to + 0.5) return false;
          const k = i % P.pieces;
          const u = (t * 0.9 + i * 0.377) % 1;
          // a drop that left while the ice was there
          const born = t - u / 0.9;
          if (born < MELT.from || born > MELT.to - 0.1) return false;
          pieceAt(k, born, at);
          const y0 = at.y - edge(born) / 2;
          const y1 = FLOOR + pool(t);
          out.x = at.x + SLOTS[k]![0] * 0.1 + 0.005 * Math.sin(i * 2.7);
          out.y = y0 + (y1 - y0) * u * u;
          out.z = at.z + 0.006;
          out.s = 0.0028 * linear(u, 0, 0.15) * (0.4 + 0.6 * (1 - melted(born)));
          return true;
        }}
      />
    </>
  );
}
