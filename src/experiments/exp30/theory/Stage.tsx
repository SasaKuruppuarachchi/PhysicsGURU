/** Sheet 30's bench, posed from the film's time, and the vapour of the room air as molecules. */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room, ClampStand } from '../../../apparatus/Room';
import { Calorimeter, CAL } from '../../../apparatus/Calorimeter';
import { Thermometer } from '../../../apparatus/Thermometer';
import { Beaker } from '../../../apparatus/Beaker';
import { IceBowl, IceInWater, WoodenSupports } from '../../../apparatus/Ice';
import { DeskFan, GlassSheet } from '../../../apparatus/Fan';
import { COLORS } from '../../../apparatus/palette';
import { mergeColored } from '../../../apparatus/geometry';
import { createViews } from '../../../apparatus/views';
import { Beams, FilmItem, FilmSet } from '../../../apparatus/FilmSet';
import { CLAMP_Y, LAYOUT, THERMO_IN, TRAY } from '../scene/layout';
import { SPEC } from '../truth';
import {
  airTemp,
  away,
  BOX,
  boxAt,
  COLS,
  DURATION,
  ICE_AT,
  nearWall,
  P,
  PITCH,
  places,
  PLACES,
  rig,
  ROWS,
  shotAt,
  TAKEN,
} from './story';

/** P_s is named: a look at the empty places, twice */
const callOut = (t: number) =>
  t > 14.5 && t < 15.9 ? Math.sin(((t - 14.5) / 0.7) * Math.PI) ** 2 : 0;

/** the film's one time value, seconds (set by the player through `clock`) */
const now = { t: 0 };

const WALL = CAL.innerRadius + CAL.wall;
/** behind the bench's back edge, out of the picture, until it goes to the tray */
const SCREEN_WAITS = new THREE.Vector3(-0.32, 0, -0.26);
/** size of a water molecule in the picture, m (very much enlarged) */
const SIZE = 0.0062;

const frac = (x: number) => x - Math.floor(x);
/** to and fro between 0 and 1 at constant speed */
const bounce = (x: number) => Math.abs(2 * frac(x) - 1);
const rnd = (i: number, k: number) => frac(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);

/** Many of one thing in one draw call; `at` poses number i, or returns false to hide it. */
function Many({
  n,
  geometry,
  material,
  order = 0,
  at,
}: {
  n: number;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  order?: number;
  at: (i: number, t: number, o: THREE.Object3D) => boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const m = ref.current!;
    let any = false;
    for (let i = 0; i < n; i++) {
      const shown = at(i, now.t, o);
      any ||= shown;
      if (!shown) o.scale.setScalar(1e-6);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.visible = any;
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, n]}
      frustumCulled={false}
      renderOrder={order}
    />
  );
}

/** One water molecule, about 1 across: an oxygen atom with two hydrogen atoms. */
function moleculeGeometry() {
  const ball = (r: number) => new THREE.IcosahedronGeometry(r, 2);
  const a = (52 * Math.PI) / 180;
  return mergeColored([
    { geometry: ball(0.36), color: '#58b7ff' },
    {
      geometry: ball(0.22),
      color: '#ffffff',
      position: [0.36 * Math.sin(a), 0.36 * Math.cos(a), 0],
    },
    {
      geometry: ball(0.22),
      color: '#ffffff',
      position: [-0.36 * Math.sin(a), 0.36 * Math.cos(a), 0],
    },
  ]);
}

/** keeps a molecule of the room air out of the two calorimeters */
function outside(p: THREE.Vector3) {
  for (const c of [LAYOUT.calorimeter, LAYOUT.reference]) {
    if (p.y > c.y + 0.085) continue;
    const dx = p.x - c.x;
    const dz = p.z - c.z;
    const r = Math.hypot(dx, dz);
    const min = WALL + 0.004;
    if (r < min) {
      const k = min / Math.max(1e-4, r);
      p.x = c.x + dx * k;
      p.z = c.z + dz * k;
    }
  }
}

const FREE = 64;
const HITS = 14;
/** where on the cut wall's outer face a molecule settles, height above the calorimeter's bottom */
const hitY = (i: number) => 0.006 + 0.047 * frac(i * 0.618 + 0.2);

/** a molecule on its straight way to the wall: s = 0 far out, 1 at the wall */
const onTheWay = (j: number, s: number, out: THREE.Vector3) =>
  out.set(
    WALL + 0.002 + 0.075 * (1 - s),
    LAYOUT.calorimeter.y + hitY(j) + 0.05 * (rnd(j, 7) - 0.4) * (1 - s),
    0.004 + 0.02 * rnd(j, 8) * (1 - s),
  );
