/** The bench of sheet 33, posed from the film's time. */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import {
  BridgeBoard,
  BRIDGE,
  ConnectingWire,
  GALVO,
  Jockey,
  LeclancheCell,
  PlugKey,
  ProtectiveResistor,
  ResistanceBox,
  UnknownCoil,
} from '../../../apparatus/MetreBridge';
import { COLORS } from '../../../apparatus/palette';
import { Beams, FilmSet, type FilmClock } from '../../../apparatus/FilmSet';
import { COILS } from '../actions';
import { LAYOUT, STRAPS, TRAY } from '../scene/layout';
import {
  Backdrop,
  boxPlugPose,
  Current,
  FilmGalvo,
  FilmWires,
  plugPose,
  Posed,
  Prop,
  Slope,
  type FilmWire,
} from '../../../apparatus/FilmCircuit';
import { turned } from '../../../apparatus/filmWires';
import {
  away,
  branchAt,
  dark,
  depth,
  DURATION,
  foot,
  GALVO_AT,
  GALVO_SPEED,
  galvoTurn,
  HEIGHT_O,
  JOCKEY_TOP,
  jockeyAt,
  L,
  now,
  PLUG,
  plugs,
  PROTECT_AT,
  shotAt,
  slopes,
  SPEED,
  T,
  TOP,
  TRACKS,
  wireAt,
  wired,
} from './story';
import { ramp } from '../../../apparatus/film';

const CURRENT = '#ffa51f';
const WIRES: FilmWire[] = [
  { a: T.cellPlus, b: T.A, color: '#c0392b' },
  { a: T.cellMinus, b: T.k2a, color: '#4a6076' },
  { a: T.k2b, b: T.B, color: '#4a6076' },
  ...STRAPS.map((s) => ({ a: s.from, b: s.to, color: COLORS.copperDark, rise: 0.015 })),
];

const zb = BRIDGE.posts.O[2];
const back = (x: number) => new THREE.Vector3(x, foot, zb);
const WIRE_SLOPE = [{ a: wireAt(0), b: wireAt(100), ha: TOP, hb: 0 }];
/** along the gaps: level on copper, falling in R′ and in R */
const GAP_SLOPE = [
  { a: back(-0.5), b: back(-0.31), ha: TOP, hb: TOP },
  { a: back(-0.31), b: back(-0.21), ha: TOP, hb: HEIGHT_O },
  { a: back(-0.21), b: back(0.21), ha: HEIGHT_O, hb: HEIGHT_O },
  { a: back(0.21), b: back(0.31), ha: HEIGHT_O, hb: 0 },
];
const PLUG_K2 = plugPose((t) => plugs(t).k2);
const PLUG_K1 = plugPose(() => 1, [0, 0.036, -0.008]);
const PLUG_BOX = boxPlugPose(PLUG, COILS.length, (t) => plugs(t).box);
const NONE = { out: COILS.map(() => false) };
const never = () => false;

