/** Sheet 29 told slowly (D78): boiling, latent heat, condensing, cooling, the balance, L. */
import * as THREE from 'three';
import type { Study } from '../../../engine/study';
import { HeatPair, PAIR_VIEW, type Sample } from '../../../apparatus/FilmHeat';
import { pairIds, pairTags } from '../../../ui/pairTags';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './index';
import { DURATION, P, T_END, T_MID, temps, TOP } from './story';

const Q = temps(DURATION).q;
const Q_COOL = P.steam * P.sw * (P.ts - T_END);
/** heat that takes 1 kg of water from 0 to 100 °C, J */
const WARM = P.sw * 100;
const PAIRS: readonly (readonly [Sample, Sample])[] = [
  [
    { blocks: 1, kind: 'water', heat: 6 },
    { blocks: 2, kind: 'water', heat: 12 },
  ],
  [
    { blocks: 1, kind: 'water', heat: 2 },
    { blocks: 1, kind: 'water', heat: 11 },
  ],
];
const STEAM = '(m_3 − m_2)';
const GAINED = '⟦m_1 S_c + (m_2 − m_1) S_w⟧(θ_2 − θ_1)';
const MOUTH = new THREE.Vector3(0, TOP, 0);
const kJ = (x: number) => `${Math.round(x / 1e3)} kJ`;

const study: Study = {
  id: 'exp29',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: {
    L: `${(P.L / 1e6).toFixed(2)} × 10⁶`,
    times: Math.floor(P.L / WARM),
    t1: P.t1,
    tm: Math.round(T_MID),
    t2: Math.round(T_END),
    steam: (P.steam * 1000).toFixed(2),
  },
  tags: (et) => [
    ...(['byCondense', 'byCool'] as const).map((k, i) => ({
      id: `by${i + 1}`,
      cls: i ? ('tag same' as const) : ('tag hot' as const),
      node: `${et(`theory.${k}`)}\n+${Math.round(i ? T_END - T_MID : T_MID - P.t1)} °C`,
      at: () => MOUTH.clone(),
      off: (_: number, l: boolean): [number, number] =>
        l ? [0.05, 0.02 - 0.036 * i] : [i ? 0.014 : -0.014, i ? -0.035 : -0.02],
    })),
    ...pairTags(
      'L',
      `${et('theory.water')}\n1 kg`,
      `${et('theory.water')}\n2 kg`,
      <i>L</i>,
      <>
        2 <i>L</i>
      </>,
    ),
    ...pairTags(
      'warm',
      `${et('theory.water')} 1 kg\n0 → 100 °C`,
      `${et('theory.water')} 1 kg\n→ ${et('theory.steamIs')}`,
      kJ(WARM),
      kJ(P.L),
    ),
  ],
  Extra: ({ clock }) => (
    <HeatPair clock={clock} pair={(part, step) => (part === 1 ? (PAIRS[step] ?? null) : null)} />
  ),
  parts: [
    {
      steps: [
        { scene: [0, 0.25] },
        { scene: [0.25, 0.5] },
        { scene: [0.7, 1.35] },
        { scene: [1.35, 2.15] },
      ],
    },
    {
      steps: [
        { scene: [3.4, 3.4], cam: PAIR_VIEW, tags: pairIds('L'), eq: 'Q = m [L]' },
        { scene: [3.4, 3.4], cam: PAIR_VIEW, tags: pairIds('warm'), eq: 'Q = m L' },
        { scene: [2.7, 3.4], tags: ['ts'], eq: '' },
      ],
      check: { right: 1, of: 3 },
    },
    {
      steps: [
        { scene: [3.2, 4.4], tags: ['t1', 'ts'] },
        { scene: [4.6, 5.8], tags: ['water', 'drops'] },
        { scene: [5.8, 7.05], tags: ['water', 'drops'] },
      ],
    },
    {
      steps: [
        { scene: [7.15, 8.4], tags: ['water', 'drops'] },
        { scene: [8.4, 9.4], tags: ['water'] },
        { scene: [9.6, 10.4], tags: ['by1', 'by2'] },
      ],
      check: { right: 2, of: 2 },
    },
    {
      steps: [
        { scene: [9.6, 9.9], tags: ['water'], eq: `[${GAINED}]` },
        { scene: [9.9, 10.1], tags: ['water'], eq: `[${STEAM}]` },
        { scene: [4.7, 6.8], tags: ['drops'], eq: `[${STEAM} L] + …\n= ${GAINED}` },
        {
          scene: [7.3, 9],
          tags: ['drops'],
          eq: `${STEAM} L\n+ [${STEAM} S_w (100 − θ_2)]\n= ${GAINED}`,
        },
      ],
      check: { right: 1, of: 2 },
    },
    {
      steps: [
        {
          scene: [9.6, 9.8],
          tags: ['water'],
          eq: `[L] = {${Math.round(Q)} − ${Math.round(Q_COOL)}|${P.steam.toFixed(5)}} = ${(P.L / 1e6).toFixed(2)} × 10⁶`,
        },
        { scene: [9.8, 10], tags: ['water'], eq: '' },
        {
          scene: [4.7, 7],
          tags: ['drops'],
          eq: `${STEAM} L\n+ ${STEAM} S_w (100 − θ_2)\n= ${GAINED}`,
        },
      ],
    },
  ],
};
export default study;
