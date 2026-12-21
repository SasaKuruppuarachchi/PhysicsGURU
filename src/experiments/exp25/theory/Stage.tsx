/** The practical's own bench, posed from the story time, with the gas made visible in the bulb. */
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import { Tripod } from '../../../apparatus/Tripod';
import { Burner } from '../../../apparatus/Burner';
import { Thermometer } from '../../../apparatus/Thermometer';
import { WaterBath } from '../../../apparatus/WaterBath';
import { C_TOP_MM, Manometer } from '../../../apparatus/Manometer';
import { Beams, FilmItem, FilmSet, Flow, type FilmClock } from '../../../apparatus/FilmSet';
import { mergeColored } from '../../../apparatus/geometry';
import { COLORS, glass, lambert, vertexColored, water } from '../../../apparatus/palette';
import { STEAM_THERMOMETER } from '../../../sim/instruments';
import { GAS_PARAMS } from '../../../sim/gasParams';
import { useRun } from '../run';
import {
  BATH_TRIPOD_H,
  BEAKER_BASE,
  BULB_AT,
  BULB_R,
  C_TOP_WORLD,
  LAYOUT,
  THERMO_AT,
  TRAY,
  TRAY_POSE,
} from '../scene/layout';
import {
  away,
  BACK,
  bracketOn,
  bulbLift,
  C_AXIS,
  dark,
  depth,
  DURATION,
  hAt,
  heat,
  inside,
  lit,
  M_AXIS,
  manometer,
  markOn,
  push,
  shotAt,
  speed,
  theta,
  THETA,
  way,
  yMm,
} from './story';

const P_MM = GAS_PARAMS.pointerMm;
const lerp = THREE.MathUtils.lerp;
const COOL = new THREE.Color('#9fdcff');
const HOT = new THREE.Color('#ffb347');
/** out of the picture until it goes to its tray */
const WAIT = new THREE.Vector3(-0.68, 0, -0.26);
/** 0 → 1 as the instruments go to what the student will read first */
const first = (t: number) => THREE.MathUtils.smootherstep(t, BACK + 0.3, DURATION - 0.4);

// ---------- the gas ----------
const N = 30;
const MOLECULE = 0.0014;
/** a molecule's speed at θR, m/s of the film (slowed down and drawn far too big) */
const V0 = 0.05;
const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/**
 * Inside a ball a molecule that bounces off the wall stays in one plane, and all its chords are
 * equally long: its place is known at any time without stepping.
 */
const PATHS = Array.from({ length: N }, (_, i) => {
  const n = new THREE.Vector3(rnd(i, 1) - 0.5, rnd(i, 2) - 0.5, rnd(i, 3) - 0.5).normalize();
  const e1 = new THREE.Vector3(0.3, 1, 0.2).cross(n).normalize();
  const turn = 1.7 + 1.1 * rnd(i, 4);
  const r = BULB_R - MOLECULE - 0.0006;
  return {
    e1,
    e2: n.clone().cross(e1),
    turn,
    r,
    len: 2 * r * Math.sin(turn / 2),
    from: 6.283 * rnd(i, 5),
    start: 0.2 * rnd(i, 6),
    v: V0 * (0.75 + 0.5 * rnd(i, 7)),
  };
});
const wall = (p: (typeof PATHS)[number], k: number, r: number, out: THREE.Vector3) => {
  const a = p.from + k * p.turn;
  return out
    .copy(p.e1)
    .multiplyScalar(r * Math.cos(a))
    .addScaledVector(p.e2, r * Math.sin(a));
};

