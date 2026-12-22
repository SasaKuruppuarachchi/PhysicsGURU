/** Sheet 27's theory intro: the words, the symbols and where they hang (story and stage beside it). */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { ramp } from '../../../apparatus/film';
import { CAL } from '../../../apparatus/Calorimeter';
import { Sym } from '../../../ui/Sym';
import {
  BEATS,
  calAt,
  DEPTH,
  DURATION,
  GUESS_AT,
  HALF,
  LIQUID_THERE,
  rig,
  shotAt,
  state,
  threadY,
  TO,
  type Kind,
} from './story';
import { Stage } from './Stage';
import { SOUNDS } from './sounds';

/** a point in the contents, `y` above the outside bottom */
const inside = (kind: Kind, t: number, y = 0.02) => calAt(kind, t).add(new THREE.Vector3(0, y, 0));
const top = calAt('water', 0).add(new THREE.Vector3(0, 0.085, 0));
const low = calAt('water', 0);
const benchEdge = new THREE.Vector3(-0.05, -0.1, 0.4);
/** landscape: the words' column beside the subject, m */
const COL = 0.225;

const mix = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];

/** The heat capacity in brackets times the rate at which the temperature falls. */
function Side({ mass, run, pick }: { mass: string; run: string; pick: boolean }) {
  return (
    <b style={{ fontSize: 22 }}>
      <span className="dim">
        [<i>m</i> <Sym s="s" i="c" /> + (<Sym s="m" i={mass} /> − <i>m</i>){' '}
      </span>
      <span className={pick ? 'c' : 'dim'} style={pick ? { margin: '0 0.35em' } : undefined}>
        <Sym s="s" i={run} />
      </span>
      <span className="dim">
        ] (d<i>θ</i>/d<i>t</i>)<sub>{run}</sub>
      </span>
    </b>
  );
}

function labels(et: (key: string) => string): LabelSpec[] {
  const clock = (kind: Kind, name: string) => (t: number) => {
    const s = state(kind, t);
    const temp = `${name}\n${Math.round(s.temp)} °C`;
    return t < GUESS_AT + 0.1 ? temp : `${temp}\n${(s.s / 60).toFixed(1)} min`;
  };
  const [before, after] = et('theory.unknown').split('s_l');
  return [
    {
      id: 'heat',
      from: 0.5,
      to: 2.5,
      cls: 'cap',
      words: et('theory.heat'),
      at: () => top,
      off: (_, l) => (l ? [0.19, 0] : [0, 0.055]),
    },
    {
      id: 'twin',
      from: 2.65,
      to: GUESS_AT - 0.05,
      cls: 'cap',
      words: et('theory.twin'),
      at: () => top,
      off: (_, l) => (l ? [COL, 0.06] : [0, 0.165]),
    },
    {
      id: 'level',
      from: 3.4,
      to: GUESS_AT - 0.02,
      cls: 'tag same',
      leader: true,
      node: et('theory.volume'),
      at: () => low.clone().add(new THREE.Vector3(0, CAL.bottom + DEPTH, 0.006)),
      off: (_, l) => (l ? [COL, -0.06] : [0, 0.05]),
    },
    ...(['water', 'liquid'] as const).map((kind): LabelSpec => ({
      id: kind,
      from: kind === 'water' ? 0.9 : 3.2,
      to: 11.9,
      cls: kind === 'water' ? 'tag cold' : 'tag hot',
      leader: true,
      text: clock(kind, et(`theory.${kind}`)),
      at: (t) => inside(kind, t),
      off: (t, l) => [0, (l ? -0.066 : -0.062) - 0.012 * ramp(t, GUESS_AT, GUESS_AT + 0.4)],
    })),
    {
      id: 'line',
      from: GUESS_AT + 0.05,
      to: 11.6,
      cls: 'tag same',
      node: `${TO} °C`,
      at: () => new THREE.Vector3(HALF + 0.036, threadY(TO), 0.006),
      off: () => [0, 0.013],
    },
    // the answer to the guess
    {
      id: 'first',
      from: LIQUID_THERE + 0.05,
      to: 9.2,
      cls: 'cap',
      words: et('theory.first'),
      at: () => top,
      off: (_, l) => (l ? [COL, 0.06] : [0, 0.17]),
    },
    {
      id: 'same',
      from: 9.35,
      to: 12,
      cls: 'cap',
      words: et('theory.same'),
      at: () => top,
      off: (_, l) => (l ? [COL, 0.06] : [0, 0.165]),
    },
    // the relation: heat capacity times rate of fall, once from each
    {
      id: 'termW',
      from: 12.2,
      to: 17.5,
      cls: 'term same',
      focus: 15.2,
      node: (
        <span style={{ color: '#a6e3ff' }}>
          <Side mass="1" run="w" pick={false} />
          <small>{et('theory.slow')}</small>
        </span>
      ),
      at: (t) => inside('water', t, 0.03),
      grow: (t) => 0.5 + 0.5 * ramp(t, 12.2, 12.9),
      off: (t, l) => mix([0, 0], l ? [COL + HALF, 0.1] : [HALF, 0.25], ramp(t, 12.2, 13)),
    },
    {
      id: 'eq',
      from: 13,
      to: 17.5,
      cls: 'eq',
      focus: 15.2,
      node: '=',
      at: () => top,
      off: (_, l) => (l ? [COL, 0.012] : [0, 0.155]),
    },
    {
      id: 'termL',
      from: 12.8,
      to: 17.5,
      cls: 'term same',
      focus: 15.2,
      node: (
        <span style={{ color: '#ffcf7a' }}>
          <Side mass="2" run="l" pick />
          <small>{et('theory.fast')}</small>
        </span>
      ),
      at: (t) => inside('liquid', t, 0.03),
      grow: (t) => 0.5 + 0.5 * ramp(t, 12.8, 13.5),
      off: (t, l) => mix([0, 0], l ? [COL - HALF, 0.035] : [-HALF, 0.164], ramp(t, 12.8, 13.6)),
    },
    {
      id: 'assume',
      from: 13.05,
      to: 15,
      cls: 'note',
      node: et('theory.assume'),
      at: () => low,
      off: (_, l) => (l ? [COL, 0.01] : [0, -0.03]),
    },
    {
      id: 'unknown',
      from: 15.1,
      to: 17.85,
      cls: 'cap',
      node: (
        <>
          {before}
          <Sym s="s" i="l" />
          {after}
        </>
      ),
      at: () => low,
      off: (_, l) => (l ? [COL, 0.005] : [0, -0.035]),
    },
    {
      id: 'turn',
      from: 18,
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
  warmUp: [1.5, 4.5, 7, 14, DURATION, 0],
  Stage,
  sounds: SOUNDS,
  labels,
  guess: (et) => ({
    at: GUESS_AT,
    wait: 4,
    question: et('theory.guess'),
    // the tempting wrong ones: "it is only water", and "the same wind cools both alike"
    choices: [
      { label: et('theory.water'), right: false },
      { label: et('theory.liquid'), right: true },
      { label: et('theory.both'), right: false },
    ],
    point: top,
    show: [LIQUID_THERE + 0.1, 9.2],
    yours: (g) => et('theory.yours', { g }),
  }),
};
export default theory;
