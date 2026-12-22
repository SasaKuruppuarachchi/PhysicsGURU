/** Sheet 25 told slowly (D78): pressure, warming, constant volume, equal steps, the law, γ_V. */
import { view, type Study } from '../../../engine/study';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './index';
import { hAt, THETA } from './story';

/** the film's barometer, mm (story.ts), and its gas's pressure at 0 °C and rise for each °C */
const H = 760;
const P0 = H + hAt(0);
const RISE = hAt(1) - hAt(0);
const levels = ['p', 'at27', 'at52', 'at77', 'step0', 'step1'];
/** the two tubes with room for the highest mark */
const MARKS = view([0.066, 0.492, -0.14], [-0.2, 0.04, 1], 0.15, 0.41, {
  target: [0.06, 0.515, -0.14],
  fit: { w: 0.2, h: 0.375 },
});
const LAW = 'P_θ = P_0 (1 + γ_V θ)';

const study: Study = {
  id: 'exp25',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: {
    d: THETA[1] - THETA[0],
    mm: Math.round(hAt(THETA[1]) - hAt(THETA[0])),
    P0: Math.round(P0),
    rise: RISE.toFixed(1),
    gamma: `${((RISE / P0) * 1e3).toFixed(2)} × 10⁻³`,
    zero: Math.round(P0 / RISE),
  },
  parts: [
    {
      steps: [{ scene: [1, 1.8] }, { scene: [1.8, 3.1] }, { scene: [3.6, 4.7], tags: ['c'] }],
    },
    {
      steps: [
        { scene: [5.5, 7], tags: ['theta', 'c'] },
        { scene: [7, 8.2], tags: ['theta', 'c'] },
        { scene: [8.2, 8.7], tags: ['theta', 'c'] },
      ],
      check: { right: 2, of: 2 },
    },
    {
      steps: [
        { scene: [9.4, 11.1], tags: ['p', 'm'] },
        { scene: [11.1, 11.4], tags: ['p', 'm', 'h'] },
        { scene: [11.4, 11.7], tags: ['p', 'm', 'h'], eq: 'P_θ = h + [h_θ]' },
      ],
    },
    {
      steps: [
        { scene: [12.3, 13.9], cam: MARKS, tags: ['p', 'at27', 'at52', 'step0'] },
        { scene: [13.95, 14.2], cam: MARKS, tags: levels },
        { scene: [14.2, 14.4], cam: MARKS, tags: levels },
      ],
      check: { right: 2, of: 3 },
    },
    {
      steps: [
        { scene: [15, 15.6], eq: 'P_θ = [P_0] + …' },
        { scene: [15.6, 16.2], eq: 'P_θ = P_0 + [P_0 γ_V θ]' },
        { scene: [16.2, 16.8], eq: 'P_θ = P_0 (1 + [γ_V] θ)' },
        {
          scene: [16.8, 17.4],
          eq: `[γ_V] = {${RISE.toFixed(1)}|${Math.round(P0)}} = ${((RISE / P0) * 1e3).toFixed(2)} × 10⁻³`,
        },
      ],
      check: { right: 1, of: 2 },
    },
    {
      steps: [
        { scene: [13.9, 14.1], cam: MARKS, tags: levels, eq: '' },
        { scene: [14.1, 14.4], cam: MARKS, tags: levels, eq: 'γ_V = {[G]|h + [C]}' },
        { scene: [2, 3], eq: LAW },
        { scene: [16.4, 17.4], eq: LAW },
      ],
    },
  ],
};
export default study;
