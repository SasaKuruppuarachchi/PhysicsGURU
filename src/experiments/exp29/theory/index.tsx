/** Sheet 29's theory intro: the words, the symbols and where they hang (story and stage beside it). */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { ramp } from '../../../apparatus/film';
import { Sym } from '../../../ui/Sym';
import { JET_XZ } from '../scene/layout';
import {
  BEATS,
  DURATION,
  dropAt,
  FLOOR,
  GUESS_AT,
  P,
  rig,
  shotAt,
  T_END,
  T_MID,
  temps,
  tipY,
  TOP,
} from './story';
import { Stage } from './Stage';
import { SOUNDS } from './sounds';

const tip = (t: number) => new THREE.Vector3(JET_XZ.x, tipY(t), JET_XZ.y);
const drops = (t: number) => dropAt(3, t, new THREE.Vector3());
const water = new THREE.Vector3(0.018, FLOOR + 0.012, 0);
const mouth = new THREE.Vector3(0, TOP, 0);
const tubeEnd = new THREE.Vector3(-0.22, 0.352, -0.12);
const benchEdge = new THREE.Vector3(-0.1, -0.1, 0.4);
const deg = (x: number) => `${Math.round(x)} °C`;
const rise = (x: number) => `+${Math.round(x)} °C`;
const mix = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];
/** (m₃ − m₂), the mass of the steam as the notebook writes it */
const Steam = () => (
  <>
    (<Sym s="m" i="3" /> − <Sym s="m" i="2" />)
  </>
);

