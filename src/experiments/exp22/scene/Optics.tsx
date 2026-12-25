/**
 * The light of sheets 22(i)/(ii), drawn in the bench itself.
 *  - Through the eye (LAYER_THROUGH): what the lens and the mirror show, as images standing where
 *    the simulation puts them, cut out by the lens's rim and the mirror's edge (stencil). The
 *    camera is the eye, so parallax appears by itself when it moves.
 *  - From outside (LAYER_BENCH): the rays from the object pin (or the far window) through the lens,
 *    and once a reading is taken the image itself, standing where the student found it.
 * In the exam there are no rays and no shown image. Rendering only: positions come from the bench.
 */
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { AXIS_H, PIN_COLORS, benchX, pinShaft } from '../../../apparatus/OpticalBench';
import { mergeColored } from '../../../apparatus/geometry';
import { LAYER_BENCH, LAYER_THROUGH } from '../../../apparatus/InsetView';
import { povMix } from '../../../apparatus/CameraRig';
import { useRun } from '../run';
import { cardDefocus, LENS_R, MIRROR_H, MIRROR_HALF, NEAR_POINT, PIN_LEN } from '../view';
import { imageShown, practiceNow, stageShown as stage } from './shown';
import { LENS_PARAMS as P } from '../../../sim/lensParams';

const LENS = 1;
const MIRROR = 2;
/** an image further than this is drawn nearer and smaller, along the same line of sight, m */
const FAR_M = 1.6;

const bench = () => useRun.getState().bench;
const viewing = () => stage() === 'real' || stage() === 'virtual';

/** A see-through opening: its pixels are marked, so that only they show the image behind it. */
function openingMaterial(ref: number, color: string) {
  return new THREE.MeshBasicMaterial({
    color,
    vertexColors: ref === LENS,
    stencilWrite: true,
    stencilRef: ref,
    stencilFunc: THREE.AlwaysStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
  });
}

function imageMaterial(ref: number) {
  return new THREE.MeshLambertMaterial({
    vertexColors: true,
    depthTest: false,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: ref,
    stencilFunc: THREE.EqualStencilFunc,
  });
}

/** A pin of PIN_LEN with its tip at the origin and its shaft up. */
const pinGeometry = (color: string) => mergeColored(pinShaft(0, PIN_LEN / 100, true, color));

