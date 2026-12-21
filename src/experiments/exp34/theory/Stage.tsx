/** The practical's own bench, wired, posed from the story time; one turn of the coil opened. */
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import {
  BRIDGE,
  BridgeBoard,
  ConnectingWire,
  Galvanometer,
  Jockey,
  LeadBlock,
  LeclancheCell,
  PlugKey,
  ProtectiveResistor,
  ResistanceBox,
} from '../../../apparatus/MetreBridge';
import { Tripod } from '../../../apparatus/Tripod';
import { Burner } from '../../../apparatus/Burner';
import { Thermometer } from '../../../apparatus/Thermometer';
import { WaterBath } from '../../../apparatus/WaterBath';
import { Beams, FilmItem, FilmSet, Flow, type FilmClock } from '../../../apparatus/FilmSet';
import { mergeColored } from '../../../apparatus/geometry';
import { COLORS } from '../../../apparatus/palette';
import { STEAM_THERMOMETER } from '../../../sim/instruments';
import { COILS } from '../actions';
import { useRun } from '../run';
import { SHEET_WIRES, type TerminalId } from '../wiring';
import {
  BATH_TRIPOD_H,
  BEAKER_BASE,
  COIL_LEADS,
  jockeyOnWire,
  LAYOUT,
  SNAP_ZONES,
  STRAPS,
  TERMINAL_POS,
  THERMO_AT,
  TRAY,
  TRAY_POSE,
  type SetupItem,
} from '../scene/layout';
import {
  away,
  BACK,
  COIL_AT,
  dark,
  depth,
  drift,
  DURATION,
  heat,
  jockey,
  L,
  lit,
  markOn,
  needle,
  open,
  scaleX,
  shotAt,
  theta,
  touching,
  TURN,
  WIRE,
  wired,
} from './story';

const lerp = THREE.MathUtils.lerp;
const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- inside the wire ----------
/** ion spacing, sizes, m (drawn far too big) */
const A = 0.011;
const ION = 0.0033;
const ELECTRON = 0.0015;
const COLS = 16;
const ROWS = [-1.5, -0.5, 0.5, 1.5];
const LAYERS = [-0.5, 0.5];
const IONS = COLS * ROWS.length * LAYERS.length;
/** a place in the turn: `s` along the wire, `y` up, `d` outward from the wire's axis, m */
const inTurn = (s: number, y: number, d: number, out: THREE.Vector3) => {
  const a = s / TURN.R;
  return out.set((TURN.R + d) * Math.sin(a), y, (TURN.R + d) * Math.cos(a));
};

const LANES = [-1, 0, 1];
const PER_LANE = 7;
const ELECTRONS = LANES.length * PER_LANE;
/** how far from the lane's middle an electron touches an ion */
const TOUCH = (Math.SQRT2 * A) / 2 - ION - ELECTRON;
/**
 * An electron's corner number `j` (one for each ion spacing): at even ones it always hits an ion;
 * at odd ones it passes between cold ions, and is hit too when they are hot (`k` → 1).
 */
function corner(e: number, j: number, k: number, out: THREE.Vector3): THREE.Vector3 {
  const lane = LANES[e % LANES.length]!;
  const m = ((j % COLS) + COLS) % COLS;
  const reach = (m % 2 === 0 ? 1 : k) * TOUCH * Math.SQRT1_2;
  const up = m % 4 < 2 ? 1 : -1;
  const side = rnd(e, m) < 0.5 ? 1 : -1;
  return out.set(j, lane * A + reach * (m % 2 === 0 ? up : -up), reach * side);
}
const c0 = new THREE.Vector3();
const c1 = new THREE.Vector3();
interface ElectronNow {
  p: THREE.Vector3;
  /** 0 … 1 since the last corner, and whether that one was a hit */
  since: number;
  hit: number;
  /** grows in at one end of the drawn piece and out at the other */
  show: number;
  tail: THREE.Vector3;
}
export function electron(e: number, t: number, out: ElectronNow): ElectronNow {
  const q = (drift(t) + (e * COLS) / ELECTRONS + 0.31 * (e % LANES.length)) % COLS;
  const j = Math.floor(q);
  const u = q - j;
  const k = heat(t);
  corner(e, j, k, c0);
  corner(e, j + 1, k, c1);
  const at = (x: number, v: THREE.Vector3) =>
    inTurn((j + x - COLS / 2) * A, lerp(c0.y, c1.y, x), lerp(c0.z, c1.z, x), v);
  at(u, out.p);
  at(Math.max(0, u - 0.55), out.tail);
  out.since = u;
  out.hit = j % 2 === 0 ? 1 : k;
  out.show = Math.min(1, q, COLS - q);
  return out;
}