/** Molecules with their trails (as long as they are fast) and a flash where one hits the glass. */
function Gas({ clock }: { clock: FilmClock }) {
  const balls = useRef<THREE.InstancedMesh>(null);
  const flashes = useRef<THREE.InstancedMesh>(null);
  const trails = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(() => {
    const m = (o: THREE.MeshBasicMaterialParameters) =>
      new THREE.MeshBasicMaterial({
        fog: false,
        transparent: true,
        depthTest: false,
        toneMapped: false,
        ...o,
      });
    return {
      ball: m({ color: '#ffffff' }),
      trail: m({ opacity: 0.4 }),
      flash: m({ blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
      ring: new THREE.RingGeometry(0.72, 1, 24),
      rod: new THREE.CylinderGeometry(0.45, 0.05, 1, 6).rotateZ(-Math.PI / 2),
      o: new THREE.Object3D(),
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      d: new THREE.Vector3(),
      x: new THREE.Vector3(1, 0, 0),
      z: new THREE.Vector3(0, 0, 1),
      c: new THREE.Color(),
    };
  }, []);
  useFrame(() => {
    const t = clock.t;
    const show = inside(t);
    const { o, a, b, d, x, z, c } = kit;
    const w = way(t);
    const v = speed(theta(t));
    const k = heat(t);
    kit.ball.color.lerpColors(COOL, HOT, Math.min(1, 1.7 * k));
    kit.trail.color.copy(kit.ball.color);
    for (const r of [balls, flashes, trails]) r.current!.visible = show > 0.01;
    if (show <= 0.01) return;
    PATHS.forEach((p, i) => {
      const s = p.start + p.v * w;
      const j = Math.floor(s / p.len);
      const u = s / p.len - j;
      wall(p, j, p.r, a);
      wall(p, j + 1, p.r, b);
      d.subVectors(b, a).divideScalar(p.len);
      o.position.copy(a).addScaledVector(d, u * p.len);
      o.quaternion.identity();
      o.scale.setScalar(MOLECULE * show);
      o.updateMatrix();
      balls.current!.setMatrixAt(i, o.matrix);
      const tail = Math.min(u * p.len, p.v * v * 0.16);
      o.position.addScaledVector(d, -tail / 2);
      o.quaternion.setFromUnitVectors(x, d);
      o.scale.set(Math.max(1e-6, tail), MOLECULE * 1.7 * show, MOLECULE * 1.7 * show);
      o.updateMatrix();
      trails.current!.setMatrixAt(i, o.matrix);
      // the last hit: a ring that opens on the glass; a harder hit makes a bigger one
      const age = (u * p.len) / (p.v * v) / 0.22;
      wall(p, j, BULB_R, o.position);
      o.quaternion.setFromUnitVectors(z, d.copy(o.position).normalize());
      o.scale.setScalar(age < 1 ? show * lerp(0.0015, 0.0042, age) * (1 + 0.5 * k) : 1e-6);
      o.updateMatrix();
      flashes.current!.setMatrixAt(i, o.matrix);
      flashes.current!.setColorAt(i, c.set('#ffb74a').multiplyScalar(Math.max(0, 1 - age)));
    });
    for (const r of [balls, flashes, trails]) r.current!.instanceMatrix.needsUpdate = true;
    flashes.current!.instanceColor!.needsUpdate = true;
  });
  return (
    <group position={BULB_AT.toArray()}>
      <instancedMesh
        ref={trails}
        args={[kit.rod, kit.trail, N]}
        frustumCulled={false}
        renderOrder={5}
      />
      <instancedMesh
        ref={flashes}
        args={[kit.ring, kit.flash, N]}
        frustumCulled={false}
        renderOrder={5}
      />
      <instancedMesh
        ref={balls}
        args={[undefined, kit.ball, N]}
        frustumCulled={false}
        renderOrder={6}
      >
        <sphereGeometry args={[1, 14, 10]} />
      </instancedMesh>
    </group>
  );
}

/**
 * The push of the gas above the air's own (what the mercury column shows), as arrows: outward
 * all round the bulb, and down on the mercury in C. Their length follows the level difference.
 */
const ROUND = 12;
function Push({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.17);
    s.lineTo(0.55, 0.17);
    s.lineTo(0.55, 0.5);
    s.lineTo(1, 0);
    s.lineTo(0.55, -0.5);
    s.lineTo(0.55, -0.17);
    s.lineTo(0, -0.17);
    return {
      g: new THREE.ShapeGeometry(s),
      m: new THREE.MeshBasicMaterial({
        color: '#ff8a5c',
        fog: false,
        toneMapped: false,
        transparent: true,
        depthTest: false,
        side: THREE.DoubleSide,
      }),
      o: new THREE.Matrix4(),
      right: new THREE.Vector3(),
      up: new THREE.Vector3(),
      back: new THREE.Vector3(),
      d: new THREE.Vector3(),
      n: new THREE.Vector3(),
      p: new THREE.Vector3(),
    };
  }, []);
  useFrame(({ camera }) => {
    const t = clock.t;
    const on = push(t);
    const mesh = ref.current!;
    mesh.visible = on > 0.01;
    if (!mesh.visible) return;
    const { o, right, up, back, d, n, p } = kit;
    camera.matrixWorld.extractBasis(right, up, back);
    const { h, c } = manometer(t);
    const len = (0.0165 * h * on) / 150;
    for (let i = 0; i <= ROUND; i++) {
      if (i < ROUND) {
        const a = ((i + 0.5) / ROUND) * 2 * Math.PI;
        d.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
        p.copy(BULB_AT).addScaledVector(d, BULB_R + 0.001);
        n.crossVectors(back, d);
        o.makeBasis(
          d.clone().multiplyScalar(len),
          n.clone().multiplyScalar(0.008),
          back.clone().multiplyScalar(0.01),
        );
      } else {
        d.set(0, -1, 0);
        const l = len * 1.5;
        p.set(C_AXIS.x, yMm(c) + l, C_AXIS.z);
        n.crossVectors(back, d).normalize();
        o.makeBasis(
          d.clone().multiplyScalar(l),
          n.clone().multiplyScalar(0.012),
          back.clone().multiplyScalar(0.01),
        );
      }
      o.setPosition(p);
      mesh.setMatrixAt(i, o);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[kit.g, kit.m, ROUND + 1]}
      frustumCulled={false}
      renderOrder={7}
    />
  );
}

/** The bulb on its capillary: glass with a bright rim while one looks into it; it can be lifted. */
function Bulb({ clock }: { clock: FilmClock }) {
  const ball = useRef<THREE.Group>(null);
  const rod = useRef<THREE.Mesh>(null);
  const kit = useMemo(
    () => ({
      // the look of apparatus/Manometer.tsx's GasBulb
      body: new THREE.MeshLambertMaterial({
        color: '#cfe6f3',
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
      rim: new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        uniforms: { k: { value: 0 } },
        vertexShader:
          'varying float e; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); ' +
          'e = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))); ' +
          'gl_Position = projectionMatrix * p; }',
        fragmentShader:
          'uniform float k; varying float e; void main(){ ' +
          'gl_FragColor = vec4(0.82, 0.94, 1.0, k * (0.06 + 0.9 * pow(e, 3.0))); }',
      }),
    }),
    [],
  );
  useFrame(() => {
    const t = clock.t;
    const y = BULB_AT.y + bulbLift(t);
    ball.current!.position.y = y;
    const from = y + BULB_R * 0.9;
    rod.current!.scale.y = C_TOP_WORLD.y - from;
    rod.current!.position.y = (C_TOP_WORLD.y + from) / 2;
    const k = inside(t);
    kit.body.opacity = 0.6 - 0.48 * k;
    kit.rim.uniforms.k!.value = k;
  });
  const across = useMemo(() => BULB_AT.clone().setY(C_TOP_WORLD.y), []);
  const bend = useMemo(() => {
    const d = C_TOP_WORLD.clone().sub(across);
    const len = d.length();
    return {
      len,
      at: across.clone().add(C_TOP_WORLD).multiplyScalar(0.5),
      q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(len)),
    };
  }, [across]);
  return (
    <>
      <group ref={ball} position={BULB_AT.toArray()}>
        <mesh material={kit.body} renderOrder={3}>
          <sphereGeometry args={[BULB_R, 20, 14]} />
        </mesh>
        <mesh material={kit.rim} renderOrder={4}>
          <sphereGeometry args={[BULB_R, 32, 24]} />
        </mesh>
      </group>
      <mesh ref={rod} material={lambert(COLORS.glass)} position={[BULB_AT.x, 0, BULB_AT.z]}>
        <cylinderGeometry args={[0.0016, 0.0016, 1, 6]} />
      </mesh>
      <mesh
        material={lambert(COLORS.glass)}
        position={bend.at}
        quaternion={bend.q}
        scale={[1, bend.len, 1]}
      >
        <cylinderGeometry args={[0.0016, 0.0016, 1, 6]} />
      </mesh>
    </>
  );
}

