/** "Still curious?" for Experiment 22(i) (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf22i';
import { useExpT } from '../i18n';
import { FingerAndTree, Newspaper, PhoneCamera, UnderWater } from './art';
import { EyeFocus } from './EyeFocus';

const curious: Curious = {
  id: 'exp22i',
  prefix: 'curious.i',
  useExpT,
  Hero: FingerAndTree,
  around: [
    { id: 'phone', Art: PhoneCamera },
    { id: 'water', Art: UnderWater },
    { id: 'paper', Art: Newspaper },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIfI')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'nei',
      kind: 'video',
      title: 'The Visual System: How Your Eyes Work',
      site: 'National Eye Institute, NIH',
      url: 'https://www.youtube.com/watch?v=TY1giZgddAs',
      lang: 'en',
      minutes: 2,
      depth: 1,
    },
    {
      id: 'camera',
      kind: 'video',
      title: 'Camera or eye: Which sees better?',
      site: 'TED-Ed',
      url: 'https://www.youtube.com/watch?v=OGqAM2Mykng',
      lang: 'en',
      minutes: 5,
      depth: 1,
    },
    {
      id: 'phet',
      kind: 'play',
      title: 'Geometric Optics: Basics',
      site: 'PhET, University of Colorado',
      url: 'https://phet.colorado.edu/en/simulations/geometric-optics-basics',
      lang: 'en',
      depth: 2,
    },
  ],
  read: [
    {
      id: 'neiRead',
      kind: 'read',
      title: 'How the Eyes Work',
      site: 'National Eye Institute, NIH',
      url: 'https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'The Eye',
      site: 'OpenStax',
      url: 'https://openstax.org/books/university-physics-volume-3/pages/2-5-the-eye',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: EyeFocus,
  deep: [
    {
      id: 'accom',
      kind: 'read',
      title: 'Accommodation of the Eye to Different Focus Distance',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/vision/accom2.html',
      lang: 'en',
      depth: 4,
    },
    {
      id: 'blur',
      kind: 'paper',
      title: 'Creating correct blur and its effect on accommodation',
      site: 'Journal of Vision, 2018',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6126933/',
      lang: 'en',
      depth: 5,
    },
  ],
  unknown: [
    {
      id: 'retina',
      kind: 'paper',
      title:
        'Nonlinear spatial integration allows the retina to detect the sign of defocus in natural scenes',
      site: 'Science Advances, 2025',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12333688/',
      lang: 'en',
      depth: 5,
    },
  ],
};
export default curious;