/** The opened turn: the far half of the copper, a bright edge, the ions and the electrons. */
function Inside({ clock }: { clock: FilmClock }) {
  const group = useRef<THREE.Group>(null);
  const ions = useRef<THREE.InstancedMesh>(null);
  const balls = useRef<THREE.InstancedMesh>(null);
  const trails = useRef<THREE.InstancedMesh>(null);
  const hits = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(() => {
    const half = (80 / 180) * Math.PI;
    const turn = new THREE.TorusGeometry(TURN.R, TURN.r, 28, 60, 2 * half)
      .rotateZ(Math.PI / 2 - half)
      .rotateX(Math.PI / 2);
    const bright = (o: THREE.MeshBasicMaterialParameters) =>
      new THREE.MeshBasicMaterial({ fog: false, transparent: true, toneMapped: false, ...o });
    return {
      turn,
      wall: new THREE.MeshLambertMaterial({
        color: '#7a4526',
        side: THREE.BackSide,
        fog: false,
      }),
      edge: new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { k: { value: 0 } },
        vertexShader:
          'varying float e; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); ' +
          'e = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))); ' +
          'gl_Position = projectionMatrix * p; }',
        fragmentShader:
          'uniform float k; varying float e; void main(){ ' +
          'gl_FragColor = vec4(1.0, 0.72, 0.48, k * (0.04 + 0.95 * pow(e, 3.0))); }',
      }),
      ion: new THREE.MeshLambertMaterial({ fog: false, emissive: '#000000' }),
      ball: bright({ color: '#6fe0ff' }),
      trail: bright({ color: '#6fe0ff', opacity: 0.5 }),
      hit: bright({
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      rod: new THREE.CylinderGeometry(0.5, 0.08, 1, 6).rotateZ(-Math.PI / 2),
      star: starShape(),
      o: new THREE.Object3D(),
      v: new THREE.Vector3(),
      x: new THREE.Vector3(1, 0, 0),
      c: new THREE.Color(),
      now: { p: new THREE.Vector3(), tail: new THREE.Vector3(), since: 0, hit: 0, show: 0 },
    };
  }, []);
  useFrame(({ camera }) => {
    const t = clock.t;
    const g = open(t);
    group.current!.visible = g > 0.01;
    if (g <= 0.01) return;
    group.current!.scale.setScalar(lerp(TURN.small, 1, g));
    kit.edge.uniforms.k!.value = Math.min(1, g * 3);
    const { o, v, x, c, now } = kit;
    const k = heat(t);
    kit.ion.color.set('#e08a55').lerp(c.set('#ff9a3c'), k);
    kit.ion.emissive.set('#000000').lerp(c.set('#8a2f00'), k);
    // hotter ions shake more (the change is drawn much larger than it is)
    const shake = lerp(0.00035, 0.0017, k);
    let n = 0;
    for (let i = 0; i < COLS; i++)
      for (const y of ROWS)
        for (const d of LAYERS) {
          const f = 17 + 9 * rnd(n, 1);
          inTurn((i - COLS / 2) * A, y * A, d * A, v);
          o.position.set(
            v.x + shake * Math.sin(t * f + 6 * rnd(n, 2)),
            v.y + shake * Math.sin(t * f * 0.83 + 6 * rnd(n, 3)),
            v.z + shake * Math.sin(t * f * 1.13 + 6 * rnd(n, 4)),
          );
          o.quaternion.identity();
          o.scale.setScalar(ION);
          o.updateMatrix();
          ions.current!.setMatrixAt(n++, o.matrix);
        }
    for (let e = 0; e < ELECTRONS; e++) {
      electron(e, t, now);
      o.position.copy(now.p);
      o.quaternion.identity();
      o.scale.setScalar(Math.max(1e-6, ELECTRON * now.show));
      o.updateMatrix();
      balls.current!.setMatrixAt(e, o.matrix);
      const len = now.p.distanceTo(now.tail);
      if (len > 1e-5) {
        o.position.lerpVectors(now.tail, now.p, 0.5);
        o.quaternion.setFromUnitVectors(x, v.subVectors(now.p, now.tail).divideScalar(len));
        o.scale.set(len, ELECTRON * 1.7 * now.show, ELECTRON * 1.7 * now.show);
      } else o.scale.setScalar(1e-6);
      o.updateMatrix();
      trails.current!.setMatrixAt(e, o.matrix);
      // a flash where it was thrown aside
      const j = Math.floor((drift(t) + (e * COLS) / ELECTRONS + 0.31 * (e % 3)) % COLS);
      corner(e, j, k, c0);
      inTurn((j - COLS / 2) * A, c0.y, c0.z, o.position);
      o.quaternion.copy(camera.quaternion);
      const age = now.since / 0.7;
      o.scale.setScalar(
        age < 1 ? Math.max(1e-6, 0.0054 * now.hit * now.show * (0.5 + 0.5 * age)) : 1e-6,
      );
      o.updateMatrix();
      hits.current!.setMatrixAt(e, o.matrix);
      hits.current!.setColorAt(e, c.set('#ffd27a').multiplyScalar(Math.max(0, 1 - age)));
    }
    for (const r of [ions, balls, trails, hits]) r.current!.instanceMatrix.needsUpdate = true;
    hits.current!.instanceColor!.needsUpdate = true;
  });
  return (
    <group ref={group} position={COIL_AT.toArray()}>
      <mesh geometry={kit.turn} material={kit.wall} />
      <instancedMesh ref={ions} args={[undefined, kit.ion, IONS]} frustumCulled={false}>
        <sphereGeometry args={[1, 14, 10]} />
      </instancedMesh>
      <instancedMesh ref={trails} args={[kit.rod, kit.trail, ELECTRONS]} frustumCulled={false} />
      <instancedMesh ref={balls} args={[undefined, kit.ball, ELECTRONS]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 8]} />
      </instancedMesh>
      <instancedMesh
        ref={hits}
        args={[kit.star, kit.hit, ELECTRONS]}
        frustumCulled={false}
        renderOrder={5}
      />
      <mesh geometry={kit.turn} material={kit.edge} renderOrder={6} />
    </group>
  );
}

