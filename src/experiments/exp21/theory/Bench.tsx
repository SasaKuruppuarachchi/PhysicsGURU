/**
 * The bench of sheets 21(i) and 21(ii) for their intros: the spectrometer, the lamp and the far
 * wall of the practical's own scene, posed from the film's time, and at the end exactly as the
 * student's own spectrometer stands. Also the films' prism, rays and coloured angles.
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import { glass } from '../../../apparatus/palette';
import {
  createSpectroView,
  SodiumLamp,
  Spectrometer,
  SPECTRO,
} from '../../../apparatus/Spectrometer';
import { Beams, FilmSet, Flow, type FilmClock } from '../../../apparatus/FilmSet';
import { linear, ramp } from '../../../apparatus/film';
import type { Shot } from '../../../engine/theory';
import { wrap180 } from '../../../sim/spectroCalc';
import { SCREW_AT, SCREWS } from '../../../sim/spectrometer';
import { FarView } from '../scene/FarView';
import { LAYOUT } from '../scene/layout';
import { spectro } from '../run';
import { EDGE, LENS_X, SIDE, world, type P2 } from './optics';

const DEG = Math.PI / 180;

/** The apparatus in the film, before it goes to its places for step 1. */
export interface Pose {
  telescope: number;
  table: number;
  /** the prism's apex, degrees seen from above */
  apex: number;
  lampOn: boolean;
  /** 0 = in the film, 1 = as step 1 finds it */
  home: number;
}

/** The set, lights included (the practical's own values), and everything standing on the bench. */
export function Bench({
  clock,
  lite,
  duration,
  shotAt,
  dark,
  pose,
}: {
  clock: FilmClock;
  lite: boolean;
  duration: number;
  shotAt: (t: number, w: number, h: number) => Shot;
  dark: (t: number) => number;
  pose: (t: number) => Pose;
}) {
  const view = useMemo(() => createSpectroView(), []);
  const lamp = useRef<THREE.Group>(null);
  useFrame(() => {
    const p = pose(clock.t);
    const b = spectro();
    const s = b.state;
    const u = p.home;
    const to = (from: number, rest: number) => from + (wrap180(rest) - from) * u;
    view.telescope = to(p.telescope, s.telescope);
    view.table = to(p.table, s.table);
    view.scaleRot = view.telescope + SPECTRO.v1At - b.hidden.scaleOffset;
    const slope = b.slope();
    view.slope = [slope[0] * u, slope[1] * u];
    view.screws = SCREWS.map((k) => ({ at: SCREW_AT[k], h: s.screws[k] * u }));
    const rest = u >= 1;
    view.prism = rest && s.prism ? s.prism.rot : null;
    view.lampOn = rest ? s.lampOn : p.lampOn;
    // the film draws its own rays; a replay from a lamp already lit ends with the lab's
    view.lit = rest && b.lit();
    view.beams = view.lit ? b.images().map((i) => i.at) : [];
    view.slit = s.slit;
    lamp.current!.position.lerpVectors(
      LAYOUT.lampAtSlit,
      s.lampAtSlit ? LAYOUT.lampAtSlit : LAYOUT.lampAside,
      u,
    );
  }, -1);
  return (
    <>
      <FilmSet
        clock={clock}
        lite={lite}
        duration={duration}
        shotAt={shotAt}
        dark={dark}
        light={{
          background: '#dfe7ea',
          hemi: 1.5,
          sun: 1.4,
          shadow: { x: 0.6, top: 0.6, bottom: -0.4 },
        }}
        depth={0.42}
      />
      <Room />
      <Spectrometer view={view} />
      <group ref={lamp}>
        <SodiumLamp view={view} />
      </group>
      <FarView axisY={SPECTRO.axisY} />
      <Prism clock={clock} pose={pose} />
    </>
  );
}

const TOP = 0.03;
/** the height of the prism's upper face */
export const PRISM_TOP = SPECTRO.tableY + 0.0025 + TOP;

