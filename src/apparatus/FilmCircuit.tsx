/**
 * Pieces of the circuit films (sheets 33, 35, 37): the student-to-be's wires, arrowheads that move
 * with the current, slopes of light whose height is the potential, items that fly to the tray, and
 * the galvanometer turned to the camera. Everything is posed from the film's time.
 */
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeColored } from './geometry';
import { BOX, Galvanometer, type GalvoView } from './MetreBridge';
import type { FilmClock } from './FilmSet';
import { wirePts, type Track } from './filmWires';

export interface FilmWire {
  a: THREE.Vector3;
  b: THREE.Vector3;
  color: string;
  rise?: number;
}

/** All fixed connecting wires in one draw call; `show` 1 = there, 0 = not wired yet (step 1). */
export function FilmWires({
  clock,
  wires,
  show,
}: {
  clock: FilmClock;
  wires: readonly FilmWire[];
  show: (t: number) => number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const kit = useMemo(
    () => ({
      geom: mergeColored(
        wires.map((w) => ({
          geometry: new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(wirePts(w.a, w.b, w.rise ?? 0.06, 10)),
            20,
            0.0017,
            6,
            false,
          ),
          color: w.color,
        })),
      ),
      mat: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }),
    }),
    [wires],
  );
  useFrame(() => {
    const s = show(clock.t);
    ref.current!.visible = s > 0.01;
    kit.mat.opacity = s;
  });
  return <mesh ref={ref} geometry={kit.geom} material={kit.mat} />;
}

/**
 * The current: arrowheads evenly spaced along a path. `moved(t)`: how far they have gone, m (the
 * current's integral, so they turn round when it does); `size(t)`: 0 while no current flows.
 */