function starShape(): THREE.ShapeGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI;
    const r = i % 2 ? 0.42 : 1;
    if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a));
    else s.moveTo(r, 0);
  }
  return new THREE.ShapeGeometry(s);
}

/** Heat from the warm water into the wire: arrows from below, only while it gets warmer. */
function HeatIn({ clock }: { clock: FilmClock }) {
  return (
    <Flow
      clock={clock}
      n={14}
      kind="arrow"
      color="#ffc04d"
      at={(i, t, out) => {
        const on = THREE.MathUtils.smoothstep(t, 5.3, 5.7) - THREE.MathUtils.smoothstep(t, 7.6, 8);
        if (on < 0.02) return false;
        const s = (t * 0.7 + rnd(i, 5)) % 1;
        out.x = WIRE.x + ((i % 7) - 3) * 0.0125 + 0.004 * (i >= 7 ? 1 : 0);
        out.y = WIRE.y - TURN.r - 0.03 + 0.032 * s;
        out.z = WIRE.z + (i >= 7 ? 0.004 : 0.016);
        out.a = Math.PI / 2;
        out.s = 0.0085 * on * Math.min(1, 2.4 * Math.sin(Math.PI * Math.min(1, s * 0.96 + 0.02)));
        return true;
      }}
    />
  );
}