/** The lens as a bright disc, a little darker at the rim (thicker glass looked through slantwise). */
function lensDisc() {
  const g = new THREE.RingGeometry(0.0001, LENS_R / 100, 48, 6);
  const pos = g.getAttribute('position');
  const c = new Float32Array(pos.count * 3);
  const mid = new THREE.Color('#fbfdff');
  const rim = new THREE.Color('#c3d6e2');
  const out = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i)) / (LENS_R / 100);
    out.lerpColors(mid, rim, r ** 4).toArray(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Stand `g` (an image pin, tip at its origin) at `at` cm, `m` times the pin's size, as the eye sees it. */
function standImage(g: THREE.Object3D, at: number, m: number, eye: THREE.Vector3): boolean {
  const d = benchX(at) - eye.x;
  if (!(d > 0.02) || !Number.isFinite(m)) return false;
  const k = Math.min(1, FAR_M / d);
  g.position.set(benchX(at), AXIS_H, 0).sub(eye).multiplyScalar(k).add(eye);
  const s = Math.abs(m) * k;
  g.scale.set(s, m < 0 ? s : -s, s);
  return true;
}

/** What the eye sees in the lens and in the mirror. */
export function ThroughTheLens() {
  const image = useRef<THREE.Mesh>(null);
  const ofB = useRef<THREE.Mesh>(null);
  const disc = useRef<THREE.Mesh>(null);
  const glassM = useRef<THREE.Mesh>(null);
  const root = useRef<THREE.Group>(null);
  const soft = useRef<THREE.Group>(null);
  const eye = useMemo(() => new THREE.Vector3(), []);
  const kit = useMemo(() => {
    // the image of B is as large as in the sheet's figure (1.5 times the pin)
    const image = imageMaterial(LENS);
    // an upright image is the pin turned over: both faces are drawn
    image.side = THREE.DoubleSide;
    return {
      disc: lensDisc(),
      discMat: openingMaterial(LENS, '#ffffff'),
      mirrorMat: openingMaterial(MIRROR, '#d3e4ee'),
      object: pinGeometry(PIN_COLORS.object),
      search: pinGeometry(PIN_COLORS.search),
      image,
      ofB: imageMaterial(MIRROR),
      soft: new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    };
  }, []);
  useEffect(() => {
    root.current?.traverse((o) => o.layers.set(LAYER_THROUGH));
  }, []);
  useFrame(() => {
    const g = root.current;
    if (!g) return;
    g.visible = viewing() && povMix.value > 0;
    if (!g.visible) return;
    const b = bench();
    const s = b.state;
    eye.set(benchX(b.eyeAt()), AXIS_H, (s.eyeSide * P.eyeSideCm) / 100);
    disc.current!.position.set(benchX(b.centre()) - 0.0055, AXIS_H, 0);
    const img = b.image();
    image.current!.visible =
      Number.isFinite(img.at) && standImage(image.current!, img.at, img.m, eye);
    const mir = s.mirror !== null;
    glassM.current!.visible = mir;
    if (mir) glassM.current!.position.set(benchX(s.mirror!) - 0.0006, AXIS_H + MIRROR_H / 200, 0);
    const bi = b.mirrorImageOfB();
    ofB.current!.visible = bi !== null && standImage(ofB.current!, bi, -1.5, eye);
    // nearer than the near point the eye cannot focus: the pin spreads into soft copies
    const near = s.search;
    const blur = Math.max(0, NEAR_POINT - s.eyeBack);
    soft.current!.visible = blur > 0 && near !== null;
    if (near !== null) {
      soft.current!.children.forEach((c, i) => {
        c.position.set(benchX(near), AXIS_H, ((i - 2.5) / 2.5) * blur * 0.00016);
      });
    }
  });
  return (
    <group ref={root} name="through-the-lens" visible={false}>
      <mesh
        ref={disc}
        geometry={kit.disc}
        material={kit.discMat}
        rotation={[0, -Math.PI / 2, 0]}
        renderOrder={1}
      />
      <mesh ref={image} geometry={kit.object} material={kit.image} renderOrder={2} />
      <mesh ref={glassM} material={kit.mirrorMat} rotation={[0, -Math.PI / 2, 0]} renderOrder={3}>
        <planeGeometry args={[(2 * MIRROR_HALF) / 100, MIRROR_H / 100]} />
      </mesh>
      <mesh ref={ofB} geometry={kit.search} material={kit.ofB} renderOrder={4} />
      <group ref={soft}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} geometry={kit.search} material={kit.soft} scale={[1, -1, 1]} />
        ))}
      </group>
    </group>
  );
}

const RAY_H = [0.019, 0, -0.019];
const WINDOW_RAY_H = [0.02, 0.01, 0, -0.01, -0.02];
const MAX_SEG = 14;
const PULSES = 10;

interface Seg {
  a: THREE.Vector3;
  b: THREE.Vector3;
  w: number;
}

