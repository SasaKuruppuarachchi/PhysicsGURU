/** Sheet 26's theory intro: the words, the symbols and where they hang (story and stage beside it). */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { HEATER } from '../../../apparatus/Heater';
import { CAL } from '../../../apparatus/Calorimeter';
import { CHUTE_OUTLET_WORLD, LAYOUT, STEAM_THERMO_POS } from '../scene/layout';
import { BEATS, DURATION, GUESS_AT, P, ramp, rig, shotAt, T_END, temps, WATER_TOP } from './story';
import { Stage } from './Stage';

/** A symbol with its subscript, as the notebook writes it. */
const V = ({ s, i }: { s: string; i?: string }) => (
  <>
    <i>{s}</i>
    {i && <sub>{i}</sub>}
  </>
);
const pieces = STEAM_THERMO_POS.clone().add(new THREE.Vector3(0.012, -0.002, 0));
const chuteMid = LAYOUT.heater.clone().add(HEATER.chuteStart).lerp(CHUTE_OUTLET_WORLD, 0.5);
const pile = LAYOUT.calorimeterStand.clone().add(new THREE.Vector3(0, CAL.bottom + 0.008, 0));
const water = new THREE.Vector3(0.02, WATER_TOP - 0.018, 0);
const mouth = new THREE.Vector3(0, WATER_TOP, 0);
const benchEdge = new THREE.Vector3(-0.03, -0.1, 0.4);
const mix = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];
const deg = (x: number) => `${Math.round(x)} °C`;
const END = Math.round(T_END);

function labels(et: (key: string) => string): LabelSpec[] {
  const sample = et('theory.sample');
  const waterName = et('theory.water');
  return [
    // the hot sample
    {
      id: 'heat',
      from: 0.6,
      to: 2.6,
      cls: 'cap',
      words: et('theory.heat'),
      at: () => pieces,
      off: (_, l) => (l ? [0.17, 0.05] : [0, -0.13]),
    },
    {
      id: 'ts',
      from: 0.9,
      to: 2.6,
      cls: 'tag hot',
      leader: true,
      node: (
        <>
          <V s="θ" i="s" /> = {P.Ts} °C
        </>
      ),
      at: () => pieces,
      off: (_, l) => (l ? [0.17, 0] : [0.045, 0.05]),
    },
    // into the cool water
    {
      id: 'drop',
      from: 2.7,
      to: GUESS_AT - 0.05,
      cls: 'cap',
      words: et('theory.drop'),
      at: (t) => chuteMid.clone().lerp(mouth, ramp(t, 3, 4.3)),
      off: (_, l) => (l ? [0.13, 0.05] : [0, 0.085]),
    },
    {
      id: 'tr',
      from: 2.9,
      // still there while the student guesses
      to: GUESS_AT + 0.3,
      cls: 'tag cold',
      leader: true,
      node: (
        <>
          <V s="θ" i="R" /> = {P.Tr} °C
        </>
      ),
      at: () => water,
      off: (_, l) => (l ? [0.11, -0.01] : [0, -0.075]),
    },
    // heat flows until the temperatures are equal: each reading has its name and its start value
    {
      id: 'flow',
      from: 4.65,
      to: 7.3,
      cls: 'cap',
      words: et('theory.flow'),
      at: () => mouth,
      off: (_, l) => (l ? [0.115, 0.03] : [0, 0.07]),
    },
    {
      id: 'sample',
      from: 4.85,
      to: 9.1,
      cls: 'tag hot',
      leader: true,
      text: (t) => `${sample}\n${P.Ts} → ${deg(temps(t).sample)}`,
      at: () => pile,
      off: (_, l) => (l ? [0.09, -0.02] : [-0.033, -0.06]),
    },
    {
      id: 'water',
      from: 4.85,
      to: 9.1,
      cls: 'tag cold',
      leader: true,
      text: (t) => `${waterName}\n${P.Tr} → ${deg(temps(t).water)}`,
      at: () => water,
      off: (_, l) => (l ? [0.1, -0.012] : [0.03, -0.09]),
    },
    // why so near the water's own temperature
    {
      id: 'why',
      from: 7.45,
      to: 9.1,
      cls: 'cap',
      node: et('theory.why'),
      at: () => mouth,
      off: (_, l) => (l ? [0.115, 0.03] : [0, 0.07]),
    },
    // the balance of heat
    {
      id: 'tm',
      from: 9.3,
      to: 10.75,
      cls: 'tag same',
      leader: true,
      node: (
        <>
          <V s="θ" i="m" /> = {END} °C
        </>
      ),
      at: () => pile.clone().lerp(water, 0.5),
      off: (_, l) => (l ? [0.1, -0.05] : [0, -0.062]),
    },
    {
      id: 'lost',
      from: 9.25,
      to: 15.8,
      cls: 'term hot',
      focus: 13.2,
      node: (
        <>
          <small>{et('theory.lost')}</small>
          <b>
            <span className="dim">
              <i>m</i>{' '}
            </span>
            <i className="c">S</i>
            <span className="dim">
              {' '}
              (<V s="θ" i="s" /> − <V s="θ" i="m" />)
            </span>
          </b>
        </>
      ),
      at: () => pile,
      grow: (t) => 0.5 + 0.5 * ramp(t, 9.25, 9.85),
      off: (t, l) => mix([0, 0.01], l ? [0.115, 0.1] : [0, 0.16], ramp(t, 9.25, 9.95)),
    },
    {
      id: 'gained',
      from: 9.8,
      to: 15.8,
      cls: 'term cold',
      focus: 13.2,
      node: (
        <>
          <b>
            (<V s="m" i="w" /> <V s="S" i="w" /> + <V s="m" i="c" /> <V s="S" i="c" />
            )(
            <V s="θ" i="m" /> − <V s="θ" i="R" />)
          </b>
          <small>{et('theory.gained')}</small>
        </>
      ),
      at: () => water,
      grow: (t) => 0.5 + 0.5 * ramp(t, 9.8, 10.4),
      off: (t, l) => mix([0, 0], l ? [0.095, 0] : [-0.02, 0.05], ramp(t, 9.8, 10.5)),
    },
    {
      id: 'eq',
      from: 10.4,
      to: 15.8,
      cls: 'eq',
      focus: 13.2,
      node: '=',
      at: () => pile,
      off: (_, l) => (l ? [0.115, 0.07] : [0, 0.115]),
    },
    {
      id: 'assume',
      from: 10.8,
      to: 13.1,
      cls: 'note',
      node: et('theory.assume'),
      at: () => pile,
      off: (_, l) => (l ? [0.115, -0.085] : [0, -0.1]),
    },
    // the unknown
    {
      id: 'unknown',
      from: 13.25,
      to: 15.95,
      cls: 'cap',
      node: et('theory.unknown'),
      at: () => pile,
      off: (_, l) => (l ? [0.115, -0.095] : [0, -0.075]),
    },
    {
      id: 'turn',
      from: 16.1,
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
  warmUp: [2, 4.1, 5.8, 11, 17.3, 0],
  Stage,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    // the tempting wrong one is the plain average of 100 and 28
    choices: [
      { label: '90 °C', right: false },
      { label: '64 °C', right: false },
      { label: `${END} °C`, right: true },
    ],
    point: mouth,
    show: [7.45, 9.1],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