// ---------- the bridge ----------
/** All wires but the jockey's, straps and leads, in one mesh (step 1 begins without them). */
const WIRE_COLORS = ['#c0392b', '#1f2d3d', '#2d6cdf', '#c0392b', '#1f2d3d'];
function Wires({ clock }: { clock: FilmClock }) {
  const kit = useMemo(() => {
    // the shape of apparatus/MetreBridge.tsx's ConnectingWire
    const tube = (a: THREE.Vector3, b: THREE.Vector3, color: string, rise = 0.06) => {
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y = Math.max(a.y, b.y) + rise + 0.08 * a.distanceTo(b);
      return {
        geometry: new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 24, 0.0016, 6),
        color,
      };
    };
    return {
      g: mergeColored([
        ...SHEET_WIRES.filter((w) => w.b !== 'jockey').map((w, i) =>
          tube(
            TERMINAL_POS[w.a as TerminalId],
            TERMINAL_POS[w.b as TerminalId],
            WIRE_COLORS[i % WIRE_COLORS.length]!,
          ),
        ),
        ...STRAPS.map((s) => tube(s.from, s.to, COLORS.copperDark, 0.015)),
        ...COIL_LEADS.map((s, i) => tube(s.from, s.to, i ? '#1f2d3d' : '#c0392b', 0.015)),
      ]),
      m: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }),
    };
  }, []);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => {
    kit.m.opacity = wired(clock.t);
    ref.current!.visible = kit.m.opacity > 0.01;
  });
  return <mesh ref={ref} geometry={kit.g} material={kit.m} />;
}

/** Marks across the scale at the two balance points, and the way between them. */
function Marks({ clock }: { clock: FilmClock }) {
  const y = 0.0225;
  return (
    <>
      {([0, 1] as const).map((i) => (
        <Beams
          key={i}
          clock={clock}
          n={2}
          color={i ? '#ffcf7a' : '#a6e3ff'}
          at={(j, t, out) => {
            const on = markOn(i, t);
            if (on < 0.02) return false;
            const x = scaleX(L[i]);
            out.w = 0.0016;
            if (j === 0) {
              out.a.set(x, y, BRIDGE.wireZ);
              out.b.set(x, y, BRIDGE.wireZ + 0.036 * on);
              return true;
            }
            if (i === 0) return false;
            out.w = 0.0024;
            out.a.set(scaleX(L[0]), y, 0.0765);
            out.b.set(lerp(scaleX(L[0]), x, on), y, 0.0765);
            return true;
          }}
        />
      ))}
      <Flow
        clock={clock}
        n={1}
        kind="bead"
        color="#fff3c4"
        at={(_, t, out) => {
          if (!touching(t)) return false;
          out.x = scaleX(jockey(t).x);
          out.y = BRIDGE.wireY;
          out.z = BRIDGE.wireZ;
          out.s = 0.006 + 0.001 * Math.sin(t * 12);
          return true;
        }}
      />
    </>
  );
}

/** The jockey: tapped on the wire, at the end in its tray place. */
function FilmJockey({ clock, tip }: { clock: FilmClock; tip: THREE.Vector3 }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.t;
    const { x, up } = jockey(t);
    const u = away(t, 0.1);
    const g = ref.current!;
    g.position.lerpVectors(jockeyOnWire(x, up), TRAY.jockey, u);
    g.position.y += 0.09 * Math.sin(Math.PI * u);
    tip.copy(g.position).y += 0.095;
  });
  return (
    <group ref={ref}>
      <Jockey />
    </group>
  );
}