/** The bath with clear water and glass while one looks into it. */
function Bath({ clock }: { clock: FilmClock }) {
  const ref = useRef<THREE.Group>(null);
  const kit = useMemo(() => ({ glass: glass().clone(), water: water().clone() }), []);
  useLayoutEffect(() => {
    const set = (name: string, m: THREE.Material) => {
      (ref.current!.getObjectByName(name) as THREE.Mesh).material = m;
    };
    set('bath_beaker', kit.glass);
    set('bath_water', kit.water);
  }, [kit]);
  useFrame(() => {
    const k = inside(clock.t);
    kit.glass.opacity = 0.35 - 0.2 * k;
    kit.water.opacity = 0.75 - 0.5 * k;
  });
  return (
    <group ref={ref} position={BEAKER_BASE.toArray()}>
      <WaterBath view={{ stirring: false }} coil={false} />
    </group>
  );
}

/** Marks on the tubes: P (a ring round C), M's level at each temperature, the new room in C. */
function Marks({ clock }: { clock: FilmClock }) {
  const rings = useRef<THREE.InstancedMesh>(null);
  const room = useRef<THREE.Mesh>(null);
  const kit = useMemo(
    () => ({
      g: new THREE.TorusGeometry(1, 0.13, 8, 28).rotateX(Math.PI / 2),
      m: new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }),
      room: new THREE.MeshBasicMaterial({
        color: '#ffb347',
        transparent: true,
        opacity: 0.85,
        fog: false,
        depthTest: false,
      }),
      o: new THREE.Object3D(),
    }),
    [],
  );
  useFrame(() => {
    const t = clock.t;
    const { o } = kit;
    const p = inside(t);
    for (let i = 0; i < 4; i++) {
      const on = i === 3 ? p : markOn(i, t);
      const axis = i === 3 ? C_AXIS : M_AXIS;
      o.position.set(axis.x, yMm(P_MM + (i === 3 ? 0 : hAt(THETA[i]!))), axis.z);
      o.scale.setScalar(on > 0.01 ? 0.0068 * (2 - on) : 1e-6);
      o.updateMatrix();
      rings.current!.setMatrixAt(i, o.matrix);
    }
    rings.current!.instanceMatrix.needsUpdate = true;
    const drop = (P_MM - manometer(t).c) / 1000;
    room.current!.visible = drop > 0.0005 && t < BACK;
    room.current!.scale.y = Math.max(1e-6, drop);
    room.current!.position.y = yMm(P_MM) - drop / 2;
  });
  return (
    <>
      <instancedMesh ref={rings} args={[kit.g, kit.m, 4]} frustumCulled={false} />
      <mesh
        ref={room}
        position={[C_AXIS.x, 0, C_AXIS.z]}
        material={kit.room}
        renderOrder={5}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.0036, 0.0036, 1, 12]} />
      </mesh>
    </>
  );
}