const wayOf = (j: number, t: number) => frac((t - 5.6) * 0.55 + j / HITS);

/** the order in which the empty places close as the sample cools; the first TAKEN stay taken */
const ORDER = Array.from({ length: PLACES }, (_, i) => i).sort((a, b) => rnd(a, 9) - rnd(b, 9));
const cell = (i: number): [number, number] => {
  const j = ORDER[i]!;
  return [((j % COLS) - (COLS - 1) / 2) * PITCH, (Math.floor(j / COLS) - (ROWS - 1) / 2) * PITCH];
};

/** the same molecules spread evenly over the box when no place is empty: rows of 3, 3, 2, 3, 3 */
const spread = (m: number): [number, number] => {
  const rows = [3, 3, 2, 3, 3];
  let row = 0;
  let k = RANK[m]!;
  while (k >= rows[row]!) k -= rows[row++]!;
  const n = rows[row]!;
  return [
    ((k + 0.5) / n - 0.5) * BOX.w * 0.98 + (row % 2 ? 0.0012 : -0.0012) * (n - 2),
    (row - 2) * PITCH,
  ];
};
/** nobody crosses the box: numbered from the bottom row up, left to right */
const RANK = Array.from({ length: TAKEN }, (_, m) => {
  const mine = ORDER[m]!;
  return ORDER.slice(0, TAKEN).filter((j) => j < mine).length;
});

const DROPS = 90;
/** dew on the outer wall, as high as the water inside: angle round the axis, and height */
const dropSpots = Array.from({ length: DROPS }, (_, i) => ({
  a: i < HITS ? 0.02 * (rnd(i, 1) - 0.5) : -0.35 + (Math.PI + 0.7) * rnd(i, 1),
  y: i < HITS ? hitY(i) : 0.004 + 0.05 * rnd(i, 2),
  s: 0.6 + 0.6 * rnd(i, 3),
}));

