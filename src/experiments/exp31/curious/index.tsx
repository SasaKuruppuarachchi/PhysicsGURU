/** "Still curious?" for Experiment 31 (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf31';
import { useExpT } from '../i18n';
import { DiamondTest, RoundBird, TileAndMat, TwoSpoons } from './art';
import { HeatAndCurrent } from './HeatAndCurrent';

const curious: Curious = {
  id: 'exp31',
  prefix: 'curious',
  useExpT,
  Hero: TwoSpoons,
  around: [
    { id: 'tile', Art: TileAndMat },
    { id: 'bird', Art: RoundBird },
    { id: 'diamond', Art: DiamondTest },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'veritasium',
      kind: 'video',
      title: 'Misconceptions About Temperature',
      site: 'Veritasium',
      url: 'https://www.youtube.com/watch?v=vqDbMEdLiCs',
      lang: 'en',
      minutes: 4,
      depth: 1,
    },
    {
      id: 'aerogel',
      kind: 'video',
      title: "World's Lightest Solid!",
      site: 'Veritasium',
      url: 'https://www.youtube.com/watch?v=AeJ9q45PfD0',
      lang: 'en',
      minutes: 12,
      depth: 2,
    },
  ],
  read: [
    {
      id: 'table',
      kind: 'read',
      title: 'Thermal Conductivity',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/Tables/thrcn.html',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'Conduction',
      site: 'OpenStax',
      url: 'https://openstax.org/books/college-physics-2e/pages/14-5-conduction',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: HeatAndCurrent,
  deep: [
    {
      id: 'wf',
      kind: 'read',
      title: 'Thermal Conductivity and the Wiedemann-Franz Law',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/thermo/thercond.html',
      lang: 'en',
      depth: 4,
    },
    {
      id: 'arsenide',
      kind: 'paper',
      title:
        'Strong Temperature Dependence of Thermal Conductivity in High-Purity Cubic Boron Arsenide',
      site: 'arXiv, 2024',
      url: 'https://arxiv.org/abs/2402.00248',
      lang: 'en',
      depth: 5,
    },
  ],
  unknown: [
    {
      id: 'ucla',
      kind: 'read',
      title: 'UCLA-Led Team Discovers Metallic Material with Record Thermal Conductivity',
      site: 'UCLA Samueli School of Engineering, 2026',
      url: 'https://samueli.ucla.edu/ucla-led-team-discovers-metallic-material-with-record-thermal-conductivity/',
      lang: 'en',
      depth: 3,
    },
  ],
};
export default curious;