/** The rays as a ray diagram on the bench, with small bright beads running along them. */
export function Rays() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const beads = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    return {
      box,
      ray: new THREE.MeshBasicMaterial({ color: '#f59a00', transparent: true, opacity: 0.85 }),
      bead: new THREE.MeshBasicMaterial({ color: '#fff3c4' }),
      sphere: new THREE.SphereGeometry(0.0034, 8, 6),
      segs: Array.from({ length: MAX_SEG }, (): Seg => ({
        a: new THREE.Vector3(),
        b: new THREE.Vector3(),
        w: 0.001,
      })),
      d: new THREE.Vector3(),
      x: new THREE.Vector3(1, 0, 0),
      q: new THREE.Quaternion(),
      p: new THREE.Vector3(),
      s: new THREE.Vector3(),
      m: new THREE.Matrix4(),
    };
  }, []);
  useEffect(() => {
    mesh.current?.layers.set(LAYER_BENCH);
    beads.current?.layers.set(LAYER_BENCH);
  }, []);
  useFrame(({ clock }) => {
    const r = mesh.current;
    const d = beads.current;
    if (!r || !d) return;
    const st = stage();
    const on = practiceNow() && (st === 'rough' || viewing());
    r.visible = d.visible = on;
    if (!on) return;
    const b = bench();
    const xc = benchX(b.centre());
    let n = 0;
    /** pairs of segments (into the lens, out of it) that a bead runs along */
    const paths: [number, number][] = [];
    const add = (x1: number, y1: number, x2: number, y2: number, w = 0.0026) => {
      const g = kit.segs[n]!;
      g.a.set(x1, AXIS_H + y1, 0);
      g.b.set(x2, AXIS_H + y2, 0);
      g.w = w;
      return n++;
    };
    if (st === 'rough') {
      const card = useRun.getState().card;
      const f = Math.abs(b.hidden.f) / 100;
      const end = card === null ? xc - f : benchX(card);
      for (const h of WINDOW_RAY_H)
        paths.push([add(xc + 0.42, h, xc, h), add(xc, h, end, h * (1 - (xc - end) / f))]);
    } else {
      const xo = benchX(b.state.object);
      const img = b.image();
      const xi = Number.isFinite(img.at) ? benchX(img.at) : xc - 1e4;
      const eye = benchX(b.eyeAt());
      const mirror = b.state.mirror === null ? null : benchX(b.state.mirror);
      const found = imageShown(st as 'real' | 'virtual');
      // "What if…?": a card over the upper half stops the light there
      const covered = (useRun.getState().whatIf?.half ?? 0) > 0.5;
      const y = (h: number, x: number) => (h * (x - xi)) / (xc - xi);
      for (const h of RAY_H) {
        // until it is found the rays stop short: where they meet is for the student to find
        let end = found || !img.real ? eye : Math.max(eye, xc - 0.4 * (xc - xi));
        if (mirror !== null && h > 0) end = mirror + 0.001;
        if (Math.abs(y(h, end)) > 0.045 && h !== 0)
          end = xi + ((xc - xi) * 0.045 * Math.sign(y(h, end))) / h;
        const into = add(xo, 0, xc, h);
        if (covered && h > 0) continue;
        paths.push([into, add(xc, h, end, y(h, end))]);
        // a virtual image: the rays traced back to where they seem to come from
        if (found && !img.real && h !== 0) add(xc, h, xi, 0, 0.0011);
      }
    }
    for (let i = 0; i < MAX_SEG; i++) {
      const g = kit.segs[i]!;
      const L = i < n ? g.a.distanceTo(g.b) : 0;
      kit.d.subVectors(g.b, g.a);
      if (L > 1e-5) kit.q.setFromUnitVectors(kit.x, kit.d.divideScalar(L));
      kit.p.addVectors(g.a, g.b).multiplyScalar(0.5);
      kit.s.set(L, g.w, g.w);
      if (L <= 1e-5) kit.s.set(0, 0, 0);
      r.setMatrixAt(i, kit.m.compose(kit.p, kit.q, kit.s));
    }
    r.instanceMatrix.needsUpdate = true;
    kit.q.identity();
    for (let i = 0; i < PULSES; i++) {
      const path = paths[i % paths.length];
      kit.s.setScalar(path ? 1 : 0);
      if (path) {
        const [s1, s2] = [kit.segs[path[0]]!, kit.segs[path[1]]!];
        const l1 = s1.a.distanceTo(s1.b);
        const l2 = s2.a.distanceTo(s2.b);
        const turn = Math.floor(i / paths.length) / Math.ceil(PULSES / paths.length);
        const at = ((clock.elapsedTime * 0.22 + turn * (l1 + l2)) % (l1 + l2)) as number;
        if (at < l1) kit.p.lerpVectors(s1.a, s1.b, at / l1);
        else kit.p.lerpVectors(s2.a, s2.b, (at - l1) / Math.max(1e-6, l2));
      }
      d.setMatrixAt(i, kit.m.compose(kit.p, kit.q, kit.s));
    }
    d.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh
        ref={mesh}
        args={[kit.box, kit.ray, MAX_SEG]}
        frustumCulled={false}
        visible={false}
      />
      <instancedMesh
        ref={beads}
        args={[kit.sphere, kit.bead, PULSES]}
        frustumCulled={false}
        visible={false}
      />
    </>
  );
}

const FAT = 3;