/** The bench's prism with its edges drawn bright, to be seen in the dark; it is lifted away. */
function Prism({ clock, pose }: { clock: FilmClock; pose: (t: number) => Pose }) {
  const body = useRef<THREE.Mesh>(null);
  const corner = [0, 120, 240].map((a): P2 => [EDGE * Math.cos(a * DEG), EDGE * Math.sin(a * DEG)]);
  const g = useMemo(() => {
    const h = SIDE * Math.cos(30 * DEG);
    const s = new THREE.Shape();
    s.moveTo(EDGE, 0);
    s.lineTo(EDGE - h, SIDE / 2);
    s.lineTo(EDGE - h, -SIDE / 2);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: TOP, bevelEnabled: false }).rotateX(-Math.PI / 2);
  }, []);
  const y0 = SPECTRO.tableY + 0.0025;
  const lift = (t: number) => 0.3 * pose(t).home;
  /** gone before it could be cut off by the picture's edge */
  const size = (t: number) => 1 - ramp(pose(t).home, 0.25, 0.8);
  useFrame(() => {
    const t = clock.t;
    const b = body.current!;
    const k = size(t);
    b.visible = k > 0.01;
    b.position.y = y0 + lift(t);
    b.rotation.y = pose(t).apex * DEG;
    b.scale.setScalar(Math.max(k, 1e-3));
  });
  return (
    <>
      <mesh ref={body} geometry={g} material={glass()} />
      <Beams
        clock={clock}
        n={9}
        color="#bfe9ff"
        opacity={0.85}
        at={(i, t, out) => {
          const k = size(t);
          if (k <= 0.01) return false;
          const a = pose(t).apex * DEG;
          const put = (v: THREE.Vector3, j: number, y: number) => {
            const [x, z] = corner[j % 3]!;
            v.set(
              k * (x * Math.cos(a) - z * Math.sin(a)),
              y0 + lift(t) + y * k,
              -k * (x * Math.sin(a) + z * Math.cos(a)),
            );
          };
          const kind = Math.floor(i / 3);
          put(out.a, i, kind === 1 ? TOP : 0);
          put(out.b, kind === 2 ? i : i + 1, kind === 0 ? 0 : TOP);
          // the top's edges lead: the lower ones only close the shape
          out.w = kind === 0 ? 0.0004 : 0.0009;
          return true;
        }}
      />
    </>
  );
}

const LIGHT = '#ffc22e';
/** the beads run this far, then start again, m */
const RUN = 0.24;

/**
 * `n` rays along broken lines (all with `legs` pieces), lit from the start up to `head` metres,
 * with beads of light running along them.
 */
export function Rays({
  clock,
  n,
  legs,
  paths,
  head,
  shown,
  w = 0.0013,
}: {
  clock: FilmClock;
  n: number;
  legs: number;
  paths: (t: number) => P2[][];
  head: (t: number) => number;
  shown: (t: number) => number;
  w?: number;
}) {
  // one set of lines a frame, for all pieces
  const cache = useRef<{ t: number; lines: P2[][] }>({ t: -1, lines: [] });
  const lines = (t: number) => {
    if (cache.current.t !== t) cache.current = { t, lines: paths(t) };
    return cache.current.lines;
  };
  const len = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const mix = (a: P2, b: P2, u: number): P2 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const beads = n * 4;
  return (
    <>
      <Beams
        clock={clock}
        n={n * legs}
        color={LIGHT}
        opacity={0.95}
        at={(i, t, out) => {
          if (shown(t) <= 0.01) return false;
          const p = lines(t)[i % n]!;
          const leg = Math.floor(i / n);
          let left = head(t);
          for (let j = 0; j < leg; j++) left -= len(p[j]!, p[j + 1]!);
          if (left <= 0) return false;
          const [a, b] = [p[leg]!, p[leg + 1]!];
          out.a.copy(world(a));
          out.b.copy(world(mix(a, b, Math.min(1, left / len(a, b)))));
          out.w = w * shown(t);
          return true;
        }}
      />
      <Flow
        clock={clock}
        n={beads}
        kind="bead"
        color="#fff8dc"
        onTop={false}
        at={(i, t, out) => {
          if (shown(t) < 0.99) return false;
          const p = lines(t)[i % n]!;
          // the beads of one ray are evenly spaced; neighbours are out of step
          const lane = Math.floor(i / n) + (((i % n) * 0.37) % 1);
          let s = (t * 0.075 + (lane * RUN) / 4) % RUN;
          if (s > head(t)) return false;
          let j = 0;
          while (j < legs - 1 && s > len(p[j]!, p[j + 1]!)) s -= len(p[j]!, p[++j]!);
          if (s > len(p[j]!, p[j + 1]!)) return false; // in the telescope
          const at = world(mix(p[j]!, p[j + 1]!, s / len(p[j]!, p[j + 1]!)));
          out.x = at.x;
          out.y = at.y;
          out.z = at.z;
          out.s = w * 2.6;
          return true;
        }}
      />
    </>
  );
}