/** The drawn level difference: from C's level across to M, and up to M's level. */
const DASHES = 6;
function Bracket({ clock }: { clock: FilmClock }) {
  return (
    <Beams
      clock={clock}
      n={DASHES + 2}
      color="#a6e3ff"
      onTop
      at={(i, t, out) => {
        const on = bracketOn(t);
        if (on < 0.02) return false;
        const { c, m } = manometer(t);
        const x1 = M_AXIS.x + 0.016;
        const z = M_AXIS.z + 0.006;
        out.w = 0.0013 * on;
        if (i < DASHES) {
          const x = (u: number) => lerp(C_AXIS.x, x1, u);
          out.a.set(x((i + 0.1) / DASHES), yMm(c), z);
          out.b.set(x((i + 0.75) / DASHES), yMm(c), z);
        } else if (i === DASHES) {
          out.a.set(x1, yMm(c), z);
          out.b.set(x1, yMm(c + (m - c) * on), z);
        } else {
          out.a.set(M_AXIS.x, yMm(m), z);
          out.b.set(x1, yMm(m), z);
        }
        return true;
      }}
    />
  );
}

/** Gas in the capillary and above the mercury in C: one gas, one pressure. It is not heated. */
const LINK = 26;
function LinkGas({ clock }: { clock: FilmClock }) {
  const path = useMemo(() => {
    const p = new THREE.CurvePath<THREE.Vector3>();
    const top = BULB_AT.clone().setY(C_TOP_WORLD.y);
    p.add(new THREE.LineCurve3(BULB_AT.clone().add(new THREE.Vector3(0, BULB_R, 0)), top));
    p.add(new THREE.LineCurve3(top, C_TOP_WORLD));
    return p;
  }, []);
  const v = useMemo(() => new THREE.Vector3(), []);
  return (
    <Flow
      clock={clock}
      n={LINK}
      kind="bead"
      color="#9fdcff"
      at={(i, t, out) => {
        const on = THREE.MathUtils.smoothstep(t, 3.1 + i * 0.05, 3.4 + i * 0.05);
        const show = on * inside(t);
        if (show < 0.02) return false;
        if (i < LINK - 7) {
          const u = (i + 0.5 + 0.45 * Math.sin(t * (4 + 2 * rnd(i, 1)) + i)) / (LINK - 7);
          v.copy(path.getPointAt(Math.min(1, Math.max(0, u))));
          out.s = 0.0026 * show;
        } else {
          const y0 = yMm(manometer(t).c) + 0.002;
          const w = (0.9 + 0.5 * rnd(i, 2)) * t + rnd(i, 3) * 2;
          const u = Math.abs((w % 2) - 1);
          v.set(
            C_AXIS.x + 0.0022 * Math.sin(t * 5 + i * 2),
            lerp(y0, yMm(C_TOP_MM), u),
            C_AXIS.z + 0.0022 * Math.cos(t * 4 + i),
          );
          out.s = 0.0026 * show;
        }
        out.x = v.x;
        out.y = v.y;
        out.z = v.z;
        return true;
      }}
    />
  );
}

