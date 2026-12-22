/** Sheet 31's theory intro: the words, the symbols and where they hang. */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { SEARLE } from '../../../apparatus/Searle';
import { threadTopY } from '../../../apparatus/Thermometer';
import { ramp } from '../../../apparatus/film';
import { STEAM_THERMOMETER } from '../../../sim/instruments';
import { Sym } from '../../../ui/Sym';
import { LAYOUT, thermoAt } from '../scene/layout';
import { BEATS, dark, DURATION, GUESS_AT, outletT, P, POWER, rodT, shotAt } from './story';
import { AXIS, SECTIONS, Stage } from './Stage';
import { SOUNDS } from './sounds';

const on = (x: number, y = AXIS.y, z = AXIS.z) => new THREE.Vector3(LAYOUT.searle.x + x, y, z);
const S = SEARLE;
const hot = on(S.chamber.x0 + 0.03);
const middle = on(SECTIONS[1]!);
const coil = on(0.045);
const inlet = on(S.t4x, S.teeTop);
const outlet = on(S.t3x, S.teeTop);
const beaker = LAYOUT.beaker.clone().add(new THREE.Vector3(0.042, -0.05, 0));
const bulb = { t1: thermoAt('t1', P.d), t2: thermoAt('t2', P.d) };
/** on the thermometer's thread, a little under its top */
const thread = (id: 't1' | 't2', T: number) =>
  bulb[id].clone().add(new THREE.Vector3(0, threadTopY(STEAM_THERMOMETER, T) - 0.004, 0));
const deg = (x: number) => `${Math.round(x)} °C`;
const watts = `${Math.round(POWER)} W`;
const mix = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];

type Place = { p: [number, number]; l: [number, number] };
/** where the two sides of the relation stand, from the rod's middle: portrait, landscape */
const ROD: Place = { p: [0, 0.175], l: [0.4, 0.05] };
const WATER: Place = { p: [0, 0.062], l: [0.4, -0.056] };
const under = on(SECTIONS[1]!, AXIS.y - 0.02);
const holes = on(SECTIONS[1]!, AXIS.y + 0.03);

