/** Sheet 33 told slowly (D78): two paths, potential, the needle, the balance, R. */
import type { Study } from '../../../engine/study';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './index';
import { L, R_BOX, R_COIL } from './story';

const ALL = ['rBox', 'l', 'rCoil', 'rest'];
const LAW = '{R′|l} = {R|100 − l}';

const study: Study = {
  id: 'exp33',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: { Rp: R_BOX, R: R_COIL, l: L.toFixed(1), rest: (100 - L).toFixed(1) },
  parts: [
    {
      steps: [{ scene: [0.6, 1.8] }, { scene: [2, 3], tags: ['A', 'B'] }],
    },
    {
      steps: [
        { scene: [9.8, 10.4], tags: ['height'] },
        { scene: [10.4, 11], tags: ['height'] },
        { scene: [11, 11.8], tags: ['height'] },
      ],
      check: { right: 3, of: 3 },
    },
    {
      steps: [
        { scene: [3.3, 4.8], tags: ['A', 'B'] },
        { scene: [5.2, 6.6], tags: ['A', 'B'] },
        { scene: [7.3, 8.3] },
      ],
      check: { right: 1, of: 2 },
    },
    {
      steps: [
        { scene: [13, 13.4], tags: ['rBox', 'rCoil'], eq: '[{R′|R}]' },
        { scene: [13.4, 13.8], tags: ALL, eq: '{R′|R} = [{l|100 − l}]' },
        { scene: [13.8, 14.2], tags: ALL, eq: LAW },
        {
          scene: [14.2, 14.7],
          tags: ALL,
          eq: `[R] = {${R_BOX} × ${(100 - L).toFixed(1)}|${L.toFixed(1)}} = ${((R_BOX * (100 - L)) / L).toFixed(1)}`,
        },
      ],
      check: { right: 2, of: 3 },
    },
    {
      steps: [
        { scene: [14.7, 15.2], tags: ALL, eq: '{1|l} = [{R|100}] · {1|R′} + {1|100}' },
        { scene: [3.3, 4.8], tags: ['A', 'B'], eq: '' },
        { scene: [15.2, 15.8], tags: ALL, eq: LAW },
      ],
    },
  ],
};
export default study;
