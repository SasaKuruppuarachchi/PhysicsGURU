/** Sheet 27's bench, posed from the film's time: the same calorimeter twice, in one wind. */
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room, ClampStand } from '../../../apparatus/Room';
import { Calorimeter, CAL, CAL_HEIGHT } from '../../../apparatus/Calorimeter';
import { Thermometer } from '../../../apparatus/Thermometer';
import { Balance } from '../../../apparatus/Balance';
import { Beaker } from '../../../apparatus/Beaker';
import { DeskFan, FAN } from '../../../apparatus/Fan';
import { COLORS } from '../../../apparatus/palette';
import { createViews } from '../../../apparatus/views';
import { Beams, FilmSet, Flow } from '../../../apparatus/FilmSet';
import { ARM, CLAMP_Y, LAYOUT, STAND_X, THERMO_IN, TRAY } from '../scene/layout';
import { SPEC } from '../truth';
import {
  away,
  blades,
  calAt,
  DEPTH,
  DURATION,
  HALF,
  rig,
  shotAt,
  split,
  state,
  threadY,
  TO,
  type Kind,
} from './story';

/** the film's one time value, seconds (set by the player through `clock`) */
const now = { t: 0 };

/** coconut oil, as in the practical's scene */
const OIL = '#e9cf6a';
const KINDS: readonly Kind[] = ['water', 'liquid'];
const LID_REST: [number, number, number] = [-0.08, -LAYOUT.calorimeter.y + 0.0015, 0.08];
/** the stands' arm tips are this far behind the base, so the base stands in front of it */
const TIP_Z = 0.02;
/** the fan stands behind the two and blows at both alike, towards the student */
const FAN_AT = new THREE.Vector3(0.012, 0, -0.24);

/** Something that waits in one place and goes to another at the end, over the things on the way. */
function Mover({
  from,
  to,
  item,
  turn = 0,
  children,
}: {
  from: THREE.Vector3;
  to: THREE.Vector3;
  item: Parameters<typeof away>[0];
  /** turned by this at `from`, rad */
  turn?: number;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const u = away(item, now.t);
    const g = ref.current!;
    g.position.lerpVectors(from, to, u);
    g.position.y += 0.09 * Math.sin(Math.PI * u);
    g.rotation.y = turn * (1 - u);
    // what the story does not need waits unseen until the lights come back
    g.visible = item !== 'beakers' || now.t > 17.6;
  });
  return <group ref={ref}>{children}</group>;
}

function Fan() {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const b = ref.current!.getObjectByName('fan_blades');
    if (b) b.rotation.x = blades(now.t);
  });
  return (
    <group ref={ref}>
      <DeskFan isOn={() => false} />
    </group>
  );
}

const tipX = (t: number) => STAND_X - ARM + (HALF - (STAND_X - ARM)) * split(t);

/** One stand for each calorimeter, its arm tip over the middle of it; together they are the
 * practical's two stands. */
function Stand({ side }: { side: -1 | 1 }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = now.t;
    const u = away('stands', t);
    const x = side * (ARM + tipX(t));
    ref.current!.position.set(
      x + (TRAY.stands.x + side * STAND_X - x) * u,
      0.05 * Math.sin(Math.PI * u),
      TIP_Z + (TRAY.stands.z - TIP_Z) * u,
    );
  });
  return (
    <group ref={ref} scale={[side, 1, 1]}>
      <ClampStand armLength={ARM} clampY={CLAMP_Y} />
    </group>
  );
}