function labels(et: (key: string) => string): LabelSpec[] {
  /**
   * A symbol at its place, that rises to its own spot in the relation (dx, dy: from the middle of
   * its term) and gives way to it there.
   */
  const part = (
    id: string,
    node: LabelSpec['node'],
    at: THREE.Vector3,
    off: [number, number],
    cls: LabelSpec['cls'],
    [from, leave, arrive]: [number, number, number],
    term: Place,
    [dx, dy]: [number, number],
  ): LabelSpec => ({
    id,
    from,
    to: arrive,
    cls,
    node,
    at: (t) => at.clone().lerp(middle, ramp(t, leave, arrive)),
    off: (t, l) => {
      const [x, y] = l ? term.l : term.p;
      const u = ramp(t, leave, arrive);
      const [ox, oy] = mix(off, [x + dx, y + dy], u);
      // landscape: under the first term, not through it
      return [ox, l && term === WATER ? oy - 0.05 * Math.sin(Math.PI * u) : oy];
    },
  });
  return [
    {
      id: 'heat',
      from: 0.5,
      to: 2.75,
      cls: 'cap',
      words: et('theory.heat'),
      at: () => hot,
      off: (_, l) => (l ? [0.3, 0.05] : [0.03, 0.13]),
    },
    {
      id: 'along',
      from: 2.85,
      to: 4.8,
      cls: 'cap',
      words: et('theory.along'),
      at: () => middle,
      off: (_, l) => (l ? [0.42, 0.06] : [0, -0.075]),
    },
    {
      id: 't1',
      from: 2.7,
      to: 6.9,
      cls: 'tag hot',
      leader: true,
      text: (t) => `θ₁ = ${deg(rodT(S.t1x, t))}`,
      at: (t) => thread('t1', rodT(S.t1x, t)),
      off: (_, l) => (l ? [-0.085, -0.005] : [-0.02, 0.045]),
    },
    {
      id: 't2',
      from: 2.7,
      to: 6.9,
      cls: 'tag hot',
      leader: true,
      text: (t) => `θ₂ = ${deg(rodT(S.t1x + P.d, t))}`,
      at: (t) => thread('t2', rodT(S.t1x + P.d, t)),
      off: (_, l) => (l ? [0.074, -0.012] : [0.02, 0.045]),
    },
    {
      id: 'steady',
      from: 4.85,
      to: GUESS_AT + 0.3,
      cls: 'cap',
      words: et('theory.steady'),
      at: () => middle,
      off: (_, l) => (l ? [0.42, -0.01] : [0, -0.075]),
    },
    // the answer: it flows, the same through every section
    {
      id: 'same',
      from: 7,
      to: 9.4,
      cls: 'cap',
      words: et('theory.same'),
      at: () => middle,
      off: (_, l) => (l ? [0.215, 0.05] : [0, 0.16]),
    },
    ...SECTIONS.map((x, i): LabelSpec => ({
      id: `w${i}`,
      from: 7.3 + i * 0.12,
      to: 9.2,
      cls: 'tag hot',
      node: watts,
      at: () => on(x),
      off: () => [0, -0.034],
    })),
    {
      id: 'assume',
      from: 7.2,
      to: 9.3,
      cls: 'note',
      node: et('theory.assume'),
      at: () => middle,
      off: (_, l) => (l ? [0.215, -0.066] : [0, -0.085]),
    },
    // the water takes it away
    {
      id: 'carry',
      from: 9.6,
      to: 12,
      cls: 'cap',
      words: et('theory.carry'),
      at: () => coil,
      off: (_, l) => (l ? [0.195, 0.03] : [0, -0.095]),
    },
    {
      id: 't3',
      from: 10,
      to: 11.9,
      cls: 'tag hot',
      leader: true,
      node: (
        <>
          <Sym s="θ" i="3" /> = {deg(outletT(10))}
        </>
      ),
      at: () => outlet,
      off: (_, l) => (l ? [-0.04, 0.03] : [-0.035, 0.045]),
    },
    {
      id: 't4',
      from: 9.8,
      to: 11.9,
      cls: 'tag cold',
      leader: true,
      node: (
        <>
          <Sym s="θ" i="4" /> = {deg(P.theta4)}
        </>
      ),
      at: () => inlet,
      off: (_, l) => (l ? [0.04, 0.045] : [0.03, 0.065]),
    },
    {
      id: 'w3',
      from: 10.5,
      to: 11.9,
      cls: 'tag hot',
      node: watts,
      at: () => coil,
      off: (_, l) => (l ? [0.01, -0.045] : [0, -0.048]),
    },
    // each symbol at its place, then up into the relation
    part('pd', <i>d</i>, holes, [0, 0.014], 'tag hot', [12.4, 12.95, 13.6], ROD, [0.018, -0.012]),
    part(
      'p1',
      <Sym s="θ" i="1" />,
      bulb.t1,
      [-0.024, 0.035],
      'tag hot',
      [12.2, 12.95, 13.6],
      ROD,
      [-0.004, 0.006],
    ),
    part(
      'p2',
      <Sym s="θ" i="2" />,
      bulb.t2,
      [-0.018, 0.035],
      'tag hot',
      [12.2, 12.95, 13.6],
      ROD,
      [0.04, 0.006],
    ),
    part('pA', <i>A</i>, under, [0, -0.02], 'tag hot', [12.3, 13.15, 13.75], ROD, [-0.024, 0]),
    part(
      'p3',
      <Sym s="θ" i="3" />,
      outlet,
      [-0.014, 0.05],
      'tag cold',
      [12.5, 13.95, 14.6],
      WATER,
      [0.004, 0],
    ),
    part(
      'p4',
      <Sym s="θ" i="4" />,
      inlet,
      [0.022, 0.03],
      'tag cold',
      [12.5, 13.95, 14.6],
      WATER,
      [0.046, 0],
    ),
    part(
      'pm',
      <>
        <i>m</i>, <i>t</i>
      </>,
      beaker,
      [0.055, 0],
      'tag cold',
      [12.7, 14.1, 14.75],
      WATER,
      [-0.04, 0],
    ),
    {
      id: 'rod',
      from: 13.65,
      to: 17.5,
      cls: 'term hot',
      focus: 15.45,
      node: (
        <>
          <small>{et('theory.rodHeat')}</small>
          <b>
            <i className="c">k</i>{' '}
            <span className="dim">
              <i>A</i>{' '}
              <span className="over">
                <span>
                  <Sym s="θ" i="1" /> − <Sym s="θ" i="2" />
                </span>
                <span>
                  <i>d</i>
                </span>
              </span>
            </span>
          </b>
        </>
      ),
      at: () => middle,
      grow: (t) => 0.6 + 0.4 * ramp(t, 13.65, 14.1),
      off: (_, l) => (l ? ROD.l : ROD.p),
    },
    {
      id: 'eq',
      from: 14.1,
      to: 17.5,
      cls: 'eq',
      focus: 15.45,
      node: '=',
      at: () => middle,
      off: (_, l) => (l ? [0.4, -0.002] : [0, 0.117]),
    },
    {
      id: 'waterHeat',
      from: 14.65,
      to: 17.5,
      cls: 'term cold',
      focus: 15.45,
      node: (
        <>
          <b>
            <span className="over">
              <span>
                <i>m</i>
              </span>
              <span>
                <i>t</i>
              </span>
            </span>
            <Sym s="S" i="w" /> (<Sym s="θ" i="3" /> − <Sym s="θ" i="4" />)
          </b>
          <small>{et('theory.waterHeat')}</small>
        </>
      ),
      at: () => middle,
      grow: (t) => 0.6 + 0.4 * ramp(t, 14.65, 15.1),
      off: (_, l) => (l ? WATER.l : WATER.p),
    },
    {
      id: 'unknown',
      from: 15.45,
      to: 17.8,
      cls: 'cap',
      node: et('theory.unknown'),
      at: () => middle,
      off: (_, l) => (l ? [0.4, -0.132] : [0, -0.2]),
    },
    {
      id: 'turn',
      from: 18,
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
  warmUp: [1.5, 4, 8.5, 11, 15, DURATION, 0],
  Stage,
  sounds: SOUNDS,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    choices: [
      { label: et('theory.guessNo'), right: false },
      { label: et('theory.guessYes'), right: true },
    ],
    point: middle,
    show: [7, 9.2],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
