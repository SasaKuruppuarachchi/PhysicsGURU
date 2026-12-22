/** The words of the intros of sheets 22(i) and 22(ii). */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../../../engine/theory';
import { AXIS_H, RULE_TOP, benchX } from '../../../apparatus/OpticalBench';
import { ramp } from '../../../apparatus/film';
import { Sym } from '../../../ui/Sym';
import type { Variant } from '../content';
import { BEATS, dark, DURATION, GUESS_AT, imageOf, LENS_CM, OPTICS, pinAt, shotOf } from './story';
import { makeStage } from './Stage';
import { SOUNDS } from './sounds';

const on = (cm: number, y = AXIS_H) => new THREE.Vector3(benchX(cm), y, 0);

export function film(v: Variant): Theory {
  const { u } = OPTICS[v];
  const img = imageOf(v);
  const k = (s: string) => `theory.${v}.${s}`;
  const lens = on(LENS_CM);
  const object = on(LENS_CM + u);
  const imgAt = on(img.at);
  const mid = v === 'i' ? on((LENS_CM + u + img.at) / 2) : on(52);
  const labels = (et: (key: string) => string): LabelSpec[] => [
    {
      id: 'rays',
      from: 0.7,
      to: 3.3,
      cls: 'cap',
      words: et('theory.rays'),
      at: (t) => object.clone().lerp(lens, ramp(t, 1.2, 2.7)),
      off: (_, l) => (l ? [0.12, 0.05] : [0, 0.085]),
    },
    {
      id: 'object',
      from: 0.5,
      to: 2,
      cls: 'tag hot',
      leader: true,
      node: et('item.object'),
      at: () => object,
      off: (_, l) => (l ? [0.06, -0.035] : [0.01, -0.055]),
    },
    // the answer to the guess
    {
      id: 'meet',
      from: v === 'i' ? 4 : 4.7,
      to: 7,
      cls: 'cap',
      words: et(k('meet')),
      at: () => (v === 'i' ? imgAt : on(56)),
      off: (_, l) => (l ? [0.13, 0.05] : [0, 0.095]),
    },
    {
      id: 'image',
      from: v === 'i' ? 5.5 : 6.3,
      to: 7.9,
      cls: 'tag hot',
      leader: true,
      node: et(k('image')),
      at: () => imgAt,
      off: (_, l) => (l ? [0.12, -0.05] : [0, -0.085]),
    },
    // no parallax: the eye swings, the pin is moved, the eye swings again
    {
      id: 'apart',
      from: 7.9,
      to: 10.3,
      cls: 'cap',
      words: et('theory.apart'),
      at: () => (v === 'i' ? on(pinAt(8, v)) : imgAt),
      off: (_, l) => (l ? [0.11, 0.03] : [0, 0.055]),
    },
    {
      id: 'together',
      from: 10.5,
      to: 12.5,
      cls: 'cap',
      words: et('theory.together'),
      at: () => imgAt,
      off: (_, l) => (l ? [0.11, 0.03] : [0, 0.055]),
    },
    // the distances on the rule rise into the formula
    {
      id: 'u',
      from: 13.3,
      to: 17,
      cls: 'tag hot',
      node: <i>u</i>,
      at: () => on(LENS_CM + u / 2, RULE_TOP),
      off: () => [0, -0.03],
    },
    {
      id: 'v',
      from: 13.5,
      to: 17,
      cls: 'tag cold',
      node: <i>v</i>,
      at: () => on(LENS_CM + img.v / 2, RULE_TOP),
      off: () => [0, v === 'i' ? -0.03 : -0.06],
    },
    {
      id: 'formula',
      from: 13.7,
      to: 17,
      cls: 'term same',
      focus: 15.4,
      node: (
        <b className="frac">
          <Over d="v" /> <span className="dim">−</span> <Over d="u" />{' '}
          <span className="dim">=</span> <Over d="f" pick />
        </b>
      ),
      at: () => mid,
      grow: (t) => 0.5 + 0.5 * ramp(t, 13.7, 14.4),
      off: (t, l) => [l ? 0.42 : 0, (l ? 0.03 : 0.24) * ramp(t, 13.7, 14.5)],
    },
    {
      id: 'unknown',
      from: 15,
      to: 17.7,
      cls: 'cap',
      node: et(k('unknown')),
      at: () => mid,
      off: (_, l) => (l ? [0.42, -0.1] : [0, -0.27]),
    },
    {
      id: 'turn',
      from: 17.75,
      to: DURATION + 9,
      cls: 'cap',
      words: et('theory.yourTurn'),
      at: () => new THREE.Vector3(0, -0.1, 0.4),
      off: () => [0, 0],
      settle: true,
    },
  ];
  return {
    duration: DURATION,
    beats: BEATS,
    shotAt: shotOf(v),
    dark,
    warmUp: [2.4, 6.6, 11.6, 15, DURATION, 0],
    Stage: makeStage(v),
    sounds: SOUNDS,
    labels,
    guess: (et) => ({
      at: GUESS_AT,
      wait: 4,
      question: et(k('guess')),
      choices: [
        { label: et(k('guessA')), right: false },
        { label: et(k('guessB')), right: true },
      ],
      point: lens,
      show: [v === 'i' ? 5.6 : 6.3, 7.9],
      yours: (g) => et('theory.yours', { g }),
    }),
  };
}

/** 1 over a distance, written as a fraction. */
function Over({ d, pick = false }: { d: string; pick?: boolean }) {
  return (
    <span className={'over' + (pick ? '' : ' dim')}>
      <span>1</span>
      <span className={pick ? 'c' : ''}>
        <Sym s={d} />
      </span>
    </span>
  );
}