/** The image itself, shown on the bench once the student has found it (practice). */
export function FoundImage() {
  const ref = useRef<THREE.Mesh>(null);
  const kit = useMemo(
    () => ({
      g: pinGeometry(PIN_COLORS.object),
      m: new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      }),
      halo: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
    }),
    [],
  );
  const halo = useRef<THREE.Mesh>(null);
  useEffect(() => {
    ref.current?.traverse((o) => o.layers.set(LAYER_BENCH));
  }, []);
  useFrame(({ clock }, delta) => {
    const o = ref.current;
    if (!o) return;
    const st = stage();
    const img = bench().image();
    const on =
      viewing() && practiceNow() && imageShown(st as 'real' | 'virtual') && Number.isFinite(img.at);
    if (!on) {
      o.visible = false;
      o.scale.setScalar(0);
      return;
    }
    o.visible = true;
    const x = benchX(img.at);
    o.position.set(x, AXIS_H, 0);
    // it grows out of the axis, where the rays meet
    const s = o.scale.z / FAT + (Math.abs(img.m) - o.scale.z / FAT) * (1 - Math.exp(-delta * 4));
    // three times as thick as the pin, to be seen on a phone
    o.scale.set(s, img.m < 0 ? s : -s, s);
    const beat = (1 + 0.2 * Math.sin(clock.elapsedTime * 4)) / Math.max(0.2, s);
    halo.current?.scale.set(beat / FAT, beat, beat / FAT);
    o.scale.x *= FAT;
    o.scale.z *= FAT;
    // half the light: the whole image, but dimmer
    const light = 1 - 0.5 * (useRun.getState().whatIf?.half ?? 0);
    kit.m.opacity = (0.62 + 0.18 * Math.sin(clock.elapsedTime * 4)) * light;
    kit.halo.opacity = 0.6 * light;
  });
  return (
    <mesh ref={ref} geometry={kit.g} material={kit.m} visible={false}>
      {/* a glow round the tip, where the rays meet: a pin's image is too thin to be noticed */}
      <mesh ref={halo} material={kit.halo}>
        <sphereGeometry args={[0.015, 20, 12]} />
      </mesh>
    </mesh>
  );
}

const PX = 256;

/** The far window: sky, grass, a sun at its top left, a dark frame. */
function drawWindow(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = PX;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, PX, PX);
  const a = 52;
  const w = PX - 2 * a;
  g.fillStyle = '#9fd0f0';
  g.fillRect(a, a, w, w);
  g.fillStyle = '#5aa05a';
  g.fillRect(a, a + w * 0.68, w, w * 0.32);
  g.fillStyle = '#f3c23a';
  g.beginPath();
  g.arc(a + w * 0.24, a + w * 0.24, w * 0.12, 0, 7);
  g.fill();
  g.fillStyle = '#6b4a2b';
  g.fillRect(a + w * 0.465, a, w * 0.07, w);
  g.fillRect(a, a + w * 0.465, w, w * 0.07);
  g.strokeStyle = '#6b4a2b';
  g.lineWidth = w * 0.07;
  g.strokeRect(a, a, w, w);
  return c;
}

/** The lens's picture of the window on the card: upside down, out of focus away from f. */
export function CardPicture() {
  const last = useRef(-1);
  const kit = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = PX;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, tex, src: drawWindow(), mat: new THREE.MeshBasicMaterial({ map: tex }) };
  }, []);
  useEffect(
    () => () => {
      kit.tex.dispose();
      kit.mat.dispose();
    },
    [kit],
  );
  useFrame(() => {
    const { card, bench: b } = useRun.getState();
    if (card === null || stage() !== 'rough') return;
    const d = cardDefocus(b, card);
    if (Math.abs(d - last.current) < 0.02) return;
    last.current = d;
    // every point of the picture spreads into a disc: many copies averaged over it
    const r = Math.min(46, d * 10);
    const n = r < 0.5 ? 1 : 28;
    const g = kit.canvas.getContext('2d')!;
    for (let i = 0; i < n; i++) {
      const q = n === 1 ? 0 : r * Math.sqrt((i + 0.5) / n);
      const a = i * 2.39996;
      g.globalAlpha = 1 / (i + 1);
      g.drawImage(kit.src, q * Math.cos(a), q * Math.sin(a));
    }
    g.globalAlpha = 1;
    kit.tex.needsUpdate = true;
  });
  return (
    // on the face towards the lens, turned over: upside down and left to right
    <mesh
      name="card-picture"
      material={kit.mat}
      position={[0.0017, AXIS_H, 0]}
      rotation={[0, Math.PI / 2, Math.PI]}
    >
      <planeGeometry args={[0.092, 0.092]} />
    </mesh>
  );
}
