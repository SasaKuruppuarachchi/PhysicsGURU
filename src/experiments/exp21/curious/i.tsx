/** "Still curious?" for Experiment 21(i) (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf21i';
import { useExpT } from '../i18n';
import { AtomArm, Reflector, Sextant, SunSpectrum } from './art';
import { SunLines } from './SunLines';

const curious: Curious = {
  id: 'exp21i',
  prefix: 'curious.i',
  useExpT,
  Hero: SunSpectrum,
  around: [
    { id: 'reflector', Art: Reflector },
    { id: 'sextant', Art: Sextant },
    { id: 'atoms', Art: AtomArm },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIfI')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'moonMirror',
      kind: 'video',
      title: 'Why Astronauts left a reflector on the Moon!',
      site: 'SmarterEveryDay',
      url: 'https://www.youtube.com/watch?v=dsRsap2_RAc',
      lang: 'en',
      minutes: 6,
      depth: 1,
    },
    {
      id: 'nasa',
      kind: 'video',
      title: 'Spectroscopy, Explained',
      site: 'NASA Goddard',
      url: 'https://www.youtube.com/watch?v=_1mpHBAXh1c',
      lang: 'en',
      minutes: 8,
      depth: 2,
    },
  ],
  read: [
    {
      id: 'moonLaser',
      kind: 'read',
      title: 'Laser Beams Reflected Between Earth and Moon Boost Science',
      site: 'NASA',
      url: 'https://www.nasa.gov/centers-and-facilities/goddard/laser-beams-reflected-between-earth-and-moon-boost-science/',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'astronomy',
      kind: 'read',
      title: 'Spectroscopy in Astronomy',
      site: 'OpenStax',
      url: 'https://openstax.org/books/astronomy-2e/pages/5-3-spectroscopy-in-astronomy',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: SunLines,
  deep: [
    {
      id: 'sunTable',
      kind: 'read',
      title: 'The Structure and Composition of the Sun',
      site: 'OpenStax',
      url: 'https://openstax.org/books/astronomy-2e/pages/15-1-the-structure-and-composition-of-the-sun',
      lang: 'en',
      depth: 3,
    },
    {
      id: 'solarPaper',
      kind: 'paper',
      title: 'Solar chemical composition',
      site: 'Amarsi and Grevesse, arXiv, 2026',
      url: 'https://arxiv.org/abs/2608.23155',
      lang: 'en',
      depth: 5,
    },
  ],
  unknown: [
    {
      id: 'solarFuture',
      kind: 'paper',
      title: 'The Future of Solar modelling: requirements for a new generation of solar models',
      site: 'Buldgen and others, arXiv, 2025',
      url: 'https://arxiv.org/abs/2506.14514',
      lang: 'en',
      depth: 5,
    },
  ],
};
export default curious;
