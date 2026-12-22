/** Sheet 21(ii): the deviation has a least value, and with A it gives the refractive index. */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import type { FilmClock } from '../../../apparatus/FilmSet';
import { ramp } from '../../../apparatus/film';
import { Sym } from '../../../ui/Sym';
import { Bench, Broken, Fan, InTube, PRISM_TOP, Rays } from './Bench';
import { A, DM, EDGE, polar, world, type P2 } from './optics';
import {
  angleD,
  BACK,
  BEATS,
  corner,
  dark,
  deviation,
  DURATION,
  edge,
  equal,
  GUESS_AT,
  head,
  HEIGHTS,
  least,
  paths,
  pose,
  ray,
  shotAt,
  shown,
  straight,
} from './storyII';
import { SOUNDS_II } from './sounds';

const BLUE = '#6fd0ff';
const AMBER = '#ffb347';
const GREEN = '#4be884';
const apexOf = (t: number): P2 => polar(pose(t).apex, EDGE);
const D_R = 0.062;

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
      <Rays clock={clock} n={HEIGHTS.length} legs={3} paths={paths} head={head} shown={shown} />
      <InTube clock={clock} heights={HEIGHTS} />
      <Broken
        clock={clock}
        line={(t) => ({ a: corner(t), b: polar(0, 0.1, corner(t)), on: straight(t) })}
      />
      {/* the turning point: a green broken line where d was least */}
      <Broken
        clock={clock}
        color={GREEN}
        line={(t) => ({
          a: polar(-DM, 0.03, corner(t)),
          b: polar(-DM, 0.12, corner(t)),
          on: least(t),
        })}
      />
      <Fan
        clock={clock}
        color={AMBER}
        angle={(t) => ({
          c: corner(t),
          r0: 0,
          r1: D_R,
          from: 0,
          to: -deviation(t),
          show: angleD(t) * (1 - 0.35 * equal(t)),
        })}
      />
      {/* the same angle between ray and face on both sides */}
      {[0, 1].map((side) => (
        <Fan
          key={side}
          clock={clock}
          color={GREEN}
          angle={(t) => {
            const r = ray(t);
            const at = side ? r.path[2]! : r.path[1]!;
            const out = side ? -r.d : 180;
            const face = side ? r.nOut - 90 : r.nIn + 90;
            return { c: at, r0: 0, r1: 0.02, from: out, to: face, show: equal(t) };
          }}
        />
      ))}
      <Fan
        clock={clock}
        color={BLUE}
        angle={(t) => ({
          c: apexOf(t),
          r0: 0,
          r1: 0.014,
          from: pose(t).apex + 180 - A / 2,
          to: pose(t).apex + 180 + A / 2,
          y: PRISM_TOP,
          show: edge(t),
        })}
      />
    </>
  );
}

/** the middle of the picture from the relation on */
const middle = world([0.022, -0.014]);
const inD = (t: number, r: number) => world(polar(-deviation(t) / 2, r, corner(t)));
const Dm = () => <Sym s="d" i="m" />;

const labels = (et: (key: string) => string): LabelSpec[] => [
  {
    id: 'bend',
    from: 0.9,
    to: 3.2,
    cls: 'cap',
    words: et('theory.ii.bend'),
    at: () => world([0, 0]),
    off: (_, l) => (l ? [0.13, 0.04] : [0, 0.1]),
  },
  {
    id: 'd',
    from: 2.6,
    to: 12.95,
    cls: 'tag hot',
    text: (t) => `d = ${Math.round(deviation(t))}°`,
    at: (t) => inD(t, 0.05 - 0.004 * equal(t)),
    off: () => [0, 0],
  },
  {
    id: 'table',
    from: 3.3,
    to: GUESS_AT - 0.05,
    cls: 'cap',
    words: et('theory.ii.table'),
    at: () => world([0, 0]),
    off: (_, l) => (l ? [0.13, 0.04] : [0, 0.11]),
  },
  {
    id: 'back',
    from: 7.4,
    to: 9.9,
    cls: 'cap',
    words: et('theory.ii.back'),
    at: () => world([0, 0]),
    off: (_, l) => (l ? [0.13, 0.04] : [0, 0.11]),
  },
  {
    id: 'middle',
    from: 10.7,
    to: 13.05,
    cls: 'cap',
    words: et('theory.ii.middle'),
    at: () => world([0, 0]),
    off: (_, l) => (l ? [0.08, 0.02] : [0, 0.072]),
  },
  {
    id: 'dm',
    from: 13,
    to: BACK - 0.1,
    cls: 'tag hot',
    node: (
      <>
        <Dm /> = {DM}°
      </>
    ),
    at: (t) => inD(t, D_R + 0.012),
    off: () => [0, 0],
  },
  {
    id: 'a',
    from: 13.2,
    to: BACK - 0.1,
    cls: 'tag cold',
    leader: true,
    node: <i>A</i>,
    at: (t) => world(polar(pose(t).apex, EDGE * 0.6), PRISM_TOP),
    off: (_, l) => (l ? [-0.03, 0.03] : [-0.035, 0.03]),
  },
  {
    id: 'relation',
    from: 13.4,
    to: BACK - 0.1,
    cls: 'term same',
    focus: 15.4,
    node: (
      <b className="frac">
        <i className="c">n</i> <span className="dim">=</span>{' '}
        <span className="over dim">
          <span>
            sin((<i>A</i> + <Dm />
            )/2)
          </span>
          <span>
            sin(<i>A</i>/2)
          </span>
        </span>
      </b>
    ),
    at: () => middle,
    grow: (t) => 0.5 + 0.5 * ramp(t, 13.4, 14.1),
    off: (t, l) => [l ? 0.16 : 0, l ? 0.04 : 0.1 + 0.05 * ramp(t, 13.4, 14.2)],
  },
  {
    id: 'unknown',
    from: 15.2,
    to: BACK + 0.3,
    cls: 'cap',
    node: et('theory.ii.unknown'),
    at: () => middle,
    off: (_, l) => (l ? [0.16, -0.04] : [0, -0.12]),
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
  warmUp: [2.8, 8.4, 11.5, 15.5, DURATION, 0],
  Stage,
  sounds: SOUNDS_II,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.ii.guess'),
    choices: [
      { label: et('theory.ii.guessA'), right: false },
      { label: et('theory.ii.guessB'), right: true },
    ],
    point: world([0, 0]),
    show: [8, 10],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
