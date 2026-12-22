/** Sheet 31 told slowly (D78): conduction, the steady state, what the flow depends on, k. */
import { view, type Study } from '../../../engine/study';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './index';
import { outletT, P, POWER } from './story';

const A = (Math.PI * P.D * P.D) / 4;
const T3 = outletT(10);
const ROD = view([-0.055, 0.115, -0.06], [-0.15, 0.32, 1], 0.2, 0.2);
const TALL = view([-0.05, 0.19, -0.06], [-0.25, 0.3, 1], 0.26, 0.42);
const parts4 = ['p1', 'p2', 'pA', 'pd'];
const ALONG = '{Q|t} = k A {θ_1 − θ_2|d}';
const WATER = '{m|t} S_w (θ_3 − θ_4)';

const study: Study = {
  id: 'exp31',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: {
    W: Math.round(POWER),
    k: P.k,
    rise: (T3 - P.theta4).toFixed(1),
    A: (A * 1e4).toFixed(1),
  },
  parts: [
    {
      steps: [
        { scene: [0.6, 1.9] },
        { scene: [1.9, 2.7] },
        { scene: [2.8, 4.5], cam: TALL, tags: ['t1', 't2'] },
      ],
    },
    {
      steps: [
        { scene: [4.5, 4.9], cam: TALL, tags: ['t1', 't2'] },
        // before the intro hides the arrows for its guess: the heat still flows
        { scene: [4.9, 5], cam: TALL, tags: ['t1', 't2'] },
      ],
      check: { right: 1, of: 2 },
    },
    {
      steps: [
        { scene: [7.4, 7.8], cam: ROD, tags: ['w0', 'w1', 'w2'] },
        { scene: [7.8, 8.4], cam: ROD, tags: ['w0', 'w1', 'w2'] },
        { scene: [8.4, 9], cam: ROD, tags: ['w0', 'w1', 'w2'] },
      ],
    },
    {
      steps: [
        { scene: [12.4, 12.5], cam: ROD, tags: ['pA'], eq: '{Q|t} ∝ [A]' },
        { scene: [12.5, 12.6], cam: ROD, tags: ['p1', 'p2'], eq: '{Q|t} ∝ A [(θ_1 − θ_2)]' },
        { scene: [12.6, 12.7], cam: ROD, tags: parts4, eq: '{Q|t} ∝ A {θ_1 − θ_2|[d]}' },
        { scene: [12.7, 12.8], cam: ROD, tags: parts4, eq: '{Q|t} = [k] A {θ_1 − θ_2|d}' },
      ],
      check: { right: 3, of: 3 },
    },
    {
      steps: [
        { scene: [9.8, 10.8], tags: ['w3'] },
        { scene: [10.8, 11.7], tags: ['t3', 't4'], eq: 'm S_w [(θ_3 − θ_4)]' },
        { scene: [12.2, 12.8], tags: ['pm', 'p3', 'p4'], eq: '[{m|t}] S_w (θ_3 − θ_4)' },
      ],
    },
    {
      steps: [
        { scene: [12.7, 12.8], cam: ROD, tags: parts4, eq: `k A {θ_1 − θ_2|d} = ${WATER}` },
        {
          scene: [12.8, 12.9],
          cam: ROD,
          tags: parts4,
          eq: `[k] = {${(P.flow * P.Sw * (T3 - P.theta4)).toFixed(0)} × ${P.d.toFixed(2)}|${(A * 1e3).toFixed(2)} × 10⁻³ × 10.0} = ${P.k}`,
        },
        { scene: [12.8, 12.9], cam: ROD, tags: ['pA'], eq: 'A = {π [D]²|4}' },
        { scene: [10.6, 11.8], tags: ['t3', 't4'], eq: `${ALONG} = ${WATER}` },
      ],
      check: { right: 2, of: 2 },
    },
  ],
};
export default study;
