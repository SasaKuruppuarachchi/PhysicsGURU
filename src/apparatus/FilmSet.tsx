/**
 * The set of a theory intro (D72): the camera on its flight, the lab light that sinks into the
 * dark behind the subject and comes back, one baked shadow map, items that fly from the bench to
 * the tray, and moving arrows (heat) or beads (light, current) along paths. Everything reads
 * `clock.t`, the film's one time value; nothing keeps state of its own.
 */
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { Shot } from '../engine/theory';
import type { TrayPose } from './Placeable';

export type FilmClock = { t: number };

const DARK = new THREE.Color('#07161f');

export interface FilmLight {
  background?: string;
  hemi?: number;
  sun?: number;
  sunAt?: [number, number, number];
  /** half width, top and bottom of the shadow camera, as in the practical's scene */
  shadow?: { x: number; top: number; bottom: number };
}

/**
 * Camera, light and fog. The light values are those of the practical's own scene, so the last
 * frame is its first. `dark`: 0 = lab light, 1 = theory light. `depth`: how far behind the subject
 * things stay visible in the dark, m.
 */
export function FilmSet({
  clock,
  lite,
  duration,
  shotAt,
  dark,
  light = {},
  depth = 0.32,
}: {
  clock: FilmClock;
  lite: boolean;
  duration: number;
  shotAt: (t: number, w: number, h: number) => Shot;
  dark: (t: number) => number;
  light?: FilmLight;
  depth?: number | ((t: number) => number);
}) {
  const { gl, scene } = useThree();
  const hemi0 = light.hemi ?? 1.6;
  const sun0 = light.sun ?? 1.5;
  const back = light.background ?? '#e6f0ee';
  const box = light.shadow ?? { x: 0.7, top: 0.7, bottom: -0.4 };
  const day = useMemo(() => new THREE.Color(back), [back]);
  const baked = useRef(false);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    gl.localClippingEnabled = true;
    gl.shadowMap.autoUpdate = false; // drawn once, not every frame
  }, [gl]);
  useFrame(({ camera, size }) => {
    const t = clock.t;
    const s = shotAt(t, size.width, size.height);
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(size.width, size.height, s.offX, s.offY, size.width, size.height);
    cam.position.copy(s.position);
    cam.lookAt(s.target);
    cam.updateMatrixWorld();
    // the room behind the subject sinks into the dark
    const d = dark(t);
    const fog = scene.fog as THREE.Fog;
    fog.color.lerpColors(day, DARK, d);
    (scene.background as THREE.Color).copy(fog.color);
    const far = 1 - d;
    const behind = typeof depth === 'number' ? depth : depth(t);
    fog.near = s.dist + behind * 0.16 + far * far * 4;
    fog.far = s.dist + behind + far * 12;
    hemi.current!.intensity = hemi0 - 0.47 * hemi0 * d;
    sun.current!.intensity = sun0 - 0.2 * sun0 * d;
    if (!lite) {
      // one bake for the whole film: the player warms up the last frame before the first is shown
      if (t >= duration - 0.4 && !baked.current) {
        baked.current = true;
        gl.shadowMap.needsUpdate = true;
      }
      sun.current!.shadow.intensity = THREE.MathUtils.smootherstep(
        t,
        duration - 0.45,
        duration - 0.05,
      );
    }
  }, -1);
  return (
    <>
      <color attach="background" args={[back]} />
      <fog attach="fog" args={[back, 10, 20]} />
      <hemisphereLight ref={hemi} args={['#ffffff', '#c9b79a', hemi0]} />
      <directionalLight
        ref={sun}
        position={light.sunAt ?? [-0.6, 1.2, 0.8]}
        intensity={sun0}
        castShadow={!lite}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-box.x}
        shadow-camera-right={box.x}
        shadow-camera-top={box.top}
        shadow-camera-bottom={box.bottom}
        shadow-camera-near={0.5}
        shadow-camera-far={3}
        shadow-bias={-0.0005}
      />
    </>
  );
}

