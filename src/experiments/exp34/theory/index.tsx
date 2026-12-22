/** Sheet 34's theory intro: the words, the symbols and where they hang (story and stage beside it). */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { BRIDGE } from '../../../apparatus/MetreBridge';
import { ramp } from '../../../apparatus/film';
import { Sym } from '../../../ui/Sym';
import { LAYOUT } from '../scene/layout';
import {
  BACK,
  BEATS,
  COIL_AT,
  dark,
  DURATION,
  GUESS_AT,
  L,
  resistance,
  scaleX,
  shotAt,
  theta,
  THETA,
  TURN,
  WIRE,
} from './story';
import { electron, Stage } from './Stage';
import { SOUNDS } from './sounds';

const mix = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];
/** an ion in the front layer */
const ION_AT = COIL_AT.clone().add(new THREE.Vector3(-0.0115, 0.0165, TURN.R + 0.0045));
const FOLLOW = 18;
const now = { p: new THREE.Vector3(), tail: new THREE.Vector3(), since: 0, hit: 0, show: 0 };
const electronAt = (t: number) => electron(FOLLOW, t, now).p.clone().add(COIL_AT);
const onScale = (i: 0 | 1) => new THREE.Vector3(scaleX(L[i]), 0.0225, BRIDGE.wireZ + 0.034);

function labels(et: (key: string) => string): LabelSpec[] {
  return [
    {
      id: 'inside',
      from: 0.5,
      to: 2.7,
      cls: 'cap',
      words: et('theory.inside'),
      at: (t) => COIL_AT.clone().lerp(WIRE, ramp(t, 0.6, 1.9)),
      off: (_, l) => (l ? [0.1, 0.025] : [0, 0.055]),
    },
    {
      id: 'scale',
      from: 1.3,
      to: 2.9,
      cls: 'note',
      node: et('theory.scale'),
      at: () => WIRE,
      off: (_, l) => (l ? [0.1, -0.022] : [0, -0.042]),
    },
    {
      id: 'ion',
      from: 2.2,
      to: GUESS_AT - 0.1,
      cls: 'tag hot',
      leader: true,
      node: et('theory.ion'),
      at: () => ION_AT,
      off: (_, l) => (l ? [0.082, -0.018] : [-0.004, 0.026]),
    },
    {
      id: 'electron',
      from: 2.9,
      to: GUESS_AT - 0.1,
      cls: 'tag cold',
      leader: true,
      node: et('theory.electron'),
      at: electronAt,
      // the name stands still, its line follows the electron
      off: (t, l) => {
        const p = electronAt(t);
        return [WIRE.x + (l ? 0.075 : 0.008) - p.x, WIRE.y - (l ? 0.026 : 0.04) - p.y];
      },
    },
    {
      id: 'current',
      from: 2.9,
      to: GUESS_AT - 0.02,
      cls: 'cap',
      words: et('theory.current'),
      at: () => WIRE,
      off: (_, l) => (l ? [0.1, 0.025] : [0, 0.066]),
    },
    {
      id: 'heat',
      from: 5.3,
      to: 8.7,
      cls: 'tag hot',
      leader: true,
      text: (t) => `${Math.round(theta(t))} °C\n${Math.round(resistance(theta(t)))} Ω`,
      at: () => WIRE.clone().add(new THREE.Vector3(0.012, -TURN.r, 0.004)),
      off: (_, l) => (l ? [0.045, -0.012] : [0.006, -0.031]),
    },
    {
      id: 'why',
      from: 5.6,
      to: 8.7,
      cls: 'cap',
      words: et('theory.why'),
      at: () => WIRE,
      off: (_, l) => (l ? [0.115, 0.02] : [0, 0.064]),
    },
    // the bridge finds it
    {
      id: 'moves',
      from: 9.8,
      to: 13.55,
      cls: 'cap',
      words: et('theory.moves'),
      at: () => new THREE.Vector3(0.058, 0.02, BRIDGE.wireZ),
      off: (_, l) => (l ? [0.23, 0.03] : [-0.012, 0.13]),
    },
    ...([0, 1] as const).map((i): LabelSpec => ({
      id: `l${i}`,
      from: [9.9, 12.5][i]!,
      to: 13.65,
      cls: i ? 'tag hot' : 'tag cold',
      leader: true,
      node: (
        <>
          {`${THETA[i]} °C\n`}
          <Sym s="l" />
          {` = ${L[i].toFixed(1)} cm`}
        </>
      ),
      at: () => onScale(i),
      off: (_, l) =>
        l ? [i ? 0.055 : -0.05, i ? 0.045 : -0.02] : [i ? 0.03 : -0.045, i ? 0.075 : -0.02],
    })),
    {
      id: 'zero',
      from: 12.6,
      to: 13.65,
      cls: 'tag same',
      leader: true,
      node: et('theory.zero'),
      at: () => LAYOUT.galvo.clone().add(new THREE.Vector3(0, 0.042, -0.012)),
      off: (_, l) => (l ? [0.12, 0] : [-0.03, -0.075]),
    },
    // the relation
    {
      id: 'rTheta',
      from: 14.8,
      to: BACK - 0.1,
      cls: 'term hot',
      focus: 16.2,
      node: (
        <>
          <small>{et('theory.rTheta')}</small>
          <b className="dim">
            <Sym s="R" i="θ" />
          </b>
        </>
      ),
      at: () => WIRE,
      grow: (t) => 0.5 + 0.5 * ramp(t, 14.8, 15.4),
      off: (t, l) => mix([0, 0], l ? [0.1, 0.03] : [0, 0.062], ramp(t, 14.8, 15.4)),
    },
    {
      id: 'law',
      from: 15,
      to: BACK - 0.1,
      cls: 'term same',
      focus: 16.2,
      node: (
        <b>
          <span className="dim">
            = <Sym s="R" i="0" /> (1 +{' '}
          </span>
          <i className="c">α</i>
          <span className="dim">
            {' '}
            <i>θ</i>)
          </span>
        </b>
      ),
      at: () => WIRE,
      grow: (t) => 0.5 + 0.5 * ramp(t, 15, 15.7),
      off: (t, l) => mix([0, 0], l ? [0.1, 0.008] : [0, 0.043], ramp(t, 15, 15.7)),
    },
    {
      id: 'unknown',
      from: 15.55,
      to: BACK,
      cls: 'cap',
      node: et('theory.unknown'),
      at: () => WIRE,
      off: (_, l) => (l ? [0.1, -0.022] : [0, -0.042]),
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
  warmUp: [2.5, 6.5, 10, 12.9, DURATION, 0],
  Stage,
  sounds: SOUNDS,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    // the tempting wrong one: hot electrons are thought to get through more easily
    choices: [
      { label: et('theory.guessLess'), right: false },
      { label: et('theory.guessSame'), right: false },
      { label: et('theory.guessMore'), right: true },
    ],
    point: WIRE,
    show: [7.2, 8.8],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