export function Stage({ lite, clock }: { lite: boolean; clock: { t: number } }) {
  useFrame(() => {
    now.t = clock.t;
  }, -3);
  const views = useMemo(() => createViews(), []);
  const dry = useMemo(() => createViews().calorimeter, []);
  const thermo = useRef<THREE.Group>(null);
  const stand = useRef<THREE.Group>(null);
  useFrame(() => {
    const r = rig(now.t);
    const c = views.calorimeter;
    c.waterLevel = r.level;
    c.cutaway = r.cut;
    // the shine goes dull; the drops below are drawn larger than a film's
    c.dew = 0.78 * r.dew;
    c.stirOffset = r.stir;
    views.calThermo.temp = r.thermo;
    views.ice.inWater = r.ice.map((m) => Math.cbrt(m / 917));
    thermo.current!.position.y = THERMO_IN.y + r.lift;
    stand.current!.rotation.y = 1.15 * r.behind;
  }, -1);
  const kit = useMemo(() => {
    const glow = (color: string, opacity = 1) =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity,
        fog: false,
        depthWrite: opacity === 1,
      });
    return {
      molecule: moleculeGeometry(),
      moleculeMat: new THREE.MeshLambertMaterial({
        vertexColors: true,
        fog: false,
        emissive: '#1d4f78',
      }),
      ring: new THREE.TorusGeometry(0.42, 0.045, 6, 20),
      ringMat: glow('#cfe6f2', 0.75),
      drop: new THREE.IcosahedronGeometry(0.5, 2),
      dropMat: new THREE.MeshPhongMaterial({
        color: '#9fdcff',
        emissive: '#2c6a8e',
        specular: '#ffffff',
        shininess: 80,
        transparent: true,
        opacity: 0.88,
        fog: false,
      }),
      cube: new THREE.BoxGeometry(1, 1, 1),
      cubeMat: new THREE.MeshLambertMaterial({
        color: COLORS.ice,
        emissive: '#9cc9e0',
        emissiveIntensity: 0.3,
      }),
    };
  }, []);
  const surface = () => CAL.bottom + views.calorimeter.waterLevel;
  /** the two samples: 0 stays in the room, 1 goes to the wall */
  const box = (k: number, t: number) => {
    const r = rig(t);
    return { show: k ? r.twin : r.box, u: k ? nearWall(t) : 0, temp: k ? airTemp(t) : P.theta };
  };
  return (
    <>
      <FilmSet
        clock={now}
        lite={lite}
        duration={DURATION}
        shotAt={shotAt}
        dark={(t) => rig(t).dark}
        depth={(t) => 0.34 - 0.16 * THREE.MathUtils.smootherstep(t, 5.6, 7)}
      />
      {/* the practical's light from the front, for the shine of the polished walls */}
      <pointLight position={[0.15, 0.35, 0.45]} intensity={0.6} distance={2} />
      <Room />
      <FilmItem
        clock={now}
        at={LAYOUT.supports}
        tray={TRAY.supports}
        away={(t) => away('supports', t)}
      >
        <WoodenSupports />
        <group position={LAYOUT.supportsB.toArray()}>
          <WoodenSupports />
        </group>
      </FilmItem>
      <FilmItem
        clock={now}
        at={LAYOUT.calorimeter}
        tray={TRAY.calorimeter}
        away={(t) => away('calorimeter', t)}
      >
        <Calorimeter view={views.calorimeter} polished lid={false} gauzeStirrer />
        <IceInWater view={views.ice} surfaceY={surface} visible={() => true} />
      </FilmItem>
      <FilmItem
        clock={now}
        at={LAYOUT.reference}
        tray={TRAY.reference}
        away={(t) => away('reference', t)}
      >
        <Calorimeter view={dry} polished lid={false} stirrer={false} />
      </FilmItem>
      <FilmItem
        clock={now}
        at={LAYOUT.iceBowl}
        tray={TRAY.iceBowl}
        away={(t) => away('iceBowl', t)}
      >
        <IceBowl />
      </FilmItem>
      <FilmItem clock={now} at={SCREEN_WAITS} tray={TRAY.screen} away={(t) => away('screen', t)}>
        <GlassSheet />
      </FilmItem>
      <group position={LAYOUT.fan.toArray()}>
        <DeskFan isOn={() => false} />
      </group>
      {/* the stand is turned about the thermometer it holds, behind the calorimeter */}
      <group ref={stand} position={[THERMO_IN.x, 0, THERMO_IN.z]}>
        <group position={[LAYOUT.clampStand.x - THERMO_IN.x, 0, LAYOUT.clampStand.z - THERMO_IN.z]}>
          <ClampStand armLength={LAYOUT.clampStand.x - THERMO_IN.x} clampY={CLAMP_Y} />
        </group>
      </group>
      <group ref={thermo} position={THERMO_IN.toArray()}>
        <Thermometer spec={SPEC} view={views.calThermo} />
      </group>
      <group position={LAYOUT.beakerRest.toArray()}>
        <Beaker view={views.beaker} streamLength={0.1} />
      </group>

      {/* pieces of ice on their way into the water */}
      <Many
        n={ICE_AT.length}
        geometry={kit.cube}
        material={kit.cubeMat}
        at={(i, t, o) => {
          const s = (t - ICE_AT[i]! + 0.4) / 0.4;
          if (s <= 0 || s >= 1) return false;
          const y1 = LAYOUT.calorimeter.y + surface();
          o.position.set(-0.012 + 0.018 * rnd(i, 1), y1 + 0.13 * (1 - s * s), 0.012);
          o.rotation.set(i + 3 * s, i * 2, 2 * s);
          o.scale.setScalar(0.0125);
          return true;
        }}
      />

      {/* vapour of the room air: single molecules, very much enlarged; then those that reach the
          cold wall; then the taken places of the two samples */}
      <Many
        n={FREE + HITS + 2 * TAKEN}
        geometry={kit.molecule}
        material={kit.moleculeMat}
        order={3}
        at={(i, t, o) => {
          const r = rig(t);
          o.rotation.set(t * (0.7 + rnd(i, 5)) + i, t * (0.5 + rnd(i, 6)) + i * 2, i);
          if (i < FREE) {
            if (r.vapour < 0.01) return false;
            const v = (k: number) => 0.05 + 0.05 * rnd(i, k);
            o.position.set(
              -0.17 + 0.32 * bounce(rnd(i, 1) + v(4) * 0.7 * t),
              0.012 + 0.2 * bounce(rnd(i, 2) + v(5) * t),
              -0.055 + 0.12 * bounce(rnd(i, 3) + v(6) * 1.4 * t),
            );
            outside(o.position);
            o.scale.setScalar(SIZE * r.vapour);
            return true;
          }
          if (i < FREE + HITS) {
            // straight to the wall, and into a drop there
            const j = i - FREE;
            const s = wayOf(j, t);
            if (r.toWall < 0.01) return false;
            onTheWay(j, s, o.position);
            o.scale.setScalar(SIZE * 1.1 * r.toWall * Math.min(1, s * 6, (1 - s) * 12));
            return true;
          }
          const k = i - FREE - HITS < TAKEN ? 0 : 1;
          const b = box(k, t);
          if (b.show < 0.01) return false;
          const m = (i - FREE - HITS) % TAKEN;
          const [x0, y0] = cell(m);
          const [x1, y1] = spread(m);
          const x = x0 + (x1 - x0) * b.u;
          const y = y0 + (y1 - y0) * b.u;
          o.position.copy(boxAt(b.u));
          // they move in their places: slower in cooler air is too little to be seen
          o.position.x += x + 0.0011 * Math.sin(t * (4 + 2 * rnd(m, 1)) + m);
          o.position.y += y + 0.0011 * Math.sin(t * (4 + 2 * rnd(m, 2)) + 2 * m);
          o.scale.setScalar(SIZE * 1.15 * b.show);
          return true;
        }}
      />
      {/* empty places: room for more vapour; they close as the sample cools */}
      <Many
        n={2 * (PLACES - TAKEN)}
        geometry={kit.ring}
        material={kit.ringMat}
        order={3}
        at={(i, t, o) => {
          const n = PLACES - TAKEN;
          const b = box(i < n ? 0 : 1, t);
          if (b.show < 0.01) return false;
          // number m counts from the first empty place; the last ones close first
          const m = TAKEN + (i % n);
          const open = Math.min(1, Math.max(0, places(b.temp) - m));
          if (open < 0.06) return false;
          const [x, y] = cell(m);
          o.position.copy(boxAt(b.u));
          o.position.x += x;
          o.position.y += y;
          o.rotation.set(0, 0, 0);
          // "if saturated": the room's empty places are counted in
          o.scale.setScalar(PITCH * 0.8 * open * b.show * (1 + 0.22 * callOut(t)));
          return true;
        }}
      />
      {/* their tracks */}
      <Beams
        clock={now}
        n={HITS}
        color="#7cc8f5"
        opacity={0.45}
        at={(j, t, out) => {
          const s = wayOf(j, t);
          const r = rig(t);
          if (r.toWall < 0.5 || s < 0.05 || s > 0.97) return false;
          onTheWay(j, s, out.a);
          onTheWay(j, Math.max(0, s - 0.22), out.b);
          out.w = 0.0009;
          return true;
        }}
      />
      <Beams
        clock={now}
        n={24}
        color="#a9c9d8"
        opacity={0.7}
        at={(i, t, out) => {
          const b = box(Math.floor(i / 12), t);
          if (b.show < 0.01) return false;
          const e = i % 12;
          const c = boxAt(b.u);
          const axis = Math.floor(e / 4);
          const p = e & 1 ? 0.5 : -0.5;
          const q = e & 2 ? 0.5 : -0.5;
          const size = [BOX.w, BOX.h, BOX.d];
          const rest = [0, 1, 2].filter((x) => x !== axis);
          const put = (v: THREE.Vector3, along: number) => {
            const d = [0, 0, 0];
            d[axis] = along * size[axis]! * b.show;
            d[rest[0]!] = p * size[rest[0]!]!;
            d[rest[1]!] = q * size[rest[1]!]!;
            v.set(c.x + d[0]!, c.y + d[1]!, c.z + d[2]!);
          };
          put(out.a, -0.5);
          put(out.b, 0.5);
          out.w = 0.0006;
          return true;
        }}
      />
      {/* dew: drops on the outside of the cold wall, larger as the film grows */}
      <Many
        n={DROPS}
        geometry={kit.drop}
        material={kit.dropMat}
        order={4}
        at={(i, t, o) => {
          const r = rig(t);
          const d = dropSpots[i]!;
          const big = Math.cbrt(Math.max(0, r.dew - 0.12 - 0.25 * rnd(i, 4)));
          const grown = i < HITS ? 1 + 0.5 * THREE.MathUtils.smoothstep(t, 5.8, 8.2) : 1;
          const z = Math.sin(d.a) * WALL;
          // the drops go with the front half when it is cut away
          if (big < 0.05 || z > 0.004 + 0.09 * (1 - r.cut)) return false;
          o.position.set(Math.cos(d.a) * WALL, LAYOUT.calorimeter.y + d.y, z);
          o.rotation.set(0, -d.a, 0);
          const s = 0.0048 * d.s * big * grown;
          o.scale.set(s * 0.6, s * 1.1, s);
          return true;
        }}
      />
    </>
  );
}
