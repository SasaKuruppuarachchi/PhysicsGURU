/** Sheet 33's theory intro: the words and symbols (story and stage beside it). */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { BRIDGE, COIL } from '../../../apparatus/MetreBridge';
import { ramp } from '../../../apparatus/film';
import { LAYOUT } from '../scene/layout';
import {
  BEATS,
  dark,
  DURATION,
  foot,
  GALVO_AT,
  GUESS_AT,
  HEIGHT_O,
  jockeyAt,
  L,
  shotAt,
  T,
  wireAt,
} from './story';
import { Over } from '../../../ui/Sym';
import { Stage } from './Stage';
import { SOUNDS } from './sounds';

const mid = new THREE.Vector3(0, 0.03, 0);
const galvo = GALVO_AT.clone().setY(0.045);
const box = LAYOUT.box.clone().setY(0.06);
const coil = LAYOUT.coil.clone().setY(COIL.left[1] + 0.03);
const level = wireAt(L).setY(foot + HEIGHT_O);
const shelf = new THREE.Vector3(0.1, foot + HEIGHT_O, BRIDGE.posts.O[2]);
const mix = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];

function labels(et: (key: string) => string): LabelSpec[] {
  return [
    {
      id: 'split',
      from: 0.7,
      to: 3.2,
      cls: 'cap',
      words: et('theory.split'),
      at: (t) => T.A.clone().lerp(mid, ramp(t, 1.5, 3)),
      off: (t, l) =>
        mix(l ? [0.33, 0.12] : [0.05, 0.2], l ? [0.52, 0.12] : [0, 0.36], ramp(t, 1.5, 3)),
    },
    {
      id: 'A',
      from: 2.6,
      to: 7.3,
      cls: 'tag same',
      node: 'A',
      at: () => T.A,
      off: () => [0, 0.045],
    },
    {
      id: 'B',
      from: 3.1,
      to: 7.3,
      cls: 'tag same',
      node: 'B',
      at: () => T.B,
      off: (_, l) => (l ? [0.07, -0.09] : [0.09, -0.15]),
    },
    {
      id: 'left',
      from: 3.5,
      to: 5.15,
      cls: 'cap',
      words: et('theory.left'),
      at: () => mid,
      off: (_, l) => (l ? [0.52, 0.12] : [0, 0.36]),
    },
    {
      id: 'right',
      from: 5.3,
      to: 6.9,
      cls: 'cap',
      words: et('theory.right'),
      at: () => mid,
      off: (_, l) => (l ? [0.52, 0.12] : [0, 0.36]),
    },
    // named for the guess
    {
      id: 'known',
      from: 6.5,
      to: 7.7,
      cls: 'tag hot',
      node: <i>R′</i>,
      at: () => box,
      off: () => [0.02, 0.05],
    },
    {
      id: 'sought',
      from: 6.5,
      to: 7.7,
      cls: 'tag cold',
      node: <i>R</i>,
      at: () => coil,
      off: () => [0.05, 0.02],
    },
    {
      id: 'zero',
      from: 8.1,
      to: 9.7,
      cls: 'cap',
      words: et('theory.zero'),
      at: (t) => jockeyAt(t).pos,
      off: (_, l) => (l ? [0.3, 0.1] : [0, 0.3]),
    },
    {
      id: 'same',
      from: 9.85,
      to: 12.1,
      cls: 'cap',
      words: et('theory.same'),
      at: () => level,
      off: (_, l) => (l ? [0.32, 0.06] : [0.03, 0.2]),
    },
    {
      id: 'height',
      from: 9.75,
      to: 12.1,
      cls: 'tag same',
      leader: true,
      node: et('theory.height'),
      at: () => shelf,
      off: (_, l) => (l ? [0.12, -0.1] : [0, -0.2]),
    },
    // the parts of the relation at the things they describe
    {
      id: 'rBox',
      from: 12.4,
      to: 16.9,
      cls: 'tag hot',
      node: <i>R′</i>,
      at: () => box,
      off: () => [0, 0.05],
    },
    {
      id: 'l',
      from: 12.6,
      to: 16.9,
      cls: 'tag hot',
      node: <i>l</i>,
      at: () => wireAt(L / 2),
      off: () => [0, -0.05],
    },
    {
      id: 'rCoil',
      from: 12.8,
      to: 16.9,
      cls: 'tag cold',
      node: <i>R</i>,
      at: () => coil,
      off: () => [0, 0.05],
    },
    {
      id: 'rest',
      from: 13,
      to: 16.9,
      cls: 'tag cold',
      node: (
        <>
          100 − <i>l</i>
        </>
      ),
      at: () => wireAt(50 + L / 2),
      off: () => [0, -0.055],
    },
    {
      id: 'left-side',
      from: 13,
      to: 16.9,
      cls: 'term same',
      focus: 15,
      node: (
        <b className="dim">
          <Over a={<i>R′</i>} b={<i>l</i>} />
        </b>
      ),
      at: () => mid,
      grow: (t) => 0.5 + 0.5 * ramp(t, 13, 13.7),
      off: (t, l) =>
        mix(l ? [0.2, 0.1] : [-0.2, 0.1], l ? [0.36, 0.12] : [-0.12, 0.4], ramp(t, 13, 13.8)),
    },
    {
      id: 'equals',
      from: 14.5,
      to: 16.9,
      cls: 'eq',
      focus: 15,
      node: '=',
      at: () => mid,
      off: (_, l) => (l ? [0.45, 0.12] : [-0.05, 0.4]),
    },
    {
      id: 'right-side',
      from: 13.9,
      to: 16.9,
      cls: 'term same',
      focus: 15,
      node: (
        <b>
          <Over a={<i className="c">R</i>} b={<i>100 − l</i>} />
        </b>
      ),
      at: () => mid,
      grow: (t) => 0.5 + 0.5 * ramp(t, 13.9, 14.6),
      off: (t, l) =>
        mix(l ? [0.5, 0] : [0.2, 0.1], l ? [0.57, 0.12] : [0.075, 0.4], ramp(t, 13.9, 14.7)),
    },
    {
      id: 'unknown',
      from: 14.9,
      to: 17.1,
      cls: 'cap',
      node: et('theory.unknown'),
      at: () => mid,
      off: (_, l) => (l ? [0.47, -0.1] : [0, -0.4]),
    },
    {
      id: 'turn',
      from: 17.2,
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
  warmUp: [2, 4.6, 10.6, 13.5, DURATION, 0],
  Stage,
  sounds: SOUNDS,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    choices: [
      { label: et('theory.guessA'), right: true },
      { label: et('theory.guessMid'), right: false },
      { label: et('theory.guessB'), right: false },
    ],
    point: galvo,
    show: [8.1, 10],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
