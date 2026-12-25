/** "Still curious?" for Experiment 28 (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf28';
import { useExpT } from '../i18n';
import { FishOnIce, IceStore, Orange, Snow } from './art';
import { LiftIce } from './LiftIce';

const curious: Curious = {
  id: 'exp28',
  prefix: 'curious',
  useExpT,
  Hero: FishOnIce,
  around: [
    { id: 'orange', Art: Orange },
    { id: 'store', Art: IceStore },
    { id: 'snow', Art: Snow },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'blocks',
      kind: 'video',
      title: 'Ice Melting Blocks',
      site: 'Flinn Scientific',
      url: 'https://www.youtube.com/watch?v=yvB8Qd02oWk',
      lang: 'en',
      minutes: 4,
      depth: 1,
    },
    {
      id: 'cbs',
      kind: 'video',
      title: '"Ice batteries" aim to cut down on high electric costs of air conditioning',
      site: 'CBS News',
      url: 'https://www.youtube.com/watch?v=LrYN2HqK7UQ',
      lang: 'en',
      minutes: 3,
      depth: 1,
    },
    {
      id: 'phet',
      kind: 'play',
      title: 'States of Matter: Basics',
      site: 'PhET, University of Colorado',
      url: 'https://phet.colorado.edu/en/simulations/states-of-matter-basics',
      lang: 'en',
      depth: 2,
    },
  ],
  read: [
    {
      id: 'fao',
      kind: 'read',
      title: 'Nature and properties of ice',
      site: 'FAO, United Nations',
      url: 'https://www.fao.org/4/T0713E/T0713E02.htm',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'snow',
      kind: 'read',
      title: 'Snowmelt Runoff and the Water Cycle',
      site: 'U.S. Geological Survey',
      url: 'https://www.usgs.gov/water-science-school/science/snowmelt-runoff-and-water-cycle',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'Phase Changes',
      site: 'OpenStax',
      url: 'https://openstax.org/books/university-physics-volume-2/pages/1-5-phase-changes',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: LiftIce,
  deep: [
    {
      id: 'phase',
      kind: 'read',
      title: 'Phase Changes',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/thermo/phase.html',
      lang: 'en',
      depth: 3,
    },
    {
      id: 'iceXXI',
      kind: 'read',
      title: 'Warm ice in the X-ray laser',
      site: 'Max Planck Institute for Polymer Research, 2025',
      url: 'https://www.mpip-mainz.mpg.de/1050507/PM2025-30',
      lang: 'en',
      depth: 4,
    },
  ],
  unknown: [
    {
      id: 'slippery',
      kind: 'read',
      title: 'Why Is Ice Slippery? A New Hypothesis Slides Into the Chat.',
      site: 'Quanta Magazine, 2025',
      url: 'https://www.quantamagazine.org/why-is-ice-slippery-a-new-hypothesis-slides-into-the-chat-20251208/',
      lang: 'en',
      depth: 4,
    },
  ],
};
export default curious;
