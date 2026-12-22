/** Sheet 28's theory intro: the words, the symbols and where they hang (story and stage beside it). */
import type { ReactNode } from 'react';
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { ramp } from '../../../apparatus/film';
import { Sym } from '../../../ui/Sym';
import {
  BEATS,
  DURATION,
  FLOOR,
  GUESS_AT,
  P,
  pieceAt,
  pool,
  rig,
  shotAt,
  T_END,
  temps,
  waterTop,
} from './story';
import { Stage } from './Stage';
import { SOUNDS } from './sounds';

const hero = (t: number) => pieceAt(0, t, new THREE.Vector3());
const water = new THREE.Vector3(0.023, FLOOR + 0.014, 0);
const mouth = new THREE.Vector3(0, waterTop(GUESS_AT), 0);
const melt = (t: number) => new THREE.Vector3(-0.012, FLOOR + pool(t) / 2, 0.004);
const iceWas = hero(GUESS_AT);
const benchEdge = new THREE.Vector3(-0.05, -0.1, 0.4);
const deg = (x: number) => `${Math.round(x)} °C`;
const mix = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];
/** (m₃ − m₂), the mass of the melted ice as the notebook writes it */
const Ice = () => (
  <>
    (<Sym s="m" i="3" /> − <Sym s="m" i="2" />)
  </>
);

/** a term with its name before it, on one line */
const Row = ({
  name,
  strong = false,
  children,
}: {
  name: string;
  strong?: boolean;
  children: ReactNode;
}) => (
  <>
    <small className="dim" style={{ display: 'inline' }}>
      {name}{' '}
    </small>
    <b style={{ display: 'inline-block', ...(strong && { opacity: 1 }) }}>{children}</b>
  </>
);

