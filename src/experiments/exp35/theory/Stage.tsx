/** The bench of sheet 35, posed from the film's time. */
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
} from '../../../apparatus/MetreBridge';
import { Accumulator, DaniellCell, PotBoard, TwoWayKey } from '../../../apparatus/Potentiometer';
import { FilmSet, type FilmClock } from '../../../apparatus/FilmSet';
import { pulse, ramp } from '../../../apparatus/film';
import {
  Backdrop,
  Current,
  FilmGalvo,
  FilmWires,
  plugPose,
  Posed,
  Prop,
  type FilmWire,
} from '../../../apparatus/FilmCircuit';
import { LAYOUT, TRAY, type SetupItem } from '../scene/layout';
import { DriverCurrent, PotSlope, SlopeMark, VoltBar, WirePath } from '../../../apparatus/FilmPot';
import {
  away,
  bar1,
  bar2,
  branchAt,
  dark,
  depth,
  DRIVER,
  DURATION,
  GALVO_AT,
  GALVO_SPEED,
  GALVO_TURN,
  grow,
  jockeyAt,
  JOCKEY_TOP,
  keyOut,
  L1,
  L2,
  levelRow,
  mark,
  now,
  PROTECT_AT,
  shotAt,
  slope,
  T,
  toD,
  wired,
} from './story';

const WIRES: FilmWire[] = [
  { a: T.accPlus, b: T.k1a, color: '#c0392b' },
  { a: T.k1b, b: T.A, color: '#c0392b' },
  { a: T.accMinus, b: T.B, color: '#4a6076' },
  { a: T.A, b: T.Lp, color: '#c0392b' },
  { a: T.A, b: T.Dp, color: '#c0392b' },
  { a: T.Lm, b: T.qC, color: '#4a6076' },
  { a: T.Dm, b: T.qD, color: '#4a6076' },
  { a: T.qCom, b: T.galvoA, color: '#2d6cdf' },
  { a: T.galvoB, b: T.protA, color: '#2d6cdf' },
];
const K1 = plugPose(keyOut);
const K2 = plugPose(() => 1, [0, 0.036, -0.008]);
const LEVER = (t: number, o: THREE.Object3D) => {
  o.rotation.y = 0.83 - 1.66 * toD(t);
};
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
      <Prop {...item('k1')}>
        <Posed clock={clock} child={1} pose={K1}>
          <PlugKey closed={never} />
        </Posed>
      </Prop>
      <Prop {...item('lecl')}>
        <LeclancheCell />
      </Prop>
      <Prop {...item('dan')}>
        <DaniellCell />
      </Prop>
      <Prop {...item('q')}>
        <Posed clock={clock} child={1} pose={LEVER}>
          <TwoWayKey toD={never} />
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
      <VoltBar clock={clock} at={bar2} color="#a6e3ff" />
      <VoltBar clock={clock} at={bar1} color="#fff3b0" />
      {/* the two lengths, one after the other, then both */}
      <WirePath
        clock={clock}
        cm={(t) => L1 * ramp(t, 11.3, 12.4)}
        color="#fff3b0"
        side={0.006}
        show={(t) => pulse(t, 11.3, 11.5, 17.5, 17.9)}
      />
      <WirePath
        clock={clock}
        cm={(t) => L2 * ramp(t, 6.7, 7.6)}
        color="#a6e3ff"
        show={(t) => pulse(t, 6.7, 6.9, 17.5, 17.9)}
        side={-0.006}
      />
    </>
  );
}
