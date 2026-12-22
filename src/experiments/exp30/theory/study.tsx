/** Sheet 30 told slowly (D78): vapour, dew, saturation, the dew point, pressures, R_H. */
import { view, type Study } from '../../../engine/study';
import { svp } from '../../../sim/vapour';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './index';
import { P, PLACES, RH, TAKEN } from './story';

/** straight at the sample: past the other calorimeter */
const SAMPLE = view([0.082, 0.062, 0], [0.02, 0.1, 1], 0.11, 0.13);
const both = ['theta', 'dew'];
const study: Study = {
  id: 'exp30',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: {
    theta: P.theta,
    T: P.T,
    places: PLACES,
    taken: TAKEN,
    Pd: svp(P.T).toFixed(2),
    Ps: svp(P.theta).toFixed(2),
    RH: Math.round(RH),
  },
  parts: [
    {
      steps: [
        { scene: [0.9, 1.8] },
        { scene: [1.8, 2.3], tags: ['schematic'] },
        { scene: [2.3, 2.7], tags: ['schematic'] },
      ],
    },
    {
      steps: [
        { scene: [2.9, 4.2], tags: ['wall'] },
        { scene: [4.2, 5.3], tags: ['wall'] },
        { scene: [5.7, 7.8], tags: ['wall'] },
      ],
      check: { right: 2, of: 2 },
    },
    {
      steps: [
        { scene: [8.8, 9.6], cam: SAMPLE, tags: ['theta'] },
        { scene: [9.6, 10.4], cam: SAMPLE, tags: ['theta'] },
        { scene: [10.7, 12.6], tags: ['theta', 'cooling'] },
        { scene: [13, 13.8], tags: both },
      ],
      check: { right: 2, of: 2 },
    },
    {
      steps: [
        { scene: [13.8, 14.2], tags: both },
        { scene: [14.5, 14.8], tags: ['dew', 'theta', 'ps'], eq: '[P_s]' },
        { scene: [14.8, 15], tags: ['dew', 'theta', 'pd', 'ps'], eq: '[P_d], P_s' },
      ],
    },
    {
      steps: [
        { scene: [15, 15.4], tags: ['dew', 'theta', 'pd', 'ps'], eq: '[R_H] = {P_d|P_s} × 100 %' },
        {
          scene: [15.4, 15.8],
          tags: ['dew', 'theta', 'pd', 'ps'],
          eq: `R_H = {${svp(P.T).toFixed(2)}|${svp(P.theta).toFixed(2)}} × 100 % = [${Math.round(RH)} %]`,
        },
        { scene: [3.6, 5.3], tags: ['wall'], eq: '' },
        { scene: [15.8, 16.4], tags: ['dew', 'theta', 'pd', 'ps'], eq: 'R_H = {P_d|P_s} × 100 %' },
      ],
      check: { right: 1, of: 3 },
    },
  ],
};
export default study;