function labels(et: (key: string) => string): LabelSpec[] {
  const names = {
    water: et('theory.water'),
    drops: et('theory.drops'),
    steam: et('theory.steamIs'),
  };
  return [
    {
      id: 'steam',
      from: 0.3,
      to: 2.35,
      cls: 'cap',
      words: et('theory.steam'),
      at: () => tubeEnd,
      off: (_, l) => (l ? [0.16, 0.02] : [0, 0.06]),
    },
    {
      id: 'jet',
      from: 2.5,
      to: GUESS_AT - 0.05,
      cls: 'cap',
      words: et('theory.jet'),
      at: tip,
      off: (t, l) => (l ? [0.078, 0.03] : [0, 0.075 - 0.032 * ramp(t, 2.8, 4.2)]),
    },
    {
      id: 'ts',
      from: 2.6,
      // gone when the choices stand in its place
      to: GUESS_AT - 0.05,
      cls: 'tag hot',
      leader: true,
      node: (
        <>
          {names.steam}
          <br />
          {P.ts} °C
        </>
      ),
      at: (t) => tip(t).add(new THREE.Vector3(0, 0.002, 0)),
      off: (_, l) => (l ? [-0.035, 0.004] : [-0.018, 0.012]),
    },
    {
      id: 't1',
      from: 3.2,
      to: GUESS_AT + 0.3,
      cls: 'tag cold',
      leader: true,
      node: (
        <>
          <Sym s="θ" i="1" /> = {P.t1} °C
        </>
      ),
      at: () => water,
      off: (_, l) => (l ? [0.045, -0.004] : [-0.002, -0.04]),
    },
    // the steam turns into water at the same 100 °C, and gives out much heat
    {
      id: 'condense',
      from: 4.65,
      to: 7.05,
      cls: 'cap',
      words: et('theory.condense'),
      at: () => mouth,
      off: (_, l) => (l ? [0.07, 0.02] : [0, 0.045]),
    },
    {
      id: 'drops',
      from: 5,
      to: 9.3,
      cls: 'tag hot',
      leader: true,
      text: (t) => {
        const T = temps(t).drops;
        return `${names.drops.replace(' ', '\n')}\n${T > 99.5 ? '100 °C' : `100 → ${deg(T)}`}`;
      },
      at: drops,
      off: (_, l) => (l ? [0.075, -0.004] : [-0.006, -0.057]),
    },
    {
      id: 'water',
      from: 4.85,
      to: 11.05,
      cls: 'tag cold',
      leader: true,
      text: (t) => `${names.water}\n${P.t1} → ${deg(temps(t).water)}`,
      at: () => water,
      off: (_, l) => (l ? [0.05, -0.012] : [-0.002, -0.036]),
    },
    // then that water cools, and gives out only a little
    {
      id: 'cool',
      from: 7.1,
      to: 9.45,
      cls: 'cap',
      words: et('theory.cool'),
      at: () => mouth,
      off: (_, l) => (l ? [0.07, 0.02] : [0, 0.045]),
    },
    {
      id: 'why',
      from: 9.5,
      to: 11.05,
      cls: 'cap',
      words: et('theory.why'),
      at: () => mouth,
      off: (_, l) => (l ? [0.07, 0.02] : [0, 0.045]),
    },
    {
      id: 'by1',
      from: 9.5,
      to: 11.05,
      cls: 'tag hot',
      text: () => `${et('theory.byCondense')}\n${rise(T_MID - P.t1)}`,
      at: () => mouth,
      off: (_, l) => (l ? [0.042, -0.018] : [-0.014, -0.02]),
    },
    {
      id: 'by2',
      from: 9.7,
      to: 11.05,
      cls: 'tag same',
      text: () => `${et('theory.byCool')}\n${rise(T_END - T_MID)}`,
      at: () => mouth,
      off: (_, l) => (l ? [0.118, -0.018] : [0.014, -0.035]),
    },
    // the balance of heat
    {
      id: 't2',
      from: 11.15,
      to: 12.7,
      cls: 'tag same',
      leader: true,
      node: (
        <>
          <Sym s="θ" i="2" /> = {Math.round(T_END)} °C
        </>
      ),
      at: () => water,
      off: (_, l) => (l ? [0.055, -0.02] : [-0.02, -0.05]),
    },
    {
      id: 'condensing',
      from: 11.1,
      to: 17.05,
      cls: 'term hot',
      focus: 15.1,
      node: (
        <>
          <small className="dim" style={{ display: 'inline' }}>
            {et('theory.byCondense')}{' '}
          </small>
          <b style={{ display: 'inline-block' }}>
            <span className="dim">
              <Steam />{' '}
            </span>
            <i className="c">L</i>
          </b>
        </>
      ),
      at: () => mouth,
      grow: (t) => 0.5 + 0.5 * ramp(t, 11.1, 11.7),
      off: (t, l) => mix([0, 0], l ? [0.13, 0.0676] : [0, 0.098], ramp(t, 11.1, 11.8)),
    },
    {
      id: 'cooling',
      from: 11.8,
      to: 17.05,
      cls: 'term hot',
      focus: 15.1,
      node: (
        <>
          <small className="dim">+ {et('theory.byCool')}</small>
          <b className="dim">
            <Steam /> <Sym s="S" i="w" /> (100 − <Sym s="θ" i="2" />)
          </b>
        </>
      ),
      at: () => mouth,
      grow: (t) => 0.5 + 0.5 * ramp(t, 11.8, 12.4),
      off: (t, l) => mix([0, 0], l ? [0.13, 0.046] : [0, 0.0825], ramp(t, 11.8, 12.5)),
    },
    {
      id: 'gained',
      from: 12.5,
      to: 17.05,
      cls: 'term cold',
      focus: 15.1,
      node: (
        <>
          <span style={{ fontSize: 26, fontWeight: 700, color: '#fff' }}>= </span>
          <small style={{ display: 'inline' }}>{et('theory.gained')}</small>
          <b>
            [<Sym s="m" i="1" /> <Sym s="S" i="c" /> + (<Sym s="m" i="2" /> − <Sym s="m" i="1" />){' '}
            <Sym s="S" i="w" />]
            <br />
            (<Sym s="θ" i="2" /> − <Sym s="θ" i="1" />)
          </b>
        </>
      ),
      at: () => water,
      grow: (t) => 0.5 + 0.5 * ramp(t, 12.5, 13.1),
      off: (t, l) => mix([0, 0], l ? [0.112, 0.046] : [-0.018, 0.0905], ramp(t, 12.5, 13.2)),
    },
    {
      id: 'assume',
      from: 12.7,
      to: 15.05,
      cls: 'note',
      node: et('theory.assume'),
      at: () => water,
      off: (_, l) => (l ? [0.112, 0.002] : [-0.018, -0.055]),
    },
    // the unknown
    {
      id: 'unknown',
      from: 15.15,
      to: 17.9,
      cls: 'cap',
      node: et('theory.unknown'),
      at: () => water,
      off: (_, l) => (l ? [0.112, 0.004] : [-0.018, -0.06]),
    },
    {
      id: 'turn',
      from: 18.05,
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
  warmUp: [0.8, 3.6, 6, 8, DURATION, 0],
  Stage,
  sounds: SOUNDS,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    // the tempting wrong one: both are at 100 °C
    choices: [
      { label: et('theory.gSame'), right: false },
      { label: et('theory.gSteam'), right: true },
      { label: et('theory.gWater'), right: false },
    ],
    point: mouth,
    show: [9.5, 11.05],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
