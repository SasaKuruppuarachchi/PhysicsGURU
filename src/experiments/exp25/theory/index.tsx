/** Sheet 25's theory intro: the words, the symbols and where they hang (story and stage beside it). */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { ramp } from '../../../apparatus/film';
import { Sym } from '../../../ui/Sym';
import { GAS_PARAMS } from '../../../sim/gasParams';
import { BULB_AT } from '../scene/layout';
import {
  BACK,
  BEATS,
  C_AXIS,
  dark,
  DURATION,
  GUESS_AT,
  hAt,
  M_AXIS,
  manometer,
  shotAt,
  theta,
  THETA,
  yMm,
} from './story';
import { Stage } from './Stage';
import { SOUNDS } from './sounds';

const P_MM = GAS_PARAMS.pointerMm;
const inC = (mm: number) => new THREE.Vector3(C_AXIS.x, yMm(mm), C_AXIS.z);
const inM = (mm: number) => new THREE.Vector3(M_AXIS.x, yMm(mm), M_AXIS.z);
const mark = inC(P_MM);
const mix = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];

function labels(et: (key: string) => string): LabelSpec[] {
  return [
    {
      id: 'strike',
      from: 0.9,
      to: 3.2,
      cls: 'cap',
      words: et('theory.strike'),
      at: () => BULB_AT,
      off: (_, l) => (l ? [0.07, 0.025] : [0, 0.05]),
    },
    {
      id: 'scale',
      from: 1.2,
      to: 3.2,
      cls: 'note',
      node: et('theory.scale'),
      at: () => BULB_AT,
      off: (_, l) => (l ? [0.07, -0.025] : [0, -0.052]),
    },
    {
      id: 'push',
      from: 3.5,
      to: GUESS_AT - 0.02,
      cls: 'cap',
      words: et('theory.push'),
      at: () => mark,
      off: (_, l) => (l ? [0.19, 0.06] : [-0.03, 0.17]),
    },
    {
      id: 'c',
      from: 4,
      to: 9,
      cls: 'tag same',
      leader: true,
      node: 'C',
      at: (t) => inC(manometer(t).c - 8),
      off: (_, l) => (l ? [0.035, -0.03] : [-0.06, -0.035]),
    },
    {
      id: 'theta',
      from: 5.4,
      to: 9,
      cls: 'tag hot',
      leader: true,
      text: (t) => `${Math.round(theta(t))} °C`,
      at: () => BULB_AT,
      off: (_, l) => (l ? [0.07, -0.02] : [0.05, -0.03]),
    },
    {
      id: 'faster',
      from: 5.7,
      to: 9,
      cls: 'cap',
      words: et('theory.faster'),
      at: () => mark,
      off: (_, l) => (l ? [0.19, 0.06] : [-0.03, 0.17]),
    },
    {
      id: 'raise',
      from: 9.3,
      to: 11.8,
      cls: 'cap',
      words: et('theory.raise'),
      at: () => inM(P_MM + 190),
      off: (_, l) => (l ? [0.21, 0] : [-0.03, 0.09]),
    },
    {
      id: 'p',
      from: 9.3,
      to: 14.5,
      cls: 'tag same',
      node: 'P',
      at: () => mark,
      off: () => [-0.018, 0.004],
    },
    {
      id: 'm',
      from: 9.3,
      to: 11.9,
      cls: 'tag same',
      node: 'M',
      at: (t) => inM(manometer(t).m),
      off: () => [0, 0.018],
    },
    {
      id: 'h',
      from: 9.6,
      to: 12,
      cls: 'tag cold',
      node: <Sym s="h" i="θ" />,
      at: (t) => {
        const m = manometer(t);
        return inM((m.c + m.m) / 2);
      },
      off: () => [0.03, 0],
    },
    {
      id: 'volume',
      from: 10.9,
      to: 14.4,
      cls: 'tag hot',
      leader: true,
      node: et('theory.volume'),
      at: () => mark,
      off: (_, l) => (l ? [0.19, 0.02] : [0.02, -0.03]),
    },
    {
      id: 'even',
      from: 11.82,
      to: 14.55,
      cls: 'cap',
      words: et('theory.even'),
      at: () => inM(P_MM + 190),
      off: (_, l) => (l ? [0.21, 0] : [-0.03, 0.09]),
    },
    ...THETA.map((th, i): LabelSpec => ({
      id: `at${th}`,
      from: [12, 12.1, 13.8][i]!,
      to: 14.55,
      cls: 'tag same',
      node: `${th} °C`,
      at: () => inM(P_MM + hAt(th)),
      off: () => [0.036, 0],
    })),
    ...[0, 1].map((i): LabelSpec => ({
      id: `step${i}`,
      from: [12.6, 13.9][i]!,
      to: 14.55,
      cls: 'tag cold',
      node: `+${Math.round(hAt(THETA[i + 1]!) - hAt(THETA[i]!))} mm`,
      at: () => inM(P_MM + (hAt(THETA[i]!) + hAt(THETA[i + 1]!)) / 2),
      off: () => [0.036, 0],
    })),
    // the relation
    {
      id: 'pTheta',
      from: 15,
      to: BACK - 0.1,
      cls: 'term hot',
      focus: 16.2,
      node: (
        <>
          <small>{et('theory.pTheta')}</small>
          <b className="dim">
            <Sym s="P" i="θ" />
          </b>
        </>
      ),
      at: () => BULB_AT,
      grow: (t) => 0.5 + 0.5 * ramp(t, 15, 15.7),
      off: (t, l) => mix([0, 0], l ? [0.092, 0.035] : [0, 0.079], ramp(t, 15, 15.7)),
    },
    {
      id: 'law',
      from: 15.3,
      to: BACK - 0.1,
      cls: 'term same',
      focus: 16.2,
      node: (
        <b>
          <span className="dim">
            = <Sym s="P" i="0" /> (1 +{' '}
          </span>
          <span className="c">
            <Sym s="γ" i="V" />
          </span>
          <span className="dim">
            {' '}
            <i>θ</i>)
          </span>
        </b>
      ),
      at: () => BULB_AT,
      grow: (t) => 0.5 + 0.5 * ramp(t, 15.3, 16),
      off: (t, l) => mix([0, 0.01], l ? [0.092, 0.012] : [0, 0.057], ramp(t, 15.3, 16)),
    },
    {
      id: 'unknown',
      from: 15.5,
      to: BACK + 0.08,
      cls: 'cap',
      node: et('theory.unknown'),
      at: () => BULB_AT,
      off: (_, l) => (l ? [0.092, -0.025] : [0, -0.062]),
    },
    {
      id: 'turn',
      from: BACK + 0.1,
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
  warmUp: [2.4, 7.5, 11.5, 14, DURATION, 0],
  Stage,
  sounds: SOUNDS,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    // the tempting wrong one: the mercury of a thermometer rises when it gets warm
    choices: [
      { label: et('theory.guessUp'), right: false },
      { label: et('theory.guessSame'), right: false },
      { label: et('theory.guessDown'), right: true },
    ],
    point: mark,
    show: [7.4, 9.2],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
