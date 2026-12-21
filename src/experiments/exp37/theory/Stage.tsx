/** The bench of sheet 37, posed from the film's time. */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import {
  ConnectingWire,
  Jockey,
  LeclancheCell,
  PlugKey,
  ProtectiveResistor,
  ResistanceBox,
} from '../../../apparatus/MetreBridge';
import { Accumulator, PotBoard } from '../../../apparatus/Potentiometer';
import { FilmSet, type FilmClock } from '../../../apparatus/FilmSet';
import { pulse, ramp } from '../../../apparatus/film';
import {
  Backdrop,
  boxPlugPose,
  Current,
  FilmGalvo,
  FilmWires,
  plugPose,
  Posed,
  Prop,
  type FilmWire,
} from '../../../apparatus/FilmCircuit';
import {
  DriverCurrent,
  PotSlope,
  SlopeMark,
  SPEED,
  VoltBar,
  WirePath,
} from '../../../apparatus/FilmPot';
import { COILS } from '../actions';
import { LAYOUT, TRAY, type SetupItem } from '../scene/layout';
import {
  away,
  barLost,
  barV,
  branchAt,
  dark,
  depth,
  DRIVER,
  DURATION,
  GALVO_AT,
  GALVO_SPEED,
  GALVO_TURN,
  grow,
  INSIDE,
  jockeyAt,
  JOCKEY_TOP,
  L,
  L0,
  levelRow,
  mark,
  now,
  OUTSIDE,
  PLUG,
  plugs,
  PROTECT_AT,
  shotAt,
  slope,
  T,
  wired,
} from './story';

const WIRES: FilmWire[] = [
  { a: T.accPlus, b: T.k3a, color: '#c0392b' },
  { a: T.k3b, b: T.A, color: '#c0392b' },
  { a: T.accMinus, b: T.B, color: '#4a6076' },
  { a: T.A, b: T.plus, color: '#c0392b' },
  { a: T.plus, b: T.boxA, color: '#c0392b' },
  { a: T.boxB, b: T.k1a, color: '#4a6076' },
  { a: T.k1b, b: T.minus, color: '#4a6076' },
  { a: T.minus, b: T.galvoA, color: '#2d6cdf' },
  { a: T.galvoB, b: T.protA, color: '#2d6cdf' },
];
const K3 = plugPose((t) => plugs(t).k3);
const K1 = plugPose((t) => plugs(t).k1);
const K2 = plugPose(() => 1, [0, 0.036, -0.008]);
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
  const item = (id: SetupItem) => ({
    clock,
    at: LAYOUT[id],
    tray: TRAY[id],
    away: (t: number) => away(id, t),
  });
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
      <group position={LAYOUT.pot.toArray()}>
        <PotBoard />
      </group>
      <Prop {...item('acc')}>
        <Accumulator />
      </Prop>
      <Prop {...item('k3')}>
        <Posed clock={clock} child={1} pose={K3}>
          <PlugKey closed={never} />
        </Posed>
      </Prop>
      <Prop {...item('lecl')}>
        <LeclancheCell />
      </Prop>
      <Prop {...item('box')}>
        <Posed clock={clock} child={1 + PLUG} pose={PLUG_BOX}>
          <ResistanceBox view={NONE} coils={COILS} />
        </Posed>
      </Prop>
      <Prop {...item('k1')}>
        <Posed clock={clock} child={1} pose={K1}>
          <PlugKey closed={never} />
        </Posed>
      </Prop>
      <Prop {...item('galvo')} at={GALVO_AT} turn={GALVO_TURN}>
        <FilmGalvo clock={clock} needle={now.needle} glow={dark} />
      </Prop>
      <Prop {...item('protect')} at={PROTECT_AT}>
        <Posed clock={clock} child={1} pose={K2}>
          <ProtectiveResistor k1={never} />
        </Posed>
      </Prop>
      <group ref={jockey}>
        <Jockey />
      </group>
      <FilmWires clock={clock} wires={WIRES} show={wired} />
      <ConnectingWire color="#7a4bb0" ends={() => (wired(clock.t) > 0.5 ? [T.protB, tip] : null)} />

      <DriverCurrent clock={clock} track={DRIVER} charge={now.total.wire} current={now.wire} />
      {/* the cell's own current: out through R, and back through the cell itself */}
      <Current
        clock={clock}
        track={OUTSIDE}
        n={26}
        color="#6dffb0"
        moved={(t) => now.total.box(t) * SPEED * 0.6}
        size={(t) => now.box(t) * 10}
      />
      <Current
        clock={clock}
        track={INSIDE}
        n={6}
        color="#6dffb0"
        onTop
        moved={(t) => now.total.cell(t) * SPEED * 0.6}
        size={(t) => now.cell(t) * 10}
      />
      <Current
        clock={clock}
        track={branchAt}
        n={26}
        color="#ff5cc8"
        onTop
        moved={(t) => now.total.galvo(t) * GALVO_SPEED}
        size={(t) => now.galvo(t) * 7000}
      />
      <PotSlope clock={clock} slope={slope} grow={grow} row={levelRow} />
      <SlopeMark clock={clock} slope={slope} at={mark} />
      <VoltBar clock={clock} at={barV} color="#fff3b0" />
      <VoltBar clock={clock} at={barLost} color="#ff6b57" />
      {/* the balance length alone (l₀), then with R (l) */}
      <WirePath
        clock={clock}
        cm={(t) => L0 * ramp(t, 3.4, 4.3)}
        color="#a6e3ff"
        side={-0.006}
        show={(t) => pulse(t, 3.4, 3.6, 5.2, 5.6) + pulse(t, 10.2, 10.6, 17, 17.3)}
      />
      <WirePath
        clock={clock}
        cm={(t) => L * ramp(t, 11.9, 12.7)}
        color="#fff3b0"
        side={0.006}
        show={(t) => pulse(t, 11.9, 12.1, 17, 17.3)}
      />
    </>
  );
}
