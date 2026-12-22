/** Sheet 37's theory intro: the words and symbols (story and stage beside it). */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { ramp } from '../../../apparatus/film';
import { Sym } from '../../../ui/Sym';
import { LAYOUT } from '../scene/layout';
import { onPot, PER_VOLT } from '../../../apparatus/FilmPot';
import { barLost, barV, BEATS, dark, DURATION, GUESS_AT, JOIN, L, L0, shotAt } from './story';
import { Stage } from './Stage';
import { SOUNDS } from './sounds';

const mid = new THREE.Vector3(0, 0.08, 0);
const cell = LAYOUT.lecl.clone().setY(0.1);
const pot = LAYOUT.lecl.clone().add(new THREE.Vector3(0.012, 0.04, 0.01));
const box = LAYOUT.box.clone().setY(0.06);
const mix = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];
const barMid = (b: { top: THREE.Vector3; volts: number }) =>
  b.top.clone().setY(b.top.y - (b.volts * PER_VOLT) / 2);
const cm = (x: number) => `${Math.round(x)} cm`;

function labels(et: (key: string) => string): LabelSpec[] {
  return [
    {
      id: 'alone',
      from: 0.5,
      to: 2.5,
      cls: 'cap',
      words: et('theory.alone'),
      at: () => cell,
      off: (_, l) => (l ? [0.24, 0.05] : [0, 0.24]),
    },
    {
      id: 'e',
      from: 1.2,
      to: 5.1,
      cls: 'tag hot',
      node: <i>E</i>,
      at: (t) => barMid(barV(t)),
      off: (t) => [-0.03 + 0.07 * ramp(t, 2.4, 3.2), 0],
    },
    {
      id: 'fits',
      from: 3,
      to: 5,
      cls: 'cap',
      words: et('theory.fits'),
      at: () => mid,
      off: (_, l) => (l ? [0.8, 0.2] : [0, 0.36]),
    },
    {
      id: 'l0',
      from: 3.9,
      to: 5.1,
      cls: 'tag cold',
      node: (
        <>
          <Sym s="l" i="0" /> = {cm(L0)}
        </>
      ),
      at: () => onPot(L0 - 30),
      off: () => [0.05, -0.08],
    },
    {
      id: 'join',
      from: 5,
      to: GUESS_AT,
      cls: 'cap',
      words: et('theory.join'),
      at: () => box,
      off: (_, l) => (l ? [0.42, 0.05] : [0, 0.3]),
    },
    {
      id: 'R',
      from: 5.5,
      to: 9.4,
      cls: 'tag same',
      node: <i>R</i>,
      at: () => box,
      off: () => [0, 0.05],
    },
    {
      id: 'inside',
      from: JOIN + 0.2,
      to: 9.6,
      cls: 'cap',
      words: et('theory.inside'),
      at: () => cell,
      off: (_, l) => (l ? [0.3, 0.08] : [0.04, 0.25]),
    },
    {
      id: 'r',
      from: JOIN + 0.4,
      to: 9.6,
      cls: 'tag same',
      leader: true,
      node: <i>r</i>,
      at: () => pot,
      off: () => [0.03, -0.13],
    },
    {
      id: 'V',
      from: JOIN + 0.5,
      to: 13.5,
      cls: 'tag hot',
      node: <i>V</i>,
      at: (t) => barMid(barV(t)),
      off: (t) => [-0.03 + 0.07 * ramp(t, 9.6, 10.4), 0],
    },
    {
      id: 'lost',
      from: JOIN + 0.6,
      to: 9.5,
      cls: 'tag same',
      node: et('theory.lost'),
      at: (t) => barMid(barLost(t)),
      off: () => [-0.01, -0.05],
    },
    {
      id: 'shorter',
      from: 11.65,
      to: 13.6,
      cls: 'cap',
      words: et('theory.shorter'),
      at: () => mid,
      off: (_, l) => (l ? [0.8, 0.2] : [0, 0.34]),
    },
    // the parts of the relation at the things they describe
    {
      id: 'l0b',
      from: 12.2,
      to: 17.4,
      cls: 'tag cold',
      node: <Sym s="l" i="0" />,
      at: () => onPot(L0),
      off: () => [0.03, -0.05],
    },
    {
      id: 'lb',
      from: 12.4,
      to: 17.4,
      cls: 'tag hot',
      node: <i>l</i>,
      at: () => onPot(L),
      off: () => [0, -0.05],
    },
    {
      id: 'eR',
      from: 14.6,
      to: 17.4,
      cls: 'tag same',
      node: <i>R</i>,
      at: () => box,
      off: () => [0, 0.05],
    },
    {
      id: 'eE',
      from: 14.6,
      to: 17.4,
      cls: 'tag same',
      node: (
        <>
          <i>E</i>, <i>r</i>
        </>
      ),
      at: () => cell,
      off: () => [0, 0.09],
    },
    {
      id: 'volts',
      from: 13.9,
      to: 17.4,
      cls: 'term same',
      focus: 15.5,
      node: (
        <b>
          <i className="dim">V</i> <span className="dim">=</span>{' '}
          <span className="over">
            <span className="dim">
              <i>E</i> · <i>R</i>
            </span>
            <span>
              <span className="dim">
                <i>R</i> +
              </span>{' '}
              <i className="c">r</i>
            </span>
          </span>
        </b>
      ),
      at: () => mid,
      grow: (t) => 0.5 + 0.5 * ramp(t, 13.9, 14.6),
      off: (t, l) =>
        mix(l ? [0.4, 0.05] : [-0.1, 0.1], l ? [0.56, 0.16] : [-0.07, 0.42], ramp(t, 13.9, 14.8)),
    },
    {
      id: 'length',
      from: 14.6,
      to: 17.4,
      cls: 'term same',
      focus: 15.5,
      node: (
        <b className="dim">
          = <i>k</i> · <i>l</i>
        </b>
      ),
      at: () => mid,
      grow: (t) => 0.5 + 0.5 * ramp(t, 14.6, 15.2),
      off: (t, l) =>
        mix(l ? [0.7, 0] : [0.1, 0], l ? [0.86, 0.16] : [0.155, 0.42], ramp(t, 14.6, 15.4)),
    },
    {
      id: 'unknown',
      from: 15.4,
      to: 17.8,
      cls: 'cap',
      node: et('theory.unknown'),
      at: () => mid,
      off: (_, l) => (l ? [0.8, -0.12] : [0, -0.56]),
    },
    {
      id: 'turn',
      from: 17.9,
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
  warmUp: [1.9, 4.4, 8.8, 10.7, 15.4, DURATION, 0],
  Stage,
  sounds: SOUNDS,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    choices: [
      { label: et('theory.guessLonger'), right: false },
      { label: et('theory.guessSame'), right: false },
      { label: et('theory.guessShorter'), right: true },
    ],
    point: cell,
    show: [11.8, 13.6],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
