/** Sheet 30's theory intro: the words, the symbols and where they hang (story and stage beside it). */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { ramp } from '../../../apparatus/film';
import { CAL } from '../../../apparatus/Calorimeter';
import { Sym } from '../../../ui/Sym';
import { LAYOUT } from '../scene/layout';
import {
  airTemp,
  BEATS,
  BOX,
  boxAt,
  DURATION,
  GUESS_AT,
  nearWall,
  P,
  RH,
  rig,
  shotAt,
  state,
} from './story';
import { Stage } from './Stage';
import { SOUNDS } from './sounds';

const up = (v: THREE.Vector3, y: number) => v.clone().add(new THREE.Vector3(0, y, 0));
const both = LAYOUT.calorimeter.clone().lerp(LAYOUT.reference, 0.4);
const wall = LAYOUT.calorimeter
  .clone()
  .add(new THREE.Vector3(0.012, 0.03, Math.sqrt((CAL.innerRadius + CAL.wall) ** 2 - 0.012 ** 2)));
const wallEdge = LAYOUT.calorimeter
  .clone()
  .add(new THREE.Vector3(CAL.innerRadius + CAL.wall, 0.03, 0));
const middle = boxAt(0).lerp(boxAt(1), 0.62);
const benchEdge = new THREE.Vector3(0.02, -0.1, 0.4);
/** landscape: the words' column beside the subject, m */
const COL = 0.13;

function labels(et: (key: string) => string): LabelSpec[] {
  const wallName = et('theory.wall');
  const [before, between, after] = et('theory.unknown').split(/\bT\b|R_H/);
  return [
    {
      id: 'vapour',
      from: 0.5,
      to: 2.75,
      cls: 'cap',
      words: et('theory.vapour'),
      at: () => up(both, 0.12),
      off: (_, l) => (l ? [0.2, -0.02] : [0, 0.055]),
    },
    {
      id: 'schematic',
      from: 0.55,
      to: 2.9,
      cls: 'note',
      node: et('theory.schematic'),
      at: () => up(both, -0.01),
      off: (_, l) => (l ? [0.2, 0.05] : [0, -0.05]),
    },
    {
      id: 'cool',
      from: 2.9,
      to: GUESS_AT - 0.05,
      cls: 'cap',
      words: et('theory.cool'),
      at: () => up(both.clone().lerp(LAYOUT.calorimeter, 0.5), 0.12),
      off: (_, l) => (l ? [0.15, -0.02] : [0, 0.04]),
    },
    {
      id: 'wall',
      from: 3,
      to: 8,
      cls: 'tag cold',
      leader: true,
      text: (t) => `${wallName}\n${Math.round(state(t).wall)} °C`,
      at: (t) => wall.clone().lerp(wallEdge, rig(t).cut),
      off: (t, l) => (l ? [0.12, -0.03] : [-0.01 - 0.02 * rig(t).cut, -0.062]),
    },
    // the answer to the guess
    {
      id: 'from',
      from: 5.75,
      to: 8.1,
      cls: 'cap',
      words: et('theory.from'),
      at: () => up(wallEdge, 0.05),
      off: (_, l) => (l ? [COL, 0.01] : [0.01, 0.045]),
    },
    // a sample of that air: how much vapour it has, and how much more it could have
    {
      id: 'room',
      from: 8.2,
      to: 10.5,
      cls: 'cap',
      words: et('theory.room'),
      at: () => up(middle, 0.06),
      off: (_, l) => (l ? [COL, 0.01] : [0, 0.055]),
    },
    {
      id: 'theta',
      from: 8.8,
      to: 17.6,
      cls: 'tag hot',
      node: (
        <>
          <small>{et('theory.roomAir')}</small>
          <br />
          <Sym s="θ" /> = {P.theta} °C
        </>
      ),
      at: () => up(boxAt(0), BOX.h / 2),
      off: () => [0.002, 0.012],
    },
    {
      id: 'cooling',
      from: 10.75,
      to: 12.95,
      cls: 'tag cold',
      text: (t) => `${Math.round(airTemp(t))} °C`,
      at: (t) => up(boxAt(nearWall(t)), -BOX.h / 2),
      off: () => [0, -0.01],
    },
    {
      id: 'less',
      from: 10.6,
      to: 12.95,
      cls: 'cap',
      words: et('theory.less'),
      at: () => up(middle, 0.06),
      off: (_, l) => (l ? [COL, 0.01] : [0, 0.055]),
    },
    {
      id: 'full',
      from: 13,
      to: 14.95,
      cls: 'cap',
      words: et('theory.full'),
      at: () => up(middle, 0.06),
      off: (_, l) => (l ? [COL, 0.01] : [0, 0.055]),
    },
    {
      id: 'dew',
      from: 13,
      to: 17.6,
      cls: 'tag cold',
      focus: 15.7,
      node: (
        <>
          <small>{et('theory.atWall')}</small>
          <br />
          <span className="c">
            <Sym s="T" />
          </span>{' '}
          = {P.T} °C
        </>
      ),
      at: () => up(boxAt(1), BOX.h / 2),
      off: () => [-0.002, 0.012],
    },
    // the vapour there is, over the vapour that would saturate the room's air
    {
      id: 'pd',
      from: 14.2,
      to: 17.6,
      cls: 'tag cold',
      node: (
        <>
          <Sym s="P" i="d" />
          <br />
          <small>{et('theory.has')}</small>
        </>
      ),
      at: () => up(boxAt(1), -BOX.h / 2),
      off: () => [-0.004, -0.016],
    },
    {
      id: 'ps',
      from: 14.45,
      to: 17.6,
      cls: 'tag hot',
      node: (
        <>
          <Sym s="P" i="s" />
          <br />
          <small>{et('theory.could')}</small>
        </>
      ),
      at: () => up(boxAt(0), -BOX.h / 2),
      off: () => [0.004, -0.016],
    },
    {
      id: 'formula',
      from: 15,
      to: 17.7,
      cls: 'term same',
      node: (
        <b>
          <Sym s="R" i="H" /> ={' '}
          <span className="over">
            <span style={{ color: '#a6e3ff' }}>
              <Sym s="P" i="d" />
            </span>
            <span style={{ color: '#ffcf7a' }}>
              <Sym s="P" i="s" />
            </span>
          </span>{' '}
          × 100 % = {Math.round(RH)} %
        </b>
      ),
      at: () => up(middle, 0.05),
      grow: (t) => 0.5 + 0.5 * ramp(t, 15, 15.5),
      off: (t, l) => (l ? [COL, 0.02] : [0, 0.065 * ramp(t, 15, 15.5)]),
    },
    {
      id: 'unknown',
      from: 15.6,
      to: 18.3,
      cls: 'cap',
      node: (
        <>
          {before}
          <Sym s="T" />
          {between}
          <Sym s="R" i="H" />
          {after}
        </>
      ),
      at: () => up(middle, -BOX.h / 2),
      off: (_, l) => (l ? [COL + 0.008, 0.012] : [0, -0.055]),
    },
    {
      id: 'turn',
      from: 18.4,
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
  warmUp: [2, 4.6, 7, 12, 15, DURATION, 0],
  Stage,
  sounds: SOUNDS,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    // the tempting wrong one: the water came through the wall
    choices: [
      { label: et('theory.inside'), right: false },
      { label: et('theory.outside'), right: true },
    ],
    point: wall,
    show: [6.2, 8.1],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
