/** Sheet 21(ii) told slowly (D78): refraction, deviation, its minimum, the symmetric ray, n. */
import type { Study } from '../../../engine/study';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './ii';
import { A, DM, I_MIN, N } from './optics';

const N_LAW = '{sin({A + d_m|2})|sin({A|2})}';
const study: Study = {
  id: 'exp21ii',
  film,
  fov: FOV,
  prefix: 'study.ii',
  useExpT,
  vars: { A, dm: DM, i: Math.round(I_MIN), r: A / 2, n: N.toFixed(2) },
  parts: [
    {
      steps: [{ scene: [0.8, 2] }, { scene: [2, 2.6] }, { scene: [2.6, 3.2], tags: ['d'] }],
    },
    {
      steps: [
        { scene: [3.4, 5.6], tags: ['d'] },
        { scene: [5.8, 7.3], tags: ['d'] },
        { scene: [7.3, 9.5], tags: ['d'] },
      ],
      check: { right: 1, of: 2 },
    },
    {
      steps: [
        { scene: [10.8, 11.3], tags: ['d'] },
        { scene: [11.3, 11.8], tags: ['d'], eq: 'r = {[A]|2}' },
        { scene: [11.8, 12.5], tags: ['d'], eq: 'r = {A|2} , i = {A + [d_m]|2}' },
      ],
    },
    {
      steps: [
        { scene: [11.4, 11.8], tags: ['d'], eq: '[n] = {sin i|sin r}' },
        { scene: [13.6, 14.4], tags: ['dm', 'a'], eq: `n = ${N_LAW}` },
        {
          scene: [14.4, 15],
          tags: ['dm', 'a'],
          eq: `n = {sin ${(A + DM) / 2}°|sin ${A / 2}°} = [${N.toFixed(2)}]`,
        },
      ],
      check: { right: 2, of: 3 },
    },
    {
      steps: [
        { scene: [6, 8.2], tags: ['d'] },
        { scene: [13.2, 14.6], tags: ['dm'] },
        { scene: [15, 16.4], tags: ['dm', 'a'], eq: `n = ${N_LAW}` },
      ],
    },
  ],
};
export default study;