/** One run: the calorimeter with its contents and thermometer. */
function RunOf({ kind }: { kind: Kind }) {
  const views = useMemo(() => createViews(), []);
  const cal = useRef<THREE.Group>(null);
  const thermo = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = now.t;
    const r = rig(t);
    const v = views.calorimeter;
    v.cutaway = r.cut;
    v.waterLevel = r.level;
    v.stirOffset = r.stir;
    views.calThermo.temp = state(kind, t).temp;
    const g = cal.current!;
    calAt(kind, t, g.position);
    // the liquid's run comes out of the water's, and at the end goes back into it
    g.visible = kind === 'water' || split(t) > 0.004;
    const th = thermo.current!;
    th.visible = g.visible && r.thermo > 0.01;
    th.scale.setScalar(Math.max(0.01, r.thermo));
    th.position.set(g.position.x + CAL.thermoX, THERMO_IN.y + r.lift, THERMO_IN.z);
  }, -1);
  const tint = () => (kind === 'liquid' ? OIL : COLORS.water);
  return (
    <>
      <group ref={cal}>
        <Calorimeter view={views.calorimeter} lidRest={LID_REST} polished tint={tint} />
      </group>
      <group ref={thermo}>
        <Thermometer spec={SPEC} view={views.calThermo} />
      </group>
    </>
  );
}

const frac = (x: number) => x - Math.floor(x);

/** Heat on its way out: through the wall into the air, as much from the one as from the other. */
const LANES = [
  // y above the outside bottom, m; direction, rad (mirrored for the left side)
  { y: 0.016, a: -0.25 },
  { y: 0.036, a: 0.05 },
  { y: 0.056, a: 0.3 },
] as const;
const PER_LANE = 2;
const PER_RUN = LANES.length * 2 * PER_LANE;
const start = new THREE.Vector3();

const spots = Array.from({ length: 34 }, (_, i) => ({
  // evenly over the fan's disc and a little beyond
  r: 0.018 + 0.085 * Math.sqrt((i + 0.5) / 34),
  a: i * 2.39996,
  phase: frac(i * 0.618),
}));