/** The board and the barometer: as in scene/Scene.tsx, which keeps them to itself. */
function HeatScreen() {
  const geom = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.006, 0.3, 0.22),
          color: COLORS.screen,
          position: [0, 0.165, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.05, 0.015, 0.2),
          color: COLORS.steelDark,
          position: [0, 0.0075, 0],
        },
      ]),
    [],
  );
  return <mesh geometry={geom} material={vertexColored()} castShadow />;
}
function Barometer() {
  const geom = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.14, 0.02, 0.1),
          color: COLORS.black,
          position: [0, 0.01, 0],
        },
        {
          geometry: new THREE.BoxGeometry(0.07, 0.92, 0.012),
          color: COLORS.wood,
          position: [0, 0.48, -0.012],
        },
        {
          geometry: new THREE.CylinderGeometry(0.022, 0.022, 0.04, 16),
          color: COLORS.steelDark,
          position: [0, 0.06, 0.006],
        },
      ]),
    [],
  );
  const col = useRun.getState().lab.hidden.atmosphere / 1000;
  return (
    <group position={LAYOUT.barometer.toArray()}>
      <mesh geometry={geom} material={vertexColored()} castShadow />
      <mesh material={glass()} position={[0, 0.5, 0.006]}>
        <cylinderGeometry args={[0.004, 0.004, 0.86, 10, 1, true]} />
      </mesh>
      <mesh material={lambert('#8e98a3')} position={[0, 0.07 + col / 2, 0.006]}>
        <cylinderGeometry args={[0.003, 0.003, col, 10]} />
      </mesh>
    </group>
  );
}

export function Stage({ lite, clock }: { lite: boolean; clock: FilmClock }) {
  const views = useMemo(
    () => ({
      burner: { lit: false, highlight: false },
      thermo: { temp: 27, highlight: false },
    }),
    [],
  );
  useFrame(() => {
    const t = clock.t;
    views.burner.lit = lit(t);
    views.thermo.temp = lerp(theta(t), useRun.getState().lab.bath.thermo, first(t));
  }, -1);
  const tubes = () => {
    const t = clock.t;
    const f = manometer(t);
    const lab = useRun.getState().lab;
    const l = lab.levels();
    const k = first(t);
    return {
      c: lerp(f.c, l.c, k),
      m: lerp(f.m, l.m, k),
      limb: lerp(f.limb, lab.state.limb, k),
      pointer: P_MM,
    };
  };
  return (
    <>
      <FilmSet
        clock={clock}
        lite={lite}
        duration={DURATION}
        shotAt={shotAt}
        dark={dark}
        depth={depth}
        light={{ sunAt: [-0.6, 1.4, 0.8], shadow: { x: 0.8, top: 1.1, bottom: -0.5 } }}
      />
      <Room />
      <group position={LAYOUT.bath.toArray()}>
        <Tripod height={BATH_TRIPOD_H} ringRadius={0.06} />
        <Burner view={views.burner} lite={lite} />
      </group>
      <Bath clock={clock} />
      <Bulb clock={clock} />
      <FilmItem
        clock={clock}
        at={THERMO_AT}
        tray={TRAY.thermo}
        pose={TRAY_POSE.thermo}
        away={(t) => away(t, 0)}
      >
        <Thermometer spec={STEAM_THERMOMETER} view={views.thermo} />
      </FilmItem>
      <FilmItem clock={clock} at={WAIT} tray={TRAY.screen} away={(t) => away(t, 0.1)}>
        <HeatScreen />
      </FilmItem>
      <group position={LAYOUT.manometer.toArray()}>
        <Manometer view={tubes} />
      </group>
      <Barometer />
      <Gas clock={clock} />
      <LinkGas clock={clock} />
      <Push clock={clock} />
      <Marks clock={clock} />
      <Bracket clock={clock} />
    </>
  );
}