export function Stage({ lite, clock }: { lite: boolean; clock: FilmClock }) {
  const tip = useMemo(() => new THREE.Vector3(), []);
  const jockey = useRef<THREE.Group>(null);
  useFrame(() => {
    const j = jockey.current!;
    const u = away('jockey', clock.t);
    j.position.lerpVectors(jockeyAt(clock.t).pos, TRAY.jockey, u);
    j.position.y += 0.06 * Math.sin(Math.PI * u);
    tip.copy(j.position).y += JOCKEY_TOP;
  }, -1);
  const item = (id: keyof typeof TRAY) => ({
    clock,
    tray: TRAY[id],
    away: (t: number) => away(id, t),
  });
  // the galvanometer's own leads follow it when it turns
  const lead = (
    from: THREE.Vector3,
    post: readonly [number, number, number],
    first: boolean,
  ): [THREE.Vector3, THREE.Vector3] | null => {
    if (wired(clock.t) <= 0.5) return null;
    const g = turned(GALVO_AT, post, galvoTurn(clock.t));
    return first ? [from, g] : [g, from];
  };
  const level = [wireAt(L), back(wireAt(L).x)].map((p) => p.setY(foot + HEIGHT_O)) as [
    THREE.Vector3,
    THREE.Vector3,
  ];
  return (
    <>
      <FilmSet
        clock={clock}
        lite={lite}
        duration={DURATION}
        shotAt={shotAt}
        dark={dark}
        light={{ shadow: { x: 0.8, top: 0.7, bottom: -0.5 } }}
        depth={depth}
      />
      <Room />
      <Backdrop clock={clock} dark={dark} />
      <group position={LAYOUT.bridge.toArray()}>
        <BridgeBoard />
      </group>
      <Prop {...item('box')} at={LAYOUT.box}>
        <Posed clock={clock} child={1 + PLUG} pose={PLUG_BOX}>
          <ResistanceBox view={NONE} coils={COILS} />
        </Posed>
      </Prop>
      <Prop {...item('coil')} at={LAYOUT.coil}>
        <UnknownCoil />
      </Prop>
      <Prop {...item('cell')} at={LAYOUT.cell}>
        <LeclancheCell />
      </Prop>
      <Prop {...item('k2')} at={LAYOUT.k2}>
        <Posed clock={clock} child={1} pose={PLUG_K2}>
          <PlugKey closed={never} />
        </Posed>
      </Prop>
      <Prop {...item('galvo')} at={GALVO_AT} turn={galvoTurn}>
        <FilmGalvo clock={clock} needle={now.needle} glow={dark} />
      </Prop>
      <Prop {...item('protect')} at={PROTECT_AT}>
        <Posed clock={clock} child={1} pose={PLUG_K1}>
          <ProtectiveResistor k1={never} />
        </Posed>
      </Prop>
      <group ref={jockey}>
        <Jockey />
      </group>
      <FilmWires clock={clock} wires={WIRES} show={wired} />
      <ConnectingWire color="#2d6cdf" ends={() => lead(T.O, GALVO.a, true)} />
      <ConnectingWire color="#2d6cdf" ends={() => lead(T.protA, GALVO.b, false)} />
      <ConnectingWire color="#7a4bb0" ends={() => (wired(clock.t) > 0.5 ? [T.protB, tip] : null)} />

      <Current
        clock={clock}
        track={TRACKS.toA}
        n={14}
        color={CURRENT}
        moved={(t) => now.total.cell(t) * SPEED}
        size={(t) => now.cell(t) * 4}
      />
      <Current
        clock={clock}
        track={TRACKS.toCell}
        n={16}
        color={CURRENT}
        moved={(t) => now.total.cell(t) * SPEED}
        size={(t) => now.cell(t) * 4}
      />
      <Current
        clock={clock}
        track={TRACKS.wire}
        n={22}
        color={CURRENT}
        moved={(t) => now.total.wire(t) * SPEED}
        size={(t) => now.wire(t) * 5}
      />
      <Current
        clock={clock}
        track={TRACKS.gaps}
        n={44}
        color={CURRENT}
        moved={(t) => now.total.gaps(t) * SPEED}
        size={(t) => now.gaps(t) * 10}
      />
      <Current
        clock={clock}
        track={branchAt}
        n={20}
        color="#ff5cc8"
        onTop
        moved={(t) => now.total.galvo(t) * GALVO_SPEED}
        size={(t) => now.galvo(t) * 12000}
      />

      <Slope clock={clock} pieces={GAP_SLOPE} top={TOP} grow={slopes} />
      <Slope clock={clock} pieces={WIRE_SLOPE} top={TOP} grow={slopes} />
      {/* the same height over the jockey's point of the wire and over O's copper strip */}
      <Beams
        clock={clock}
        n={3}
        color="#ffffff"
        opacity={1}
        onTop
        at={(i, t, out) => {
          const u = ramp(t, 9.3, 9.8) - ramp(t, 15.8, 16);
          if (u < 0.02) return false;
          if (i === 0) {
            out.w = 0.005;
            out.a.copy(level[0]);
            out.b.lerpVectors(level[0], level[1], u);
          } else {
            out.w = 0.003;
            const p = i === 1 ? wireAt(L) : back(wireAt(L).x);
            out.a.copy(p);
            out.b.lerpVectors(p, level[i - 1]!, u);
          }
          return true;
        }}
      />
      {/* the two lengths of the wire */}
      <Beams
        clock={clock}
        n={1}
        color="#ffcf7a"
        at={(_, t, out) => {
          const u = ramp(t, 12.3, 12.9) - ramp(t, 16.6, 16.9);
          out.w = 0.006 * u;
          out.a.copy(wireAt(0));
          out.b.copy(wireAt(L - 0.6));
          return u > 0.02;
        }}
      />
      <Beams
        clock={clock}
        n={1}
        color="#a6e3ff"
        at={(_, t, out) => {
          const u = ramp(t, 12.6, 13.2) - ramp(t, 16.6, 16.9);
          out.w = 0.006 * u;
          out.a.copy(wireAt(L + 0.6));
          out.b.copy(wireAt(100));
          return u > 0.02;
        }}
      />
    </>
  );
}
