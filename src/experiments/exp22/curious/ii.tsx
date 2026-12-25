/** "Still curious?" for Experiment 22(ii) (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf22ii';
import { useExpT } from '../i18n';
import { DoorViewer, DropAndBubble, GalileoScope, GlassesFace } from './art';
import { Glasses } from './Glasses';

const curious: Curious = {
  id: 'exp22ii',
  prefix: 'curious.ii',
  useExpT,
  Hero: GlassesFace,
  around: [
    { id: 'bubble', Art: DropAndBubble },
    { id: 'door', Art: DoorViewer },
    { id: 'galileo', Art: GalileoScope },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIfII')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'byu',
      kind: 'video',
      title: 'Virtual Image Diverging Lens',
      site: 'BYU Physics Demonstrations',
      url: 'https://www.youtube.com/watch?v=44tnKb99EkA',
      lang: 'en',
      minutes: 1,
      depth: 1,
    },
    {
      id: 'ted',
      kind: 'video',
      title: 'How do glasses help us see?',
      site: 'TED-Ed',
      url: 'https://www.youtube.com/watch?v=ypF037wlYZg',
      lang: 'en',
      minutes: 4,
      depth: 1,
    },
    {
      id: 'phet',
      kind: 'play',
      title: 'Geometric Optics',
      site: 'PhET, University of Colorado',
      url: 'https://phet.colorado.edu/en/simulations/geometric-optics',
      lang: 'en',
      depth: 2,
    },
  ],
  read: [
    {
      id: 'nei',
      kind: 'read',
      title: 'Nearsightedness (Myopia)',
      site: 'National Eye Institute, NIH',
      url: 'https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/nearsightedness-myopia',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'lenses',
      kind: 'read',
      title: 'Thin Lenses',
      site: 'OpenStax',
      url: 'https://openstax.org/books/university-physics-volume-3/pages/2-4-thin-lenses',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: Glasses,
  deep: [
    {
      id: 'eye',
      kind: 'read',
      title: 'The Eye: vision correction',
      site: 'OpenStax',
      url: 'https://openstax.org/books/university-physics-volume-3/pages/2-5-the-eye',
      lang: 'en',
      depth: 3,
    },
  ],
  unknown: [
    {
      id: 'light',
      kind: 'paper',
      title: 'Role of light in eye growth and light as a therapy for myopia control',
      site: 'Frontiers in Ophthalmology, 2026',
      url: 'https://www.frontiersin.org/journals/ophthalmology/articles/10.3389/fopht.2026.1812006/full',
      lang: 'en',
      depth: 5,
    },
  ],
};
export default curious;
