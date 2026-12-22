/** Sheet 26 told slowly (D78): what heat depends on, the mixture, the balance, then S. */
import type { Study, StudyView } from '../../../engine/study';
import { FOV } from '../scene/cameras';
import { STEAM_THERMO_POS } from '../scene/layout';
import { useExpT } from '../i18n';
import { HeatPair, PAIR_VIEW, type Sample } from '../../../apparatus/FilmHeat';
import { pairIds, pairTags } from '../../../ui/pairTags';
import film from './index';
import { P, T_END } from './story';

const heatWater = P.mw * P.cw;
const heatCal = P.mc * P.cc;
const dHot = P.Ts - T_END;
const dCold = T_END - P.Tr;
const C = heatWater + heatCal;

/** the pieces in the heater's tube, near */
const PIECES: StudyView = {
  target: [-0.255, 0.27, 0],
  dir: [0.18, 0.14, 1],
  fit: { w: 0.13, h: 0.17 },
};
/** the calorimeter cut open, near */
const MIX: StudyView = {
  target: [0, 0.095, 0],
  dir: [0.12, 0.22, 1],
  fit: { w: 0.11, h: 0.14 },
};

/** the same heat scale on both sides: 386 J to 4200 J is 1 to 11 */
const PAIRS: readonly (readonly [Sample, Sample])[] = [
  [
    { blocks: 1, kind: 'copper', heat: 3 },
    { blocks: 2, kind: 'copper', heat: 6 },
  ],
  [
    { blocks: 1, kind: 'copper', heat: 3 },
    { blocks: 1, kind: 'copper', heat: 6 },
  ],
  [
    { blocks: 1, kind: 'copper', heat: 1 },
    { blocks: 1, kind: 'water', heat: 11 },
  ],
  [
    { blocks: 1, kind: 'copper', heat: 1 },
    { blocks: 1, kind: 'water', heat: 11 },
  ],
];

const LOST = 'm S (θ_s − θ_m)';
const study: Study = {
  id: 'exp26',
  film,
  fov: FOV,
  prefix: 'study',
  useExpT,
  vars: {
    Sm: P.c,
    Sw: P.cw,
    Tm: Math.round(T_END),
    half: (P.Ts + P.Tr) / 2,
    Cw: Math.round(heatWater),
    Cm: Math.round(P.m * P.c),
    dHot: Math.round(dHot),
    dCold: Math.round(dCold),
    S: Math.round((C * dCold) / (P.m * dHot)),
  },
  tags: (et) => [
    {
      id: 'mass',
      cls: 'tag hot',
      leader: true,
      node: (
        <>
          <i>m</i> = {P.m * 1000} g
        </>
      ),
      at: () => STEAM_THERMO_POS.clone(),
      off: (_, l) => (l ? [0.07, 0.05] : [0.045, 0.05]),
    },
    ...pairTags(
      'mass',
      <i>m</i>,
      <>
        2 <i>m</i>
      </>,
      <i>Q</i>,
      <>
        2 <i>Q</i>
      </>,
    ),
    ...pairTags(
      'rise',
      '+10 °C',
      '+20 °C',
      <i>Q</i>,
      <>
        2 <i>Q</i>
      </>,
    ),
    ...pairTags('kind', `${et('study.copper')}\n1 kg`, `${et('theory.water')}\n1 kg`, '', ''),
    ...pairTags(
      'S',
      `${et('study.copper')}\n+1 °C`,
      `${et('theory.water')}\n+1 °C`,
      `${P.c} J`,
      `${P.cw} J`,
    ),
  ],
  Extra: ({ clock }) => (
    <HeatPair clock={clock} pair={(part, step) => (part === 1 ? PAIRS[step]! : null)} />
  ),
  parts: [
    {
      steps: [
        { scene: [2.8, 4.5] },
        { scene: [4.6, 5.9], tags: ['sample', 'water'], cam: MIX },
        { scene: [5.9, 7.4], tags: ['sample', 'water'], cam: MIX },
        { scene: [7.4, 8.4], tags: ['tm'] },
      ],
    },
    {
      steps: [
        {
          scene: [2, 2],
          cam: PAIR_VIEW,
          quiet: true,
          sound: 'heat',
          tags: pairIds('mass'),
          eq: 'Q ∝ [m]',
        },
        {
          scene: [2, 2],
          cam: PAIR_VIEW,
          quiet: true,
          sound: 'heat',
          tags: pairIds('rise'),
          eq: 'Q ∝ m [Δθ]',
        },
        {
          scene: [2, 2],
          cam: PAIR_VIEW,
          quiet: true,
          sound: 'heat',
          tags: pairIds('kind').slice(0, 2),
          eq: 'Q = m [S] Δθ',
        },
        {
          scene: [2, 2],
          cam: PAIR_VIEW,
          quiet: true,
          sound: 'heat',
          tags: pairIds('S'),
          eq: 'Q = m [S] Δθ',
        },
      ],
      check: { right: 1, of: 3 },
    },
    {
      steps: [
        { scene: [0, 1] },
        { scene: [1, 1.7], cam: PIECES, tags: ['mass'] },
        { scene: [1.7, 2.2], tags: ['ts'] },
      ],
    },
    {
      steps: [
        { scene: [2.65, 4.4], tags: ['tr'] },
        { scene: [4.6, 7.3], tags: ['sample', 'water'], cam: MIX },
        { scene: [7.3, 8], tags: ['sample', 'water'], cam: MIX },
        { scene: [8, 8.6], tags: ['sample', 'water'], cam: MIX },
      ],
      check: { right: 2, of: 3 },
    },
    {
      steps: [
        { scene: [7.4, 7.8], tags: ['sample'], cam: MIX, eq: `[${LOST}]` },
        {
          scene: [7.8, 8.1],
          tags: ['sample', 'water'],
          cam: MIX,
          eq: `${LOST}\n= [m_w S_w (θ_m − θ_R)] + …`,
        },
        {
          scene: [8.1, 8.4],
          tags: ['sample', 'water'],
          cam: MIX,
          eq: `${LOST}\n= (m_w S_w + [m_c S_c])(θ_m − θ_R)`,
        },
        { scene: [8.4, 8.6], eq: `${LOST}\n= (m_w S_w + m_c S_c)(θ_m − θ_R)` },
      ],
      check: { right: 1, of: 2 },
    },
    {
      steps: [
        {
          scene: [9.3, 9.6],
          tags: ['tm'],
          eq: '[S] = {(m_w S_w + m_c S_c)(θ_m − θ_R)|m (θ_s − θ_m)}',
        },
        {
          scene: [9.6, 9.9],
          tags: ['tm'],
          sound: 'found',
          eq: `S = {${C.toFixed(0)} × ${dCold.toFixed(1)}|${P.m.toFixed(3)} × ${dHot.toFixed(1)}} = [${Math.round((C * dCold) / (P.m * dHot))}]`,
        },
        { scene: [0, 0.6], eq: '' },
        {
          scene: [4.7, 7.4],
          tags: ['sample', 'water'],
          cam: MIX,
          eq: `${LOST}\n= (m_w S_w + m_c S_c)(θ_m − θ_R)`,
        },
      ],
    },
  ],
};
export default study;
