/** Sheet 27 told slowly (D78): the rate of heat loss, the race, why, the balance of rates, s_l. */
import type { Study } from '../../../engine/study';
import { HeatPair, PAIR_VIEW, type Sample } from '../../../apparatus/FilmHeat';
import { pairIds, pairTags } from '../../../ui/pairTags';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './index';
import { FROM, RUNS, TO, type Kind } from './story';

/** °C a minute at the temperature where the two are compared */
const AT = 60;
const rate = (k: Kind) => {
  const v = RUNS[k].temp;
  const i = v.findIndex((x) => x <= AT);
  return (v[i - 1]! - v[i]!) * 60;
};
/** the example's specific heat capacities, J kg⁻¹ K⁻¹ (story.ts) */
const SW = 4200;
const SL = 2000;
const PAIR: readonly [Sample, Sample] = [
  { blocks: 1, kind: 'water', heat: 10 },
  { blocks: 1, kind: 'liquid', heat: 5 },
];
const WATER = '⟦m s_c + (m_1 − m) s_w⟧ ({dθ|dt})_w';
const LIQUID = '⟦m s_c + (m_2 − m) s_l⟧ ({dθ|dt})_l';
const both = ['water', 'liquid'];

const study: Study = {
  id: 'exp27',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: {
    from: FROM,
    to: TO,
    tw: (RUNS.water.time / 60).toFixed(1),
    tl: (RUNS.liquid.time / 60).toFixed(1),
    sw: SW,
    sl: SL,
    at: AT,
    rw: rate('water').toFixed(1),
    rl: rate('liquid').toFixed(1),
  },
  tags: (et) =>
    pairTags(
      'S',
      `${et('theory.water')}\n1 kg`,
      `${et('theory.liquid')}\n1 kg`,
      `${SW} J`,
      `${SL} J`,
    ),
  Extra: ({ clock }) => <HeatPair clock={clock} pair={(part) => (part === 3 ? PAIR : null)} />,
  parts: [
    {
      steps: [
        { scene: [0.6, 1.4], tags: ['water'] },
        { scene: [1.4, 2], tags: ['water'] },
        { scene: [2, 2.45], tags: ['water'], eq: '[{Q|t}]' },
      ],
    },
    {
      steps: [
        { scene: [2.6, 3.7] },
        { scene: [3.7, 4.5], tags: ['level'] },
        { scene: [4.5, 4.8], tags: both },
      ],
      check: { right: 3, of: 3 },
    },
    {
      steps: [
        { scene: [5.1, 7.4], tags: [...both, 'line'] },
        { scene: [7.4, 9.1], tags: [...both, 'line'] },
        { scene: [9.1, 9.8], tags: [...both, 'line'] },
      ],
    },
    {
      steps: [
        { scene: [2.2, 2.2], cam: PAIR_VIEW, tags: pairIds('S'), eq: 'Q = m [s] Δθ' },
        { scene: [2.2, 2.2], cam: PAIR_VIEW, tags: pairIds('S'), eq: 'Q = m s [Δθ]' },
        {
          scene: [2.2, 2.2],
          cam: PAIR_VIEW,
          tags: pairIds('S'),
          eq: '{Q|t} = m s × [{dθ|dt}]',
        },
      ],
      check: { right: 2, of: 3 },
    },
    {
      steps: [
        { scene: [9.8, 10.2], tags: both, eq: '[m], [m_1], [m_2]' },
        { scene: [10.2, 10.6], tags: both, eq: `[${WATER}]` },
        { scene: [10.6, 11], tags: both, eq: `${WATER}\n= [${LIQUID}]` },
        { scene: [11, 11.4], tags: both, eq: `${WATER}\n= ${LIQUID}` },
      ],
    },
    {
      steps: [
        { scene: [9.6, 9.9], tags: both, eq: '({dθ|dt})_w , ({dθ|dt})_l' },
        { scene: [9.9, 10.2], tags: both, eq: '({dθ|dt})_w , ({dθ|dt})_l' },
        {
          scene: [10.2, 10.6],
          tags: both,
          eq: `${WATER}\n= ⟦m s_c + (m_2 − m) [s_l]⟧ ({dθ|dt})_l`,
        },
        { scene: [10.6, 11], tags: both, eq: '' },
      ],
      check: { right: 1, of: 2 },
    },
  ],
};
export default study;
