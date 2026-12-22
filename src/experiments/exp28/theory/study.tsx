/** Sheet 28 told slowly (D78): 0 °C while melting, latent heat, the two steps, the balance, L. */
import type { Study } from '../../../engine/study';
import { HeatPair, PAIR_VIEW, type Sample } from '../../../apparatus/FilmHeat';
import { pairIds, pairTags } from '../../../ui/pairTags';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './index';
import { DURATION, M_ICE, P, T_END, temps } from './story';

const Q = temps(DURATION).q;
/** how far the heat that melts 1 kg of ice warms 1 kg of water, °C */
const RISE = P.L / P.sw;
const PAIRS: readonly (readonly [Sample, Sample])[] = [
  [
    { blocks: 1, kind: 'ice', heat: 3 },
    { blocks: 2, kind: 'ice', heat: 6 },
  ],
  [
    { blocks: 1, kind: 'ice', heat: 6 },
    { blocks: 2, kind: 'ice', heat: 12 },
  ],
  [
    { blocks: 1, kind: 'ice', heat: 10 },
    { blocks: 1, kind: 'water', heat: 10 },
  ],
];
const LOST = '⟦m_1 S_c + (m_2 − m_1) S_w⟧(θ_1 − θ_2)';
const ICE = '(m_3 − m_2)';

const study: Study = {
  id: 'exp28',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: {
    t1: P.t1,
    t2: Math.round(T_END),
    L: `${(P.L / 1e5).toFixed(2)} × 10⁵`,
    rise: Math.round(RISE),
    ice: (M_ICE * 1000).toFixed(0),
    Q: Math.round(Q),
    Qw: Math.round(M_ICE * P.sw * T_END),
    Qm: Math.round(M_ICE * P.L),
  },
  tags: (et) => [
    ...pairTags(
      'mass',
      `${et('theory.ice')}\nm`,
      `${et('theory.ice')}\n2m`,
      <i>Q</i>,
      <>
        2 <i>Q</i>
      </>,
    ),
    ...pairTags(
      'L',
      `${et('theory.ice')}\n1 kg`,
      `${et('theory.ice')}\n2 kg`,
      <i>L</i>,
      <>
        2 <i>L</i>
      </>,
    ),
    ...pairTags(
      'same',
      `${et('theory.ice')} 1 kg\n0 → 0 °C`,
      `${et('theory.water')} 1 kg\n0 → ${Math.round(RISE)} °C`,
      `${(P.L / 1e3).toFixed(0)} kJ`,
      `${(P.L / 1e3).toFixed(0)} kJ`,
    ),
  ],
  Extra: ({ clock }) => (
    <HeatPair clock={clock} pair={(part, step) => (part === 2 ? PAIRS[step]! : null)} />
  ),
  parts: [
    {
      steps: [
        { scene: [0.3, 1.2], tags: ['zero'] },
        { scene: [1.2, 3], tags: ['zero'] },
        { scene: [3, 4.4], tags: ['t1'] },
      ],
    },
    {
      steps: [
        { scene: [4.6, 6], tags: ['ice', 'water'] },
        { scene: [6, 7.4], tags: ['ice', 'water'] },
        { scene: [7.4, 7.9], tags: ['ice', 'water'] },
      ],
      check: { right: 3, of: 3 },
    },
    {
      steps: [
        { scene: [2.6, 2.6], cam: PAIR_VIEW, tags: pairIds('mass'), eq: 'Q ∝ [m]' },
        { scene: [2.6, 2.6], cam: PAIR_VIEW, tags: pairIds('L'), eq: 'Q = m [L]' },
        { scene: [2.6, 2.6], cam: PAIR_VIEW, tags: pairIds('same'), eq: 'Q = m L' },
      ],
    },
    {
      steps: [
        { scene: [8.75, 9.4], tags: ['melt', 'water'] },
        { scene: [9.4, 10.6], tags: ['melt', 'water'] },
        { scene: [10.6, 10.6], tags: ['melt', 'water'] },
      ],
      check: { right: 1, of: 2 },
    },
    {
      steps: [
        { scene: [9.8, 10.2], tags: ['water'], eq: `[${LOST}]` },
        { scene: [10.2, 10.4], tags: ['water'], eq: `[${ICE}]` },
        { scene: [6.4, 7.6], tags: ['ice'], eq: `${LOST}\n= [${ICE} L] + …` },
        { scene: [9, 10.4], tags: ['melt'], eq: `${LOST}\n= ${ICE} L + [${ICE} S_w θ_2]` },
      ],
      check: { right: 2, of: 2 },
    },
    {
      steps: [
        {
          scene: [10.3, 10.5],
          tags: ['water'],
          eq: `[L] = {${Math.round(Q)} − ${Math.round(M_ICE * P.sw * T_END)}|${M_ICE.toFixed(3)}} = ${(P.L / 1e5).toFixed(2)} × 10⁵`,
        },
        { scene: [0.4, 1], tags: ['zero'], eq: '' },
        { scene: [9.8, 10.4], tags: ['water'] },
        { scene: [7.6, 10.4], tags: ['water'], eq: `${LOST}\n= ${ICE} L + ${ICE} S_w θ_2` },
      ],
    },
  ],
};
export default study;
