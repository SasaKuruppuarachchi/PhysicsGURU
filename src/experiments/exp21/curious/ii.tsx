/** "Still curious?" for Experiment 21(ii) (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf21ii';
import { useExpT } from '../i18n';
import { Diamond, HotRoad, JuiceDrop, Rainbow } from './art';
import { Raindrop } from './Raindrop';

const curious: Curious = {
  id: 'exp21ii',
  prefix: 'curious.ii',
  useExpT,
  Hero: Rainbow,
  around: [
    { id: 'diamond', Art: Diamond },
    { id: 'road', Art: HotRoad },
    { id: 'sugar', Art: JuiceDrop },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIfII')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'metOffice',
      kind: 'video',
      title: 'How do rainbows form?',
      site: 'Met Office',
      url: 'https://www.youtube.com/watch?v=hY9GX2mpmnc',
      lang: 'en',
      minutes: 4,
      depth: 1,
    },
    {
      id: 'diamondDemo',
      kind: 'video',
      title: 'Total internal reflection in diamond',
      site: 'UW-Madison Physics',
      url: 'https://www.youtube.com/watch?v=-2LEmb2Y6Vo',
      lang: 'en',
      minutes: 1,
      depth: 1,
    },
    {
      id: 'phet',
      kind: 'play',
      title: 'Bending Light',
      site: 'PhET, University of Colorado',
      url: 'https://phet.colorado.edu/en/simulations/bending-light',
      lang: 'en',
      depth: 2,
    },
  ],
  read: [
    {
      id: 'bow',
      kind: 'read',
      title: 'Primary and Secondary Rainbows',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/atmos/rbowpri.html',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'Dispersion',
      site: 'OpenStax',
      url: 'https://openstax.org/books/university-physics-volume-3/pages/1-5-dispersion',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: Raindrop,
  deep: [
    {
      id: 'prism',
      kind: 'read',
      title: 'Prisms',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/geoopt/prism.html',
      lang: 'en',
      depth: 4,
    },
  ],
  unknown: [
    {
      id: 'glass',
      kind: 'read',
      title: 'One step closer to the ideal glass',
      site: 'University of Innsbruck, 2026',
      url: 'https://www.uibk.ac.at/en/newsroom/2026/one-step-closer-to-the-ideal-glass/',
      lang: 'en',
      depth: 4,
    },
  ],
};
export default curious;
