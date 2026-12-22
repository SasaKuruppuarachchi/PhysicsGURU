/** Sheet 35's theory intro: the words and symbols (story and stage beside it). */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { pulse, ramp } from '../../../apparatus/film';
import { Over, Sym } from '../../../ui/Sym';
import { onPot, PER_VOLT } from '../../../apparatus/FilmPot';
import {
  bar1,
  bar2,
  BEATS,
  dark,
  DURATION,
  GUESS_AT,
  jockeyAt,
  L1,
  L2,
  levelAt,
  shotAt,
  SWITCH,
  T,
  E1,
  E2,
} from './story';
import { Stage } from './Stage';
import { SOUNDS } from './sounds';

const mid = new THREE.Vector3(0, 0.08, 0);
const mix = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];
const barMid = (b: { top: THREE.Vector3; volts: number }) =>
  b.top.clone().setY(b.top.y - (b.volts * PER_VOLT) / 2);

function labels(et: (key: string) => string): LabelSpec[] {
  return [
    {
      id: 'slope',
      from: 1.3,
      to: 3.7,
      cls: 'cap',
      words: et('theory.slope'),
      at: (t) => T.A.clone().lerp(mid, ramp(t, 1.4, 3)),
      off: (_, l) => (l ? [0.8, 0.2] : [0, 0.36]),
    },
    {
      id: 'e2',
      from: 3.8,
      to: GUESS_AT + 0.3,
      cls: 'tag cold',
      node: <Sym s="E" i="2" />,
      at: (t) => barMid(bar2(t)),
      off: (t) => [0.04, -0.09 * pulse(t, 3.9, 4.1, 4.5, 4.8)],
    },
    {
      id: 'where',
      from: 4.15,
      to: 6.5,
      cls: 'cap',
      words: et('theory.where'),
      at: () => mid,
      off: (_, l) => (l ? [0.8, 0.2] : [0, 0.36]),
    },
    {
      id: 'here',
      from: 6.55,
      to: GUESS_AT,
      cls: 'cap',
      words: et('theory.here'),
      at: () => mid,
      off: (_, l) => (l ? [0.8, 0.2] : [0, 0.32]),
    },
    {
      id: 'whole',
      from: 7.2,
      to: 8.95,
      cls: 'note',
      node: et('theory.whole'),
      at: () => mid,
      off: (_, l) => (l ? [0.8, -0.02] : [0, -0.42]),
    },
    {
      id: 'e1',
      from: SWITCH + 0.3,
      to: 13.3,
      cls: 'tag hot',
      node: <Sym s="E" i="1" />,
      at: (t) => barMid(bar1(t)),
      off: () => [0.045, 0],
    },
    {
      id: 'longer',
      from: 11.45,
      to: 13.4,
      cls: 'cap',
      words: et('theory.longer'),
      at: () => mid,
      off: (_, l) => (l ? [0.8, 0.2] : [0, 0.36]),
    },
    // the parts of the relation at the things they describe
    {
      id: 'v2',
      from: 13.6,
      to: 18.1,
      cls: 'tag cold',
      node: <Sym s="E" i="2" />,
      at: () => levelAt(L2).setY(levelAt(0).y - (E2 * PER_VOLT) / 2),
      off: () => [-0.045, 0],
    },
    {
      id: 'v1',
      from: 13.8,
      to: 18.1,
      cls: 'tag hot',
      node: <Sym s="E" i="1" />,
      at: () => levelAt(L1).setY(levelAt(0).y - (E1 * PER_VOLT) / 2),
      off: () => [0.045, 0],
    },
    {
      id: 'l2',
      from: 14,
      to: 18.1,
      cls: 'tag cold',
      node: <Sym s="l" i="2" />,
      at: () => onPot(L2),
      off: () => [0, -0.05],
    },
    {
      id: 'l1',
      from: 14.2,
      to: 18.1,
      cls: 'tag hot',
      node: <Sym s="l" i="1" />,
      at: () => onPot(L1),
      off: () => [0.03, -0.05],
    },
    {
      id: 'emfs',
      from: 14.2,
      to: 18.1,
      cls: 'term same',
      node: (
        <b>
          <Over a={<Sym s="E" i="1" />} b={<Sym s="E" i="2" />} />
        </b>
      ),
      at: () => mid,
      grow: (t) => 0.5 + 0.5 * ramp(t, 14.2, 14.9) + 0.35 * ramp(t, 16.1, 16.6),
      off: (t, l) =>
        mix(l ? [0.4, 0.05] : [-0.1, 0.12], l ? [0.56, 0.16] : [-0.1, 0.42], ramp(t, 14.2, 15)),
    },
    {
      id: 'equals',
      from: 14.9,
      to: 18.1,
      cls: 'eq',
      focus: 16.1,
      node: '=',
      at: () => mid,
      off: (_, l) => (l ? [0.68, 0.16] : [0, 0.42]),
    },
    {
      id: 'lengths',
      from: 14.6,
      to: 18.1,
      cls: 'term same',
      focus: 16.1,
      node: (
        <b className="dim">
          <Over a={<Sym s="l" i="1" />} b={<Sym s="l" i="2" />} />
        </b>
      ),
      at: () => mid,
      grow: (t) => 0.5 + 0.5 * ramp(t, 14.6, 15.3),
      off: (t, l) =>
        mix(l ? [0.6, 0] : [0.1, 0], l ? [0.8, 0.16] : [0.1, 0.42], ramp(t, 14.6, 15.4)),
    },
    {
      id: 'unknown',
      from: 16.1,
      to: 18.4,
      cls: 'cap',
      node: et('theory.unknown'),
      at: () => mid,
      off: (_, l) => (l ? [0.8, -0.12] : [0, -0.54]),
    },
    {
      id: 'turn',
      from: 18.5,
      to: DURATION + 9,
      cls: 'cap',
      words: et('theory.yourTurn'),
      at: () => new THREE.Vector3(0, -0.1, 0.4),
      off: () => [0, 0],
      settle: true,
    },
  ];
}

const theory: Theory = {
  duration: DURATION,
  beats: BEATS,
  shotAt,
  dark,
  warmUp: [3.2, 5.4, 12.4, 15.4, DURATION, 0],
  Stage,
  sounds: SOUNDS,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    choices: [
      { label: et('theory.guessLonger'), right: true },
      { label: et('theory.guessSame'), right: false },
      { label: et('theory.guessShorter'), right: false },
    ],
    point: jockeyAt(GUESS_AT).pos,
    show: [11.5, 13.4],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