export function Current({
  clock,
  track,
  n,
  color,
  moved,
  size,
  s = 0.015,
  onTop = false,
}: {
  clock: FilmClock;
  /** the path; a function when it moves with the jockey */
  track: Track | ((t: number) => Track);
  /** how many arrowheads stand on the path */
  n: number;
  color: string;
  moved: (t: number) => number;
  /** 0 … 1; a negative sign turns the arrowheads round */
  size: (t: number) => number;
  s?: number;
  onTop?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(() => {
    const geom = new THREE.ConeGeometry(0.36, 1, 10);
    geom.rotateZ(-Math.PI / 2);
    return {
      geom,
      mat: new THREE.MeshBasicMaterial({
        color,
        fog: false,
        toneMapped: false,
        depthTest: !onTop,
        transparent: onTop,
      }),
      o: new THREE.Object3D(),
      d: new THREE.Vector3(),
      x: new THREE.Vector3(1, 0, 0),
    };
  }, [color, onTop]);
  useFrame(() => {
    const m = ref.current!;
    const k = size(clock.t);
    m.visible = Math.abs(k) > 0.02;
    if (!m.visible) return;
    const { o, d, x } = kit;
    const path = typeof track === 'function' ? track(clock.t) : track;
    const q = moved(clock.t) / path.length;
    for (let i = 0; i < n; i++) {
      const u = (((q + i / n) % 1) + 1) % 1;
      path.at(u * path.length, o.position, d);
      if (k < 0) d.negate();
      o.quaternion.setFromUnitVectors(x, d);
      // they fade in and out at the ends of the path
      const end = Math.min(1, u * n * 1.5, (1 - u) * n * 1.5);
      o.scale.setScalar(Math.max(1e-6, s * Math.min(1, Math.abs(k)) * end));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[kit.geom, kit.mat, n]}
      frustumCulled={false}
      renderOrder={onTop ? 7 : 3}
    />
  );
}

/** One piece of a slope: from a to b on the bench, `ha`, `hb` its height there. */
export interface SlopePiece {
  a: THREE.Vector3;
  b: THREE.Vector3;
  ha: number;
  hb: number;
}

const HIGH = new THREE.Color('#ffb52e');
const MIDDLE = new THREE.Color('#ff5f8f');
const LOW = new THREE.Color('#2f7bff');
/** the colour of a potential: 1 = the highest … 0 = the lowest */
export const potentialColor = (u: number, out: THREE.Color) =>
  u > 0.5 ? out.lerpColors(MIDDLE, HIGH, u * 2 - 1) : out.lerpColors(LOW, MIDDLE, u * 2);

/**
 * A curtain of light over a conductor: its height is the potential there. `grow` 0 … 1 raises it.
 * The upper edge is a bright line; high is warm, low is cool.
 */
export function Slope({
  clock,
  pieces,
  top,
  grow,
  opacity = 0.5,
  edge = 0.005,
}: {
  clock: FilmClock;
  pieces: readonly SlopePiece[];
  /** the height that counts as "high" for the colour */
  top: number;
  grow: (t: number) => number;
  opacity?: number;
  edge?: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const kit = useMemo(() => {
    const c = new THREE.Color();
    const pos: number[] = [];
    const col: number[] = [];
    const vert = (p: THREE.Vector3, h: number, alpha: number, full: number) => {
      pos.push(p.x, p.y + h, p.z);
      potentialColor(full / top, c);
      col.push(c.r, c.g, c.b, alpha);
    };
    for (const { a, b, ha, hb } of pieces) {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const [u, w] = [i / n, (i + 1) / n];
        const [p, q] = [a.clone().lerp(b, u), a.clone().lerp(b, w)];
        const [hp, hq] = [ha + (hb - ha) * u, ha + (hb - ha) * w];
        vert(p, 0, 0.12, hp);
        vert(q, 0, 0.12, hq);
        vert(q, hq, 1, hq);
        vert(p, 0, 0.12, hp);
        vert(q, hq, 1, hq);
        vert(p, hp, 1, hp);
      }
    }
    const curtain = new THREE.BufferGeometry();
    curtain.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    curtain.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    // the bright edge: one box per piece, coloured by its height
    const e = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ fog: false, toneMapped: false }),
      pieces.length * 6,
    );
    e.frustumCulled = false;
    e.renderOrder = 2;
    return {
      curtain,
      mat: new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
      e,
      o: new THREE.Object3D(),
    };
  }, [pieces, top, opacity]);
  useFrame(() => {
    const g = grow(clock.t);
    ref.current!.visible = g > 0.01;
    if (g <= 0.01) return;
    kit.mat.opacity = opacity * Math.min(1, g * 1.5);
    const { e, o } = kit;
    const x = new THREE.Vector3(1, 0, 0);
    const c = new THREE.Color();
    let i = 0;
    for (const p of pieces)
      for (let j = 0; j < 6; j++) {
        const at = (u: number) => {
          const v = p.a.clone().lerp(p.b, u);
          v.y += (p.ha + (p.hb - p.ha) * u) * g;
          return v;
        };
        const [a, b] = [at(j / 6), at((j + 1) / 6)];
        const len = a.distanceTo(b);
        o.position.copy(a).add(b).multiplyScalar(0.5);
        o.quaternion.setFromUnitVectors(x, b.sub(a).divideScalar(len || 1));
        o.scale.set(len + edge * 0.6, edge, edge);
        o.updateMatrix();
        e.setMatrixAt(i, o.matrix);
        e.setColorAt(i, potentialColor((p.ha + (p.hb - p.ha) * ((j + 0.5) / 6)) / top, c));
        i++;
      }
    e.instanceMatrix.needsUpdate = true;
    if (e.instanceColor) e.instanceColor.needsUpdate = true;
  });
  return (
    <group ref={ref}>
      <Curtain geom={kit.curtain} mat={kit.mat} grow={grow} clock={clock} pieces={pieces} />
      <primitive object={kit.e} />
    </group>
  );
}

/** The curtain itself, raised from its foot. */
function Curtain({
  geom,
  mat,
  grow,
  clock,
  pieces,
}: {
  geom: THREE.BufferGeometry;
  mat: THREE.Material;
  grow: (t: number) => number;
  clock: FilmClock;
  pieces: readonly SlopePiece[];
}) {
  const ref = useRef<THREE.Mesh>(null);
  const foot = pieces[0]!.a.y;
  useFrame(() => {
    const g = Math.max(0.001, grow(clock.t));
    ref.current!.scale.y = g;
    ref.current!.position.y = foot * (1 - g);
  });
  return <mesh ref={ref} geometry={geom} material={mat} renderOrder={1} frustumCulled={false} />;
}

