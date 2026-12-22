/** Sheet 21(i) told slowly (D78): parallel light, two mirrors, A and A, the telescope, 2A. */
import type { Study } from '../../../engine/study';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './i';
import { A } from './optics';

const both = ['turn0', 'turn1'];
const study: Study = {
  id: 'exp21i',
  film,
  fov: FOV,
  prefix: 'study.i',
  useExpT,
  vars: { A, half: A / 2, twoA: 2 * A },
  parts: [
    {
      steps: [
        { scene: [0.2, 1.4] },
        { scene: [1.4, 2.6], tags: ['edge'] },
        { scene: [2.6, 3.4], tags: ['edge'] },
      ],
    },
    {
      steps: [{ scene: [3.6, 4.8] }, { scene: [4.8, 5.8] }],
      check: { right: 2, of: 3 },
    },
    {
      steps: [
        { scene: [9.9, 10.5], eq: '{A|2}' },
        { scene: [10.8, 11.2], tags: ['turn0'], eq: '2 × {A|2} = [A]' },
        { scene: [11.6, 12.1], tags: both, eq: '[A], [A]' },
        { scene: [12.2, 12.6], tags: [...both, 'twoA'], eq: 'A + A = [2 A]' },
      ],
      check: { right: 3, of: 3 },
    },
    {
      steps: [
        { scene: [5.6, 6.3] },
        { scene: [6.4, 8.7], tags: ['turned'] },
        { scene: [8.8, 9.6], tags: ['turned'], eq: '[A] = {θ_1 − θ_3|2}' },
      ],
    },
    {
      steps: [
        { scene: [13.9, 14.5], tags: ['twoA'], eq: '[2 A] = {θ′ + θ″|2}' },
        { scene: [14.5, 15], tags: ['twoA'], eq: '2 A = {θ′ + θ″|2}' },
        { scene: [15, 15.6], tags: ['twoA'], eq: '' },
        { scene: [15.6, 16.2], tags: [...both, 'twoA'], eq: 'A = {[2 A]|2}' },
      ],
      check: { right: 1, of: 2 },
    },
  ],
};
export default study;
