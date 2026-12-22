/** Sheet 35 told slowly (D78): the slope, one cell, why it is exact, the other cell, the ratio. */
import type { Study } from '../../../engine/study';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './index';
import { E1, E2, K, L1, L2 } from './story';

const ALL = ['v1', 'v2', 'l1', 'l2'];
const LAW = '{E_1|E_2} = {l_1|l_2}';

const study: Study = {
  id: 'exp35',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: {
    k: (K * 1000).toFixed(1),
    E1: E1.toFixed(2),
    E2: E2.toFixed(2),
    l1: L1.toFixed(0),
    l2: L2.toFixed(0),
    ratio: (L1 / L2).toFixed(2),
  },
  parts: [
    {
      steps: [{ scene: [0.7, 1.5] }, { scene: [1.6, 3] }, { scene: [3, 3.4], eq: 'V = [k] l' }],
      check: { right: 2, of: 2 },
    },
    {
      steps: [
        { scene: [3.9, 4.4], tags: ['e2'] },
        { scene: [4.7, 5.7], tags: ['e2'] },
        { scene: [6.4, 7.6], tags: ['e2'], eq: 'E_2 = k [l_2]' },
      ],
    },
    {
      steps: [
        { scene: [7.6, 8.1], tags: ['e2'] },
        { scene: [8.1, 8.6], tags: ['e2'] },
      ],
      check: { right: 1, of: 2 },
    },
    {
      steps: [
        { scene: [9.3, 10.7], tags: ['e1'] },
        { scene: [10.9, 12.8], tags: ['e1'], eq: 'E_1 = k [l_1]' },
      ],
      check: { right: 3, of: 3 },
    },
    {
      steps: [
        { scene: [14.3, 14.7], tags: ALL, eq: '{E_1|E_2} = {k l_1|k l_2}' },
        { scene: [14.7, 15.1], tags: ALL, eq: `${LAW}` },
        {
          scene: [15.1, 15.6],
          tags: ALL,
          eq: `{E_1|E_2} = {${L1.toFixed(0)}|${L2.toFixed(0)}} = [${(L1 / L2).toFixed(2)}]`,
        },
      ],
    },
    {
      steps: [
        { scene: [15.6, 16], tags: ALL, eq: 'E_1 − E_2' },
        { scene: [16, 16.4], tags: ALL, eq: 'G = {E_1 − E_2|E_1} = 1 − {E_2|E_1}' },
        { scene: [16.4, 16.8], tags: ALL, eq: '{E_1|E_2} = {1|1 − [G]}' },
        { scene: [16.8, 17.4], tags: ALL, eq: LAW },
      ],
    },
  ],
};
export default study;
