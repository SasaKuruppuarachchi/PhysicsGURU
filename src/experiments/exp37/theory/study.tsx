/** Sheet 37 told slowly (D78): the cell alone, with a current, V, the shorter length, r. */
import type { Study } from '../../../engine/study';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './index';
import { E, L, L0, R } from './story';

const r = R * (L0 / L - 1);
const V = (E * R) / (R + r);
const I = E / (R + r);
const ALL = ['l0b', 'lb'];

const study: Study = {
  id: 'exp37',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: {
    E: E.toFixed(1),
    R,
    r: r.toFixed(1),
    V: V.toFixed(2),
    I: I.toFixed(2),
    lost: (I * r).toFixed(2),
    l0: L0.toFixed(0),
    l: L.toFixed(0),
  },
  parts: [
    {
      steps: [
        { scene: [0.9, 2.2], tags: ['e'] },
        { scene: [2.9, 4], tags: ['e'] },
        { scene: [4, 4.8], tags: ['e', 'l0'], eq: 'E = k [l_0]' },
      ],
    },
    {
      steps: [
        { scene: [5.6, 6.9], tags: ['R'] },
        { scene: [7, 8.2], tags: ['R', 'r'] },
        { scene: [8.2, 8.8], tags: ['R', 'r', 'V', 'lost'], eq: 'V = E − [I r]' },
      ],
      check: { right: 2, of: 3 },
    },
    {
      steps: [
        { scene: [8.6, 8.8], tags: ['R', 'r', 'V'], eq: '[I] = {E|R + r}' },
        { scene: [8.8, 9], tags: ['R', 'r', 'V'], eq: 'V = I R = {E R|R + [r]}' },
        {
          scene: [9, 9.2],
          tags: ['R', 'r', 'V'],
          eq: `V = {${E.toFixed(1)} × ${R}|${R} + ${r.toFixed(0)}} = [${V.toFixed(2)}]`,
        },
      ],
      check: { right: 1, of: 2 },
    },
    {
      steps: [
        { scene: [10, 12], tags: ['V'], eq: 'V = k [l]' },
        { scene: [12.5, 13.2], tags: ['V', ...ALL], eq: '{l|l_0} = {V|E} = {R|R + r}' },
        {
          scene: [14.6, 15],
          tags: [...ALL, 'eR', 'eE'],
          eq: '[r] = R ({l_0|l} − 1)',
        },
        {
          scene: [15, 15.4],
          tags: [...ALL, 'eR', 'eE'],
          eq: `r = ${R} ({${L0.toFixed(0)}|${L.toFixed(0)}} − 1) = [${r.toFixed(1)}]`,
        },
      ],
    },
    {
      steps: [
        {
          scene: [15.4, 15.9],
          tags: [...ALL, 'eR', 'eE'],
          eq: '{1|l} = [{r|l_0}] · {1|R} + [{1|l_0}]',
        },
        { scene: [7.2, 9], tags: ['R', 'r'], eq: '' },
        { scene: [15.9, 16.8], tags: [...ALL, 'eR', 'eE'], eq: 'V = E − I r = k l' },
      ],
    },
  ],
};
export default study;
