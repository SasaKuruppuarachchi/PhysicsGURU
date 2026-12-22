/** Sheet 32's theory intro: the words, the symbols and where they hang. */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { ramp } from '../../../apparatus/film';
import { Sym } from '../../../ui/Sym';
import { BACK, BEATS, blocks, circuit, dark, DURATION, GUESS_AT, P, shotAt, TALL } from './story';
import { CELL, FILM } from './loop';
import { Stage } from './Stage';
import { SOUNDS } from './sounds';

const cell = new THREE.Vector3(0, CELL.y, CELL.z);
const centre = new THREE.Vector3(0, 0.06, 0);
const dial = (item: 'amm' | 'volt') => FILM[item].at.clone().add(new THREE.Vector3(0, 0.04, -0.01));
const amm = dial('amm');
const volt = dial('volt');
const mix = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];
type Size = 'E' | 'r' | 'R1' | 'V';
/** the middle of a block (E: the whole outline on the cell) */
const size = (k: Size) => (t: number) => {
  const all = blocks(t);
  const b = k === 'E' ? { foot: all.r.foot, size: P.E * 1.2 } : all[k];
  return b.foot.clone().add(new THREE.Vector3(0, (b.size * TALL) / 2, 0));
};
const mA = (t: number) => Math.round(circuit(t).I * 200) * 5;
const mV = (t: number) => Math.round(circuit(t).V * 100) * 10;

/** where the relation is written, from the middle of the bench: portrait, landscape */
const LINE = { p: 0.255, l: 0.07 };
const RISE = 14.1;
const HOT = { color: '#ffcf7a' };
/** an unknown: room to grow when it is picked out */
const PICK = { ...HOT, margin: '0 0.16em' };
const COLD = { color: '#a6e3ff' };

function labels(et: (key: string) => string): LabelSpec[] {
  /** a block's symbol that rises to its place in E = I r + I R₁ + V */
  const term = (
    id: string,
    node: LabelSpec['node'],
    k: Size,
    off: [number, number],
    cls: LabelSpec['cls'],
    from: number,
    x: { p: number; l: number },
  ): LabelSpec => ({
    id,
    from,
    to: RISE + 0.9,
    cls,
    node,
    at: (t) => size(k)(t).lerp(centre, ramp(t, RISE, RISE + 0.9)),
    off: (t, l) => mix(off, l ? [x.l, LINE.l] : [x.p, LINE.p], ramp(t, RISE, RISE + 0.9)),
  });
  return [
    {
      id: 'push',
      from: 0.4,
      to: 2.9,
      cls: 'cap',
      words: et('theory.push'),
      at: () => cell,
      off: (_, l) => (l ? [0.085, 0.018] : [0, 0.052]),
    },
    {
      id: 'inner',
      from: 1.1,
      to: 2.9,
      cls: 'tag hot',
      leader: true,
      node: et('theory.inner'),
      at: () => cell,
      off: (_, l) => (l ? [0.085, -0.02] : [0, -0.05]),
    },
    {
      id: 'loop',
      from: 3.2,
      to: 5.7,
      cls: 'cap',
      words: et('theory.loop'),
      at: () => centre,
      off: (_, l) => (l ? [0.36, 0.06] : [0, 0.23]),
    },
    {
      id: 'I',
      from: 3.8,
      to: 14,
      cls: 'tag hot',
      leader: true,
      text: (t) => `I = ${mA(t)} mA`,
      at: () => amm,
      off: (_, l) => (l ? [-0.03, -0.11] : [-0.02, -0.105]),
    },
    {
      id: 'V',
      from: 4,
      to: 9.2,
      cls: 'tag cold',
      leader: true,
      text: (t) => `V = ${mV(t)} mV`,
      at: () => volt,
      off: (_, l) => (l ? [0.05, -0.08] : [0.05, -0.08]),
    },
    // the answer to the guess
    {
      id: 'falls',
      from: 7.4,
      to: 9.2,
      cls: 'cap',
      words: et('theory.falls'),
      at: () => centre,
      off: (_, l) => (l ? [0.36, 0.09] : [0, 0.28]),
    },
    // why: E is shared out, and one part stays in the cell
    {
      id: 'parts',
      from: 9.5,
      to: 11.5,
      cls: 'cap',
      words: et('theory.parts'),
      at: () => centre,
      off: (_, l) => (l ? [0.36, 0.08] : [0, 0.285]),
    },
    {
      id: 'inside',
      from: 11.6,
      to: 14,
      cls: 'cap',
      words: et('theory.inside'),
      at: () => centre,
      off: (_, l) => (l ? [0.36, 0.08] : [0, 0.285]),
    },
    {
      id: 'emf',
      from: 9.9,
      to: 11.5,
      cls: 'tag hot',
      leader: true,
      node: et('theory.emf'),
      at: size('E'),
      off: (_, l) => (l ? [0.14, -0.05] : [0.02, -0.13]),
    },
    // each block's symbol rises into the relation
    term('tE', <i>E</i>, 'E', [0.026, 0.012], 'tag hot', 11.6, { p: -0.12, l: 0.262 }),
    term(
      'tr',
      <>
        <i>I</i> <i>r</i>
      </>,
      'r',
      [-0.042, 0],
      'tag hot',
      11.4,
      { p: -0.045, l: 0.325 },
    ),
    term(
      'tR',
      <>
        <i>I</i> <Sym s="R" i="1" />
      </>,
      'R1',
      [0.044, 0.004],
      'tag hot',
      11.4,
      { p: 0.035, l: 0.39 },
    ),
    term('tV', <i>V</i>, 'V', [0.03, 0], 'tag cold', 11.4, { p: 0.115, l: 0.455 }),
    {
      id: 'sum',
      from: RISE + 0.75,
      to: 17.5,
      cls: 'term same',
      focus: 15.7,
      node: (
        <b style={{ fontSize: 33 }}>
          <i className="c" style={PICK}>
            E
          </i>
          {' = '}
          <i style={HOT}>I</i>{' '}
          <i className="c" style={PICK}>
            r
          </i>
          <span className="dim">
            {' + '}
            <span style={HOT}>
              <i>I</i> <Sym s="R" i="1" />
            </span>
            {' + '}
            <i style={COLD}>V</i>
          </span>
        </b>
      ),
      at: () => centre,
      off: (_, l) => (l ? [0.36, LINE.l] : [0, LINE.p]),
    },
    {
      id: 'ideal',
      from: 14,
      to: 15.6,
      cls: 'note',
      node: et('theory.ideal'),
      at: () => centre,
      off: (_, l) => (l ? [0.36, -0.09] : [0, -0.2]),
    },
    {
      id: 'unknown',
      from: 15.65,
      to: BACK - 0.1,
      cls: 'cap',
      node: et('theory.unknown'),
      at: () => centre,
      off: (_, l) => (l ? [0.36, -0.09] : [0, -0.21]),
    },
    {
      id: 'turn',
      from: 18,
      to: DURATION + 9,
      cls: 'cap',
      words: et('theory.yourTurn'),
      at: () => new THREE.Vector3(0, -0.12, 0.42),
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
  warmUp: [2, 5, 8.6, 12, 15, DURATION, 0],
  Stage,
  sounds: SOUNDS,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    choices: [
      { label: et('theory.guessUp'), right: false },
      { label: et('theory.guessSame'), right: false },
      { label: et('theory.guessDown'), right: true },
    ],
    point: centre,
    show: [7.4, 9.2],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
