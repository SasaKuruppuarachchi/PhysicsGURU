/** "Still curious?" for Experiment 25 (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf25';
import { useExpT } from '../i18n';
import { Door, Fridge, Spray, Tyre } from './art';
import { ZeroPoint } from './ZeroPoint';

const curious: Curious = {
  id: 'exp25',
  prefix: 'curious',
  useExpT,
  Hero: Fridge,
  around: [
    { id: 'tyre', Art: Tyre },
    { id: 'door', Art: Door },
    { id: 'spray', Art: Spray },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'zero',
      kind: 'video',
      title: 'Absolute Zero: Absolute Awesome',
      site: 'SciShow',
      url: 'https://www.youtube.com/watch?v=TNUDBdv3jWI',
      lang: 'en',
      minutes: 3,
      depth: 1,
    },
    {
      id: 'lab',
      kind: 'video',
      title: "Gay Lussac's Law Lab",
      site: 'North Carolina School of Science and Mathematics',
      url: 'https://www.youtube.com/watch?v=1pVVZGOBIVg',
      lang: 'en',
      minutes: 3,
      depth: 2,
    },
    {
      id: 'phet',
      kind: 'play',
      title: 'Gas Properties',
      site: 'PhET, University of Colorado',
      url: 'https://phet.colorado.edu/en/simulations/gas-properties',
      lang: 'en',
      depth: 2,
    },
  ],
  read: [
    {
      id: 'cal',
      kind: 'read',
      title: 'Cold Atom Laboratory',
      site: 'NASA',
      url: 'https://science.nasa.gov/mission/cold-atom-laboratory/',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'The Ideal Gas Law',
      site: 'OpenStax',
      url: 'https://openstax.org/books/college-physics-2e/pages/13-3-the-ideal-gas-law',
      lang: 'en',
      depth: 3,
    },
    {
      id: 'history',
      kind: 'read',
      title: 'Kelvin: History',
      site: 'NIST',
      url: 'https://www.nist.gov/si-redefinition/kelvin/kelvin-history',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: ZeroPoint,
  deep: [
    {
      id: 'negative',
      kind: 'read',
      title: 'A temperature below absolute zero',
      site: 'Max Planck Society',
      url: 'https://www.mpg.de/research/negative-absolute-temperature',
      lang: 'en',
      depth: 4,
    },
  ],
  unknown: [
    {
      id: 'hottest',
      kind: 'read',
      title: 'Absolute Hot',
      site: 'NOVA, PBS',
      url: 'https://www.pbs.org/wgbh/nova/article/absolute-hot/',
      lang: 'en',
      depth: 3,
    },
  ],
};
export default curious;
