/** Sheet 32 told slowly (D78): current, emf, how E is shared, more current, the line, E and r. */
import type { Study } from '../../../engine/study';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './index';
import { circuit, P } from './story';

const shares = ['tE', 'tr', 'tR', 'tV', 'I'];
const SUM = 'E = I r + I R_1 + V';
const mV = (I: number, R: number) => Math.round(I * R * 1000);
const V = { low: circuit(5).V, high: circuit(8.5).V };

const study: Study = {
  id: 'exp32',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: {
    E: P.E.toFixed(1),
    r: P.r,
    R1: P.R1,
    I1: P.low * 1000,
    I2: P.high * 1000,
    V1: Math.round(V.low * 1000),
    V2: Math.round(V.high * 1000),
    lost1: mV(P.low, P.r),
    lost2: mV(P.high, P.r),
    sum: P.r + P.R1,
  },
  parts: [
    {
      steps: [
        { scene: [0.6, 1.6] },
        { scene: [1.6, 2.7], tags: ['inner'] },
        { scene: [3.6, 5.4], tags: ['I'] },
      ],
    },
    {
      steps: [
        { scene: [9.6, 10.3], tags: ['emf'] },
        { scene: [10.3, 10.45], tags: ['emf'] },
        { scene: [10.6, 11.6], tags: shares.slice(1, 4) },
      ],
    },
    {
      steps: [
        { scene: [11.45, 11.5], tags: ['tr', 'I'], eq: 'V = I R' },
        { scene: [11.5, 11.6], tags: ['tr', 'I'], eq: '[I r]' },
        { scene: [11.6, 11.7], tags: shares, eq: 'E = [I r] + [I R_1] + [V]' },
      ],
      check: { right: 2, of: 3 },
    },
    {
      steps: [
        { scene: [5.9, 7.5], tags: ['I', 'V'] },
        { scene: [11.7, 12.9], tags: shares, eq: SUM },
        { scene: [12.9, 13.6], tags: shares, eq: SUM },
      ],
      check: { right: 3, of: 3 },
    },
    {
      steps: [
        { scene: [13, 13.2], tags: shares, eq: 'V = E − I ([r + R_1])' },
        { scene: [13.2, 13.4], tags: shares, eq: 'I = {E|r + R_1} − [{1|r + R_1}] V' },
        { scene: [13.4, 13.7], tags: shares, eq: 'r = {1|[G]} − R_1' },
        { scene: [13.7, 14], tags: shares, eq: 'E = {[C]|G}' },
      ],
    },
    {
      steps: [
        { scene: [3.8, 5.4], tags: ['I', 'V'] },
        { scene: [11.7, 13.4], tags: shares, eq: SUM },
      ],
    },
  ],
};
export default study;
