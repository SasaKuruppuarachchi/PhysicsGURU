/** Sheet 21(i): the angle between the two reflected beams is twice the angle of the prism. */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import type { FilmClock } from '../../../apparatus/FilmSet';
import { SPECTRO } from '../../../apparatus/Spectrometer';
import { ramp } from '../../../apparatus/film';
import { Bench, Broken, Fan, InTube, PRISM_TOP, Rays } from './Bench';
import { A, polar, world } from './optics';
import {
  APEX,
  BACK,
  BEATS,
  dark,
  DURATION,
  edge,
  GUESS_AT,
  half,
  head,
  HEIGHTS,
  MEET,
  P_AT,
  paths,
  pose,
  Q_AT,
  shotAt,
  shown,
  straight,
  SWEEP,
  turned,
  verniers,
} from './storyI';
import { SOUNDS_I } from './sounds';

/** the angle A in one colour wherever it is, the turn of the telescope in another */
const BLUE = '#6fd0ff';
const AMBER = '#ffb347';
const RING = SPECTRO.scaleY + 0.0015;

function Stage({ lite, clock }: { lite: boolean; clock: FilmClock }) {
  return (
    <>
      <Bench
        clock={clock}
        lite={lite}
        duration={DURATION}
        shotAt={shotAt}
        dark={dark}
        pose={pose}
      />
      <Rays clock={clock} n={HEIGHTS.length} legs={2} paths={paths} head={head} shown={shown} />
      <InTube clock={clock} heights={HEIGHTS} />
      <Broken clock={clock} line={(t) => ({ a: MEET, b: polar(0, 0.09, MEET), on: straight(t) })} />
      <Fan
        clock={clock}
        color={BLUE}
        angle={(t) => ({
          c: APEX,
          r0: 0,
          r1: 0.015,
          from: -A / 2,
          to: A / 2,
          y: PRISM_TOP,
          show: edge(t),
        })}
      />
      {[0, 180].map((side) => (
        <Fan
          key={side}
          clock={clock}
          color="#ffffff"
          angle={(t) => ({
            c: [0, 0],
            r0: SPECTRO.scaleInner - 0.006,
            r1: SPECTRO.scaleOuter + 0.008,
            from: SPECTRO.v1At + side - 9,
            to: SPECTRO.v1At + side + 9,
            y: RING + 0.008,
            show: verniers(t),
          })}
        />
      ))}
      {[P_AT, Q_AT].map((at, i) => (
        <Fan
          key={at}
          clock={clock}
          color={BLUE}
          angle={(t) => ({
            c: MEET,
            r0: 0,
            r1: 0.046,
            from: 0,
            to: at * half(t, i === 1),
            show: shown(t),
          })}
        />
      ))}
      <Fan
        clock={clock}
        color={AMBER}
        onTop={false}
        angle={(t) => ({
          c: [0, 0],
          r0: SPECTRO.scaleInner,
          r1: SPECTRO.scaleOuter + 0.004,
          from: P_AT,
          to: P_AT - turned(t),
          y: RING,
          show: turned(t) > 0 ? shown(t) : 0,
        })}
      />
    </>
  );
}

const apex = world(APEX);
const meet = world(MEET);
/** in the middle of an angle, r from the point of the angle */
const amid = (deg: number, r: number) => world(polar(deg, r, MEET));