/** The light inside the collimator, seen through its tube: from the slit, wider, to the lens. */
export function InTube({ clock, heights }: { clock: FilmClock; heights: readonly number[] }) {
  const slit = world([SPECTRO.slitX, 0]);
  return (
    <Beams
      clock={clock}
      n={heights.length + 1}
      color={LIGHT}
      opacity={0.6}
      onTop
      at={(i, t, out) => {
        const on = inTube(t);
        const seen = 1 - ramp(t, 2, 2.6);
        if (on <= 0 || seen <= 0.01) return false;
        out.w = 0.0015 * seen;
        out.a.copy(slit);
        // the last piece: from the lamp's window to the slit
        if (i === heights.length) out.b.copy(world([LAYOUT.lampAtSlit.x + 0.033, 0]));
        else out.b.lerpVectors(slit, world([LENS_X, heights[i]!]), on);
        return true;
      }}
    />
  );
}
/** how far through the tube the light is, 0 … 1 */
export const inTube = (t: number) => linear(t, 0.1, 1.1);

/** A line of short pieces (no light goes there): the way the light would have gone. */
export function Broken({
  clock,
  line,
  color = '#ffffff',
  n = 9,
}: {
  clock: FilmClock;
  /** from, to, and how much of it is drawn */
  line: (t: number) => { a: P2; b: P2; on: number };
  color?: string;
  n?: number;
}) {
  return (
    <Beams
      clock={clock}
      n={n}
      color={color}
      opacity={0.8}
      at={(i, t, out) => {
        const { a, b, on } = line(t);
        if ((i + 0.55) / n > on) return false;
        out.a.lerpVectors(world(a), world(b), i / n);
        out.b.lerpVectors(world(a), world(b), (i + 0.55) / n);
        out.w = 0.0011;
        return true;
      }}
    />
  );
}

export interface Angle {
  c: P2;
  /** radii, m */
  r0: number;
  r1: number;
  /** from, to, degrees */
  from: number;
  to: number;
  y?: number;
  /** 0 … 1 */
  show: number;
}
const SLICES = 48;

/** An angle as a glowing slice lying in the plane of the light, with a bright outer edge. */
export function Fan({
  clock,
  color,
  angle,
  onTop = true,
}: {
  clock: FilmClock;
  color: string;
  angle: (t: number) => Angle;
  onTop?: boolean;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const kit = useMemo(() => {
    const g = new THREE.BufferGeometry();
    // rings of points: inner, near the edge, at the edge, edge again
    const n = SLICES + 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3));
    const alpha = new Float32Array(n * 4 * 4);
    const index: number[] = [];
    [0.3, 0.42, 1, 1].forEach((a, ring) => {
      for (let i = 0; i < n; i++) {
        alpha.set([1, 1, 1, a], (ring * n + i) * 4);
        if (i === SLICES || ring % 2) continue;
        const p = ring * n + i;
        index.push(p, p + n, p + 1, p + 1, p + n, p + n + 1);
      }
    });
    g.setAttribute('color', new THREE.BufferAttribute(alpha, 4));
    g.setIndex(index);
    const m = new THREE.MeshBasicMaterial({
      color,
      vertexColors: true,
      transparent: true,
      side: THREE.DoubleSide,
      depthTest: !onTop,
      depthWrite: false,
      fog: false,
    });
    return { g, m };
  }, [color, onTop]);
  useFrame(() => {
    const a = angle(clock.t);
    const mesh = ref.current!;
    mesh.visible = a.show > 0.01 && Math.abs(a.to - a.from) > 0.05;
    if (!mesh.visible) return;
    kit.m.opacity = a.show;
    const pos = kit.g.getAttribute('position') as THREE.BufferAttribute;
    const rim = a.r1 - 0.0016;
    [a.r0, rim, rim, a.r1].forEach((r, ring) => {
      for (let i = 0; i <= SLICES; i++) {
        const th = (a.from + ((a.to - a.from) * i) / SLICES) * DEG;
        pos.setXYZ(
          ring * (SLICES + 1) + i,
          a.c[0] + Math.cos(th) * r,
          a.y ?? SPECTRO.axisY,
          -(a.c[1] + Math.sin(th) * r),
        );
      }
    });
    pos.needsUpdate = true;
  });
  return (
    <mesh
      ref={ref}
      geometry={kit.g}
      material={kit.m}
      frustumCulled={false}
      renderOrder={onTop ? 3 : 0}
    />
  );
}