/** An item at its place in the film (perhaps turned to the camera), at the end in the tray. */
export function Prop({
  clock,
  at,
  tray,
  turn = 0,
  away,
  children,
}: {
  clock: FilmClock;
  at: THREE.Vector3 | ((t: number) => THREE.Vector3);
  tray: THREE.Vector3;
  turn?: number | ((t: number) => number);
  away: (t: number) => number;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current!;
    const u = away(clock.t);
    g.position.lerpVectors(typeof at === 'function' ? at(clock.t) : at, tray, u);
    g.position.y += 0.09 * Math.sin(Math.PI * u);
    g.rotation.y = (typeof turn === 'function' ? turn(clock.t) : turn) * (1 - u);
  });
  return <group ref={ref}>{children}</group>;
}

/**
 * Poses one moving child of a shared part (a key's plug, a box's plug, a lever) from the film's
 * time. The parts ease their own moves with the frame time, which a film cannot seek through; the
 * parent's frame callback runs after the part's own, so this pose stands.
 */
export function Posed({
  clock,
  child,
  pose,
  children,
}: {
  clock: FilmClock;
  /** which child of the part's own group moves */
  child: number;
  pose: (t: number, o: THREE.Object3D) => void;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = ref.current!.children[0]?.children[child];
    if (o) pose(clock.t, o);
  });
  return <group ref={ref}>{children}</group>;
}

/** A plug key's (or the protective resistor's) plug: `open` 0 = in, 1 = out (step 1). */
export const plugPose =
  (open: (t: number) => number, seat: readonly [number, number, number] = [0, 0.022, 0]) =>
  (t: number, o: THREE.Object3D) => {
    const u = open(t);
    o.position.set(seat[0] + u * 0.004, seat[1] + u * 0.024, seat[2] + u * 0.02);
    o.rotation.x = u;
  };

/** Plug i of a resistance box with n coils: `out` 0 = in, 1 = pulled out. */
export const boxPlugPose = (i: number, n: number, out: (t: number) => number) => {
  const x = -((n - 1) * 0.0145) / 2 + i * 0.0145;
  return (t: number, o: THREE.Object3D) => {
    const u = out(t);
    o.position.set(x, BOX.h + 0.006 + u * 0.028, -0.006 + u * 0.03);
    o.rotation.x = u * 1.1;
  };
};

/** The galvanometer with a needle bright enough to be read on a phone. */
export function FilmGalvo({
  clock,
  needle,
  glow,
}: {
  clock: FilmClock;
  needle: (t: number) => number;
  /** 0 = as in the lab */
  glow: (t: number) => number;
}) {
  const view = useMemo<GalvoView>(() => ({ needle: 0 }), []);
  const ref = useRef<THREE.Group>(null);
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#e0321c', fog: false, transparent: true }),
    [],
  );
  useFrame(() => {
    view.needle = needle(clock.t);
    ref.current!.rotation.y = -(view.needle / 30) * (Math.PI / 4);
    mat.opacity = glow(clock.t);
    ref.current!.visible = mat.opacity > 0.01;
  }, -1);
  return (
    <>
      <Galvanometer view={view} />
      <group ref={ref} position={[0, 0.0424, 0.026]}>
        <mesh material={mat} position={[0, 0, -0.023]}>
          <boxGeometry args={[0.0034, 0.0012, 0.046]} />
        </mesh>
        <mesh material={mat}>
          <cylinderGeometry args={[0.005, 0.005, 0.0014, 14]} />
        </mesh>
      </group>
    </>
  );
}

/** The wall and the shelf sink into the dark too: a dark curtain in front of them. */
export function Backdrop({ clock, dark }: { clock: FilmClock; dark: (t: number) => number }) {
  const ref = useRef<THREE.Mesh>(null);
  const kit = useMemo(() => {
    const low = new THREE.PlaneGeometry(4, 0.5).translate(0, 0.25, -0.345);
    const high = new THREE.PlaneGeometry(4, 2).translate(0, 1.5, -0.2);
    return {
      geom: mergeColored([
        { geometry: low, color: '#07161f' },
        { geometry: high, color: '#07161f' },
      ]),
      mat: new THREE.MeshBasicMaterial({
        color: '#07161f',
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    };
  }, []);
  useFrame(() => {
    const d = dark(clock.t);
    ref.current!.visible = d > 0.01;
    kit.mat.opacity = 0.93 * d;
  });
  return <mesh ref={ref} geometry={kit.geom} material={kit.mat} renderOrder={-1} />;
}
