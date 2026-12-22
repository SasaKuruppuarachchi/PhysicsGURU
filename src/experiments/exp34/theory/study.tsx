/** Sheet 34 told slowly (D78): inside the wire, why it resists, the law, the bridge, α. */
import { view, type Study } from '../../../engine/study';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import film from './index';
import { L, resistance, THETA } from './story';

const R0 = resistance(0);
const RISE = resistance(1) - R0;
/** the coil in its bath and the bridge it is joined to */
const CIRCUIT = view([-0.2, 0.1, -0.12], [-0.3, 0.8, 1], 0.56, 0.5);
const LAW = 'R_θ = R_0 (1 + α θ)';

const study: Study = {
  id: 'exp34',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: {
    cold: THETA[0],
    hot: THETA[1],
    Rcold: Math.round(resistance(THETA[0])),
    Rhot: Math.round(resistance(THETA[1])),
    R0: Math.round(R0),
    rise: RISE.toFixed(2),
    alpha: `${((RISE / R0) * 1e3).toFixed(1)} × 10⁻³`,
    lc: L[0].toFixed(1),
    lh: L[1].toFixed(1),
  },
  parts: [
    {
      steps: [
        { scene: [0.5, 1.9] },
        { scene: [2.3, 3.2], tags: ['ion', 'scale'] },
        { scene: [3.2, 4.8], tags: ['electron'] },
      ],
    },
    {
      steps: [
        { scene: [3.6, 4.8], tags: ['ion', 'electron'] },
        { scene: [5.4, 6.9], tags: ['heat'] },
        { scene: [6.9, 8.4], tags: ['heat'] },
      ],
      check: { right: 1, of: 3 },
    },
    {
      steps: [
        { scene: [15, 15.6], eq: 'R_θ = [R_0] + …' },
        { scene: [15.6, 16.2], eq: 'R_θ = R_0 + [R_0 α θ]' },
        { scene: [16.2, 16.8], eq: 'R_θ = R_0 (1 + [α] θ)' },
        {
          scene: [16.8, 17.4],
          eq: `[α] = {${RISE.toFixed(2)}|${Math.round(R0)}} = ${((RISE / R0) * 1e3).toFixed(1)} × 10⁻³`,
        },
      ],
      check: { right: 2, of: 2 },
    },
    {
      steps: [
        { scene: [9, 9.25], cam: CIRCUIT },
        { scene: [9.95, 10.5], tags: ['l0'], eq: '[R_θ] = R {l|100 − l}' },
        { scene: [11, 13.2], tags: ['l0', 'l1'], eq: 'R_θ = R {[l]|100 − l}' },
      ],
      check: { right: 1, of: 2 },
    },
    {
      steps: [
        { scene: [13, 13.4], tags: ['l0', 'l1'], eq: 'α = {[G]|[C]}' },
        { scene: [12.7, 13], tags: ['l0', 'l1'], eq: '' },
        { scene: [15.6, 17.2], eq: LAW },
      ],
    },
  ],
};
export default study;