const labels = (et: (key: string) => string): LabelSpec[] => [
  {
    id: 'light',
    from: 0.6,
    to: 3.35,
    cls: 'cap',
    words: et('theory.i.light'),
    at: () => apex,
    off: (_, l) => (l ? [0.1, 0.03] : [0, 0.07]),
  },
  {
    id: 'edge',
    from: 2.1,
    to: 5,
    cls: 'tag cold',
    node: (
      <>
        <i>A</i> = {A}°
      </>
    ),
    leader: true,
    at: () => world(polar(0, 0.01, APEX), PRISM_TOP),
    off: (_, l) => (l ? [0.05, -0.02] : [0.018, -0.04]),
  },
  {
    id: 'both',
    from: 3.9,
    to: 6.1,
    cls: 'cap',
    words: et('theory.i.both'),
    at: () => meet,
    off: (_, l) => (l ? [0.15, 0.05] : [0, 0.13]),
  },
  {
    id: 'sweep',
    from: 6.3,
    to: 8.6,
    cls: 'cap',
    words: et('theory.i.sweep'),
    at: () => meet,
    off: (_, l) => (l ? [0.2, 0.06] : [0, 0.19]),
  },
  {
    id: 'turned',
    from: 6.4,
    to: 10.1,
    cls: 'tag hot',
    text: (t) => `${Math.round(turned(t))}°`,
    grow: (t) => 1 + 0.5 * ramp(t, SWEEP.to, SWEEP.to + 0.4),
    at: () => world([0.088, 0]),
    off: () => [0, 0],
  },
  {
    id: 'each',
    from: 10.3,
    to: 12.7,
    cls: 'cap',
    words: et('theory.i.each'),
    at: () => meet,
    off: (_, l) => (l ? [0.11, 0.03] : [0, 0.085]),
  },
  ...[P_AT, Q_AT].map((at, i): LabelSpec => ({
    id: `turn${i}`,
    from: 10.8 + 0.8 * i,
    to: BACK - 0.1,
    cls: 'tag cold',
    node: <i>A</i>,
    at: () => amid(at / 2, 0.034),
    off: () => [0, 0],
  })),
  {
    id: 'twoA',
    from: 12.2,
    to: BACK - 0.1,
    cls: 'tag hot',
    node: (
      <>
        2<i>A</i> = {2 * A}°
      </>
    ),
    at: () => amid(0, 0.07),
    off: () => [0, 0],
  },
  {
    id: 'relation',
    from: 12.8,
    to: BACK - 0.1,
    cls: 'term same',
    focus: 14.7,
    node: (
      <b className="frac">
        <i className="c">A</i> <span className="dim">=</span>{' '}
        <span className="over dim">
          <span>
            {et('theory.i.turned1')}
            <br />
            {et('theory.i.turned2')}
          </span>
          <span>2</span>
        </span>
      </b>
    ),
    at: () => meet,
    grow: (t) => 0.5 + 0.5 * ramp(t, 12.8, 13.5),
    off: (t, l) => [l ? 0.19 : 0, l ? 0.05 : 0.1 + 0.07 * ramp(t, 12.8, 13.6)],
  },
  {
    id: 'verniers',
    from: 13.4,
    to: BACK - 0.1,
    cls: 'note',
    node: et('theory.i.verniers'),
    at: () => meet,
    off: (_, l) => (l ? [0.19, 0] : [0, -0.08]),
  },
  {
    id: 'unknown',
    from: 14.6,
    to: BACK + 0.3,
    cls: 'cap',
    node: et('theory.i.unknown'),
    at: () => meet,
    off: (_, l) => (l ? [0.19, -0.06] : [0, -0.18]),
  },
  {
    id: 'turn',
    from: BACK + 0.4,
    to: DURATION + 9,
    cls: 'cap',
    words: et('theory.yourTurn'),
    at: () => new THREE.Vector3(-0.1, -0.1, 0.4),
    off: () => [0, 0],
    settle: true,
  },
];

const theory: Theory = {
  duration: DURATION,
  beats: BEATS,
  shotAt,
  dark,
  warmUp: [2.6, 5.4, 9, 12, 15.5, DURATION, 0],
  Stage,
  sounds: SOUNDS_I,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.i.guess'),
    // the tempting wrong one is A itself
    choices: [
      { label: `${A}°`, right: false },
      { label: '90°', right: false },
      { label: `${2 * A}°`, right: true },
    ],
    point: apex,
    show: [SWEEP.to, 10.3],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