export function Stage({ lite, clock }: { lite: boolean; clock: { t: number } }) {
  useFrame(() => {
    now.t = clock.t;
  }, -3);
  const views = useMemo(() => createViews(), []);
  const rest = useRef<THREE.Group>(null);
  useFrame(() => {
    // not in this story: it stands in the dark until the lights come back
    rest.current!.visible = now.t > 17.6;
  });
  const beaker = useMemo(() => ({ tilt: 0, pouring: false, fill: 0.85 }), []);
  const behind = (v: THREE.Vector3) => new THREE.Vector3(v.x + 0.12, v.y, -0.26);
  const waits = useMemo(
    () => ({ water: behind(LAYOUT.waterBeaker), oil: behind(LAYOUT.oilBeaker) }),
    [],
  );
  return (
    <>
      <FilmSet
        clock={now}
        lite={lite}
        duration={DURATION}
        shotAt={shotAt}
        dark={(t) => rig(t).dark}
        depth={(t) => 0.45 - 0.13 * THREE.MathUtils.smootherstep(t, 12, 13)}
      />
      <Room />
      <Stand side={-1} />
      <Stand side={1} />
      {KINDS.map((k) => (
        <RunOf key={k} kind={k} />
      ))}
      <Mover item="fan" from={FAN_AT} to={TRAY.fan} turn={-Math.PI / 2}>
        {/* as in the lab: it stands left of the calorimeter and blows to the right */}
        <group rotation={[0, Math.PI, 0]}>
          <Fan />
        </group>
      </Mover>
      <group ref={rest} position={LAYOUT.balance.toArray()}>
        <Balance view={views.balance} />
      </group>
      <Mover item="beakers" from={waits.water} to={LAYOUT.waterBeaker}>
        <Beaker view={beaker} streamLength={0.1} />
      </Mover>
      <Mover item="beakers" from={waits.oil} to={LAYOUT.oilBeaker}>
        <Beaker view={beaker} streamLength={0.1} tint={OIL} />
      </Mover>

      {/* the threads: from the arm's tip to both sides of the rim */}
      <Beams
        clock={now}
        n={4}
        color="#9fb2bf"
        at={(i, t, out) => {
          const kind = KINDS[i % 2]!;
          const side = kind === 'water' ? -1 : 1;
          const inner = i > 1;
          const s = split(t);
          const w = rig(t).threads;
          if (w < 0.02 || (inner && s < 0.02)) return false;
          calAt(kind, t, out.b);
          out.b.x += (inner ? -side : side) * (CAL.innerRadius + 0.002);
          out.b.y += CAL_HEIGHT - 0.004;
          out.a.set(side * tipX(t), CLAMP_Y - 0.008, 0);
          out.w = 0.0011 * w;
          return true;
        }}
      />
      {/* the wind */}
      <Beams
        clock={now}
        n={spots.length}
        color="#d6eef8"
        opacity={0.55}
        at={(i, t, out) => {
          const p = spots[i]!;
          const s = frac(t * 1.1 + p.phase);
          const z = FAN_AT.z + 0.03 + s * 0.42;
          // the stream widens a little on its way
          const k = 1 + s * 0.35;
          const x = FAN_AT.x + Math.cos(p.a) * p.r * k;
          const y = FAN.height - 0.03 * s + Math.sin(p.a) * p.r * k;
          out.w = 0.0011 * rig(t).wind * Math.min(1, Math.sin(Math.PI * s) * 2);
          if (out.w < 1e-4) return false;
          // stopped by the calorimeters
          for (const kind of KINDS) {
            calAt(kind, t, start);
            if (Math.abs(x - start.x) < 0.036 && Math.abs(y - start.y - 0.04) < 0.046 && z > -0.06)
              return false;
          }
          out.a.set(x, y, z);
          out.b.set(x, y, z + 0.045);
          return true;
        }}
      />
      {/* the finish line across both thermometers, and the equal levels of the contents */}
      <Beams
        clock={now}
        n={2}
        color="#ffffff"
        onTop
        at={(i, t, out) => {
          const r = rig(t);
          const u = i ? r.levels : r.line;
          if (u < 0.01) return false;
          const y = i ? LAYOUT.calorimeter.y + CAL.bottom + DEPTH : threadY(TO);
          const x0 = i ? -HALF - 0.036 : -HALF - 0.012;
          const x1 = i ? HALF + 0.036 : HALF + 0.036;
          out.a.set(x0, y, 0.006);
          out.b.set(x0 + (x1 - x0) * u, y, 0.006);
          out.w = 0.0012;
          return true;
        }}
      />
      <Flow
        clock={now}
        n={PER_RUN * 2}
        kind="arrow"
        color="#ffb13d"
        at={(i, t, out) => {
          const kind = KINDS[Math.floor(i / PER_RUN)]!;
          if (kind === 'liquid' && split(t) < 0.5) return false;
          const shown = heatShown(t);
          const j = i % PER_RUN;
          const lane = LANES[j % LANES.length]!;
          const side = Math.floor(j / LANES.length) % 2 ? 1 : -1;
          const row = Math.floor(j / (LANES.length * 2));
          // both runs march in step, so equal is seen to be equal
          const s = frac(t * 0.6 + row / PER_LANE + (j % LANES.length) * 0.17);
          const a = side > 0 ? lane.a : Math.PI - lane.a;
          calAt(kind, t, start);
          const len = 0.036;
          const r0 = 0.017;
          out.x = start.x + side * r0 + Math.cos(a) * len * s;
          out.y = start.y + lane.y + Math.sin(a) * len * s;
          out.z = 0.004 + 0.02 * s * s;
          out.a = a;
          out.s =
            0.0145 *
            shown *
            Math.sqrt(state(kind, t).flow) *
            Math.min(1, Math.sin(Math.PI * Math.min(1, s * 0.94 + 0.04)) * 2);
          return out.s > 1e-4;
        }}
      />
    </>
  );
}

const heatShown = (t: number) =>
  THREE.MathUtils.smootherstep(t, 0.7, 1.2) - THREE.MathUtils.smootherstep(t, 16.9, 17.4);