/** A set-up item between its place on the bench (away 0) and the tray (1), where step 1 starts. */
export function FilmItem({
  clock,
  at,
  tray,
  pose,
  away,
  children,
}: {
  clock: FilmClock;
  at: THREE.Vector3;
  tray: THREE.Vector3;
  pose?: TrayPose;
  away: (t: number) => number;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  useFrame(() => {
    const u = away(clock.t);
    const g = ref.current!;
    g.position.lerpVectors(at, tray, u);
    // over the things on the way
    g.position.y += 0.09 * Math.sin(Math.PI * u);
    turn.current!.rotation.y = (pose?.turn ?? 0) * u;
    tilt.current!.rotation.z = (pose?.tilt ?? 0) * u;
  });
  const pivot = pose?.pivot ?? 0;
  return (
    <group ref={ref}>
      <group ref={turn}>
        <group position={[-pivot, 0, 0]}>
          <group ref={tilt}>
            <group position={[pivot, 0, 0]}>{children}</group>
          </group>
        </group>
      </group>
    </group>
  );
}

/** One marker on its way along the flow; `null` = not shown. */
export interface Mark {
  x: number;
  y: number;
  z: number;
  /** direction in the x-y plane, rad (arrows) */
  a?: number;
  /** size, m */
  s: number;
}

/**
 * Up to `n` markers in one draw call: flat arrows (heat on the move; never "stored heat") or beads
 * (light, charge). `at(i, t, out)` places marker i, or returns false to hide it.
 */
export function Flow({
  clock,
  n,
  kind,
  color,
  at,
  onTop = true,
}: {
  clock: FilmClock;
  n: number;
  kind: 'arrow' | 'bead';
  color: string;
  at: (i: number, t: number, out: Mark) => boolean;
  /** drawn over the things in front of it (seen through walls that are not cut open) */
  onTop?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(() => {
    let geom: THREE.BufferGeometry;
    if (kind === 'bead') geom = new THREE.SphereGeometry(0.5, 10, 8);
    else {
      const s = new THREE.Shape();
      s.moveTo(-0.5, 0.13);
      s.lineTo(0.02, 0.13);
      s.lineTo(0.02, 0.36);
      s.lineTo(0.55, 0);
      s.lineTo(0.02, -0.36);
      s.lineTo(0.02, -0.13);
      s.lineTo(-0.5, -0.13);
      geom = new THREE.ShapeGeometry(s);
    }
    return {
      geom,
      mat: new THREE.MeshBasicMaterial({
        color,
        depthTest: !onTop,
        transparent: true,
        fog: false,
      }),
      o: new THREE.Object3D(),
      m: { x: 0, y: 0, z: 0, a: 0, s: 0 } as Mark,
    };
  }, [kind, color, onTop]);
  useFrame(() => {
    const mesh = ref.current!;
    const { o, m } = kit;
    let any = false;
    for (let i = 0; i < n; i++) {
      m.a = 0;
      const shown = at(i, clock.t, m);
      any ||= shown;
      o.position.set(m.x, m.y, m.z);
      o.rotation.set(0, 0, m.a ?? 0);
      o.scale.setScalar(shown ? Math.max(1e-6, m.s) : 1e-6);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.visible = any;
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[kit.geom, kit.mat, n]}
      frustumCulled={false}
      renderOrder={onTop ? 5 : 0}
    />
  );
}

/** One straight piece of a ray or wire; `w`: thickness, m. */
export interface Beam {
  a: THREE.Vector3;
  b: THREE.Vector3;
  w: number;
}

/**
 * Up to `n` straight glowing pieces in one draw call: rays, traced-back rays, glowing wires.
 * `at(i, t, out)` sets piece i, or returns false to hide it.
 */
export function Beams({
  clock,
  n,
  color,
  opacity = 0.9,
  at,
  onTop = false,
}: {
  clock: FilmClock;
  n: number;
  color: string;
  opacity?: number;
  at: (i: number, t: number, out: Beam) => boolean;
  onTop?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(
    () => ({
      geom: new THREE.BoxGeometry(1, 1, 1),
      mat: new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        fog: false,
        depthTest: !onTop,
      }),
      beam: { a: new THREE.Vector3(), b: new THREE.Vector3(), w: 0.002 } as Beam,
      d: new THREE.Vector3(),
      x: new THREE.Vector3(1, 0, 0),
      o: new THREE.Object3D(),
    }),
    [color, opacity, onTop],
  );
  useFrame(() => {
    const mesh = ref.current!;
    const { beam, d, x, o } = kit;
    let any = false;
    for (let i = 0; i < n; i++) {
      const shown = at(i, clock.t, beam);
      const len = shown ? beam.a.distanceTo(beam.b) : 0;
      if (len > 1e-5) {
        any = true;
        d.subVectors(beam.b, beam.a).divideScalar(len);
        o.quaternion.setFromUnitVectors(x, d);
        o.position.addVectors(beam.a, beam.b).multiplyScalar(0.5);
        o.scale.set(len, beam.w, beam.w);
      } else o.scale.setScalar(1e-6);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.visible = any;
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[kit.geom, kit.mat, n]}
      frustumCulled={false}
      renderOrder={onTop ? 4 : 0}
    />
  );
}