/** A set-up item: in the circuit, at the end in the tray. */
function Item({
  item,
  clock,
  wait = 0,
  children,
}: {
  item: SetupItem;
  clock: FilmClock;
  wait?: number;
  children: ReactNode;
}) {
  return (
    <FilmItem
      clock={clock}
      at={item === 'thermo' ? THERMO_AT : SNAP_ZONES[item]}
      tray={TRAY[item]}
      pose={TRAY_POSE[item]}
      away={(t) => away(t, wait)}
    >
      {children}
    </FilmItem>
  );
}

const PLUG_100 = COILS.indexOf(100);

export function Stage({ lite, clock }: { lite: boolean; clock: FilmClock }) {
  const views = useMemo(
    () => ({
      burner: { lit: false, highlight: false },
      thermo: { temp: 27, highlight: false },
      galvo: { needle: 0 },
      box: { out: COILS.map(() => false) },
    }),
    [],
  );
  const plugged = useRef<THREE.Group>(null);
  const tip = useMemo(() => new THREE.Vector3(), []);
  const closed = () => clock.t < BACK - 0.6;
  useFrame(() => {
    const t = clock.t;
    views.burner.lit = lit(t);
    const k = THREE.MathUtils.smootherstep(t, BACK + 0.3, DURATION - 0.4);
    views.thermo.temp = lerp(theta(t), useRun.getState().lab.bath.thermo, k);
    views.galvo.needle = needle(t);
    views.box.out[PLUG_100] = closed();
    // the plugs ease with the clock of the frame, which jumps here: put them where they belong
    plugged.current!.traverse((o) => {
      if (o.name !== 'plug') return;
      const g = o.parent!;
      const box = g.parent!.getObjectByName('box');
      if (!box) g.userData.t = closed() ? 0 : 1;
      else g.userData.t = g.parent!.children.indexOf(g) - 1 === PLUG_100 && closed() ? 1 : 0;
    });
  }, -1);
  return (
    <>
      <FilmSet
        clock={clock}
        lite={lite}
        duration={DURATION}
        shotAt={shotAt}
        dark={dark}
        depth={depth}
        light={{ shadow: { x: 0.8, top: 0.7, bottom: -0.5 } }}
      />
      <Room />
      <BridgeBoard />
      <group position={LAYOUT.bath.toArray()}>
        <Tripod height={BATH_TRIPOD_H} ringRadius={0.06} />
        <Burner view={views.burner} lite={lite} />
      </group>
      <group position={BEAKER_BASE.toArray()}>
        <WaterBath view={{ stirring: false }} />
      </group>
      <group ref={plugged}>
        <Item item="box" clock={clock} wait={0.05}>
          <ResistanceBox view={views.box} coils={COILS} />
        </Item>
        <Item item="k2" clock={clock} wait={0.1}>
          <PlugKey closed={closed} />
        </Item>
        <Item item="protect" clock={clock} wait={0}>
          <ProtectiveResistor k1={closed} />
        </Item>
      </group>
      <Item item="coil" clock={clock} wait={0.15}>
        <LeadBlock />
      </Item>
      <Item item="thermo" clock={clock}>
        <Thermometer spec={STEAM_THERMOMETER} view={views.thermo} />
      </Item>
      <Item item="cell" clock={clock} wait={0.2}>
        <LeclancheCell />
      </Item>
      <Item item="galvo" clock={clock} wait={0.05}>
        <Galvanometer view={views.galvo} />
      </Item>
      <FilmJockey clock={clock} tip={tip} />
      <Wires clock={clock} />
      <ConnectingWire
        color="#2d6cdf"
        ends={() => (wired(clock.t) > 0.5 ? [TERMINAL_POS['prot.b'], tip] : null)}
      />
      <Inside clock={clock} />
      <HeatIn clock={clock} />
      <Marks clock={clock} />
    </>
  );
}