function labels(et: (key: string) => string): LabelSpec[] {
  const names = { ice: et('theory.ice'), water: et('theory.water'), melt: et('theory.melt') };
  return [
    {
      id: 'in',
      from: 0.3,
      to: 2.6,
      cls: 'cap',
      words: et('theory.in'),
      at: hero,
      off: (_, l) => (l ? [0.11, 0.03] : [0, 0.075]),
    },
    {
      id: 'zero',
      from: 0.5,
      to: 2.9,
      cls: 'tag cold',
      leader: true,
      node: '0 °C',
      at: hero,
      off: (_, l) => (l ? [0.04, -0.02] : [0.026, -0.03]),
    },
    {
      id: 'melts',
      from: 2.75,
      to: GUESS_AT - 0.05,
      cls: 'cap',
      words: et('theory.melts'),
      at: () => mouth,
      off: (_, l) => (l ? [0.085, 0.03] : [0, 0.07]),
    },
    {
      id: 't1',
      from: 3,
      // still there while the student guesses
      to: GUESS_AT + 0.3,
      cls: 'tag hot',
      leader: true,
      node: (
        <>
          <Sym s="θ" i="1" /> = {P.t1} °C
        </>
      ),
      at: () => water,
      off: (_, l) => (l ? [0.055, -0.004] : [-0.002, -0.047]),
    },
    // the ice stays at 0 °C while the water cools
    {
      id: 'flow',
      from: 4.65,
      to: 6.35,
      cls: 'cap',
      words: et('theory.flow'),
      at: () => mouth,
      off: (_, l) => (l ? [0.085, 0.022] : [0, 0.05]),
    },
    {
      id: 'why',
      from: 6.45,
      to: 8.8,
      cls: 'cap',
      words: et('theory.why'),
      at: () => mouth,
      off: (_, l) => (l ? [0.085, 0.022] : [0, 0.05]),
    },
    {
      id: 'ice',
      from: 4.85,
      to: 8.3,
      cls: 'tag cold',
      leader: true,
      text: () => `${names.ice}\n0 °C`,
      at: hero,
      off: (_, l) => (l ? [-0.052, -0.012] : [-0.018, -0.054]),
    },
    {
      id: 'water',
      from: 4.85,
      to: 10.6,
      cls: 'tag hot',
      leader: true,
      text: (t) => `${names.water}\n${P.t1} → ${deg(temps(t).water)}`,
      at: () => water,
      off: (_, l) => (l ? [0.055, -0.004] : [-0.004, -0.045]),
    },
    // then the melted water warms up
    {
      id: 'warm',
      from: 8.9,
      to: 10.85,
      cls: 'cap',
      words: et('theory.warm'),
      at: () => mouth,
      off: (_, l) => (l ? [0.085, 0.022] : [0, 0.05]),
    },
    {
      id: 'melt',
      from: 8.8,
      to: 10.6,
      cls: 'tag cold',
      leader: true,
      text: (t) => `${names.melt}\n0 → ${deg(temps(t).melt)}`,
      at: melt,
      off: (_, l) => (l ? [0.07, -0.022] : [-0.006, -0.037]),
    },
    // the balance of heat
    {
      id: 't2',
      from: 11,
      to: 12.5,
      cls: 'tag same',
      leader: true,
      node: (
        <>
          <Sym s="θ" i="2" /> = {Math.round(T_END)} °C
        </>
      ),
      at: () => water,
      off: (_, l) => (l ? [0.06, -0.02] : [-0.026, -0.062]),
    },
    {
      id: 'lost',
      from: 11,
      to: 17.05,
      cls: 'term hot',
      focus: 15,
      node: (
        <>
          <small>{et('theory.lost')}</small>
          <b className="dim">
            [<Sym s="m" i="1" /> <Sym s="S" i="c" /> + (<Sym s="m" i="2" /> − <Sym s="m" i="1" />){' '}
            <Sym s="S" i="w" />]
            <br />
            (<Sym s="θ" i="1" /> − <Sym s="θ" i="2" />)
          </b>
        </>
      ),
      at: () => mouth,
      grow: (t) => 0.5 + 0.5 * ramp(t, 11, 11.6),
      off: (t, l) => mix([0, -0.02], l ? [0.155, 0.072] : [0, 0.112], ramp(t, 11, 11.7)),
    },
    {
      id: 'melting',
      from: 11.7,
      to: 17.05,
      cls: 'term cold',
      focus: 15,
      node: (
        <Row
          name={et('theory.toMelt')}
          // the unknown keeps its strength when the rest steps back
          strong
        >
          <span className="dim">
            <Ice />{' '}
          </span>
          <i className="c">L</i>
        </Row>
      ),
      at: () => iceWas,
      grow: (t) => 0.5 + 0.5 * ramp(t, 11.7, 12.3),
      off: (t, l) => mix([0, 0], l ? [0.16, 0.0585] : [0.0055, 0.1015], ramp(t, 11.7, 12.4)),
    },
    {
      id: 'warming',
      from: 12.4,
      to: 17.05,
      cls: 'term cold',
      focus: 15,
      node: (
        <Row name={'+ ' + et('theory.toWarm')}>
          <Ice /> <Sym s="S" i="w" /> <Sym s="θ" i="2" />
        </Row>
      ),
      at: melt,
      grow: (t) => 0.5 + 0.5 * ramp(t, 12.4, 13),
      off: (t, l) => mix([0, 0], l ? [0.167, 0.058] : [0.012, 0.104], ramp(t, 12.4, 13.1)),
    },
    {
      id: 'eq',
      from: 11.6,
      to: 17.05,
      cls: 'eq',
      focus: 15,
      node: '=',
      at: () => mouth,
      off: (_, l) => (l ? [0.155, 0.042] : [0, 0.0852]),
    },
    {
      id: 'assume',
      from: 12.6,
      to: 14.95,
      cls: 'note',
      node: et('theory.assume'),
      at: () => water,
      off: (_, l) => (l ? [0.13, -0.045] : [-0.026, -0.065]),
    },
    // the unknown
    {
      id: 'unknown',
      from: 15.05,
      to: 17.8,
      cls: 'cap',
      node: et('theory.unknown'),
      at: () => water,
      off: (_, l) => (l ? [0.13, -0.04] : [-0.026, -0.07]),
    },
    {
      id: 'turn',
      from: 17.95,
      to: DURATION + 9,
      cls: 'cap',
      words: et('theory.yourTurn'),
      at: () => benchEdge,
      off: () => [0, 0],
      settle: true,
    },
  ];
}

const theory: Theory = {
  duration: DURATION,
  beats: BEATS,
  shotAt,
  dark: (t) => rig(t).dark,
  warmUp: [1.5, 3.9, 6, 9.4, DURATION, 0],
  Stage,
  sounds: SOUNDS,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    // the tempting wrong one: heat goes in, so it must get hotter
    choices: [
      { label: et('theory.up'), right: false },
      { label: et('theory.same'), right: true },
      { label: et('theory.down'), right: false },
    ],
    point: mouth,
    show: [6.45, 8.8],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
