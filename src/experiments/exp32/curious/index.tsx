/** "Still curious?" for Experiment 32 (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf32';
import { useExpT } from '../i18n';
import { AaCells, Clock, HotCell, Sizes } from './art';
import { EelTable } from './EelTable';

const curious: Curious = {
  id: 'exp32',
  prefix: 'curious',
  useExpT,
  Hero: AaCells,
  around: [
    { id: 'clock', Art: Clock },
    { id: 'hot', Art: HotCell },
    { id: 'size', Art: Sizes },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'arm',
      kind: 'video',
      title: 'Biologist reaches into electric eel tank, comes out with equation to measure shocks',
      site: 'Vanderbilt University',
      url: 'https://www.youtube.com/watch?v=XrJ7-3yruyQ',
      lang: 'en',
      minutes: 2,
      depth: 1,
    },
    {
      id: 'teded',
      kind: 'video',
      title: 'How batteries work',
      site: 'TED-Ed',
      url: 'https://www.youtube.com/watch?v=9OVtk6G2TnQ',
      lang: 'en',
      minutes: 4,
      depth: 1,
    },
    {
      id: 'phet',
      kind: 'play',
      title: 'Circuit Construction Kit: DC',
      site: 'PhET, University of Colorado',
      url: 'https://phet.colorado.edu/en/simulations/circuit-construction-kit-dc',
      lang: 'en',
      depth: 2,
    },
  ],
  read: [
    {
      id: 'sciam',
      kind: 'read',
      title:
        'How do electric eels generate a voltage and why do they not get shocked in the process?',
      site: 'Scientific American',
      url: 'https://www.scientificamerican.com/article/how-do-electric-eels-gene/',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'Electromotive Force: Terminal Voltage',
      site: 'OpenStax',
      url: 'https://openstax.org/books/college-physics-2e/pages/21-2-electromotive-force-terminal-voltage',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: EelTable,
  deep: [
    {
      id: 'energizer',
      kind: 'read',
      title: 'Battery Internal Resistance (PDF)',
      site: 'Energizer',
      url: 'https://data.energizer.com/pdfs/batteryir.pdf',
      lang: 'en',
      depth: 4,
    },
    {
      id: 'leap',
      kind: 'paper',
      title: 'Electrical Potential of Leaping Eels',
      site: 'Brain, Behavior and Evolution, 2017',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5637291/',
      lang: 'en',
      depth: 5,
    },
  ],
  unknown: [
    {
      id: 'popsci',
      kind: 'read',
      title: 'Why Don’t Electric Eels Electrocute Themselves?',
      site: 'Popular Science, 2015',
      url: 'https://www.popsci.com/why-dont-electric-eels-electrocute-themselves/',
      lang: 'en',
      depth: 2,
    },
  ],
};
export default curious;
