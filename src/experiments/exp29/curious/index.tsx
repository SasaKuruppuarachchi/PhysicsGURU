/** "Still curious?" for Experiment 29 (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf29';
import { useExpT } from '../i18n';
import { BoilingPot, ClayJug, Cyclone, Steamer } from './art';
import { CountBonds } from './CountBonds';

const curious: Curious = {
  id: 'exp29',
  prefix: 'curious',
  useExpT,
  Hero: BoilingPot,
  around: [
    { id: 'jug', Art: ClayJug },
    { id: 'steamer', Art: Steamer },
    { id: 'cyclone', Art: Cyclone },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'nasa',
      kind: 'video',
      title: 'Exploring Energy: Hurricanes',
      site: 'NASA Goddard',
      url: 'https://www.youtube.com/watch?v=BRsrDZARTHg',
      lang: 'en',
      minutes: 3,
      depth: 1,
    },
    {
      id: 'khan',
      kind: 'video',
      title: 'Evaporation and its cooling effect',
      site: 'Khan Academy India',
      url: 'https://www.youtube.com/watch?v=RtzzCrfZAL8',
      lang: 'en',
      minutes: 4,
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
      id: 'usgs',
      kind: 'read',
      title: 'Evaporation and the Water Cycle',
      site: 'U.S. Geological Survey',
      url: 'https://www.usgs.gov/water-science-school/science/evaporation-and-water-cycle',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'noaa',
      kind: 'read',
      title: 'How do hurricanes form?',
      site: 'NOAA',
      url: 'https://oceanservice.noaa.gov/facts/how-hurricanes-form.html',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'Phase Change and Latent Heat',
      site: 'OpenStax',
      url: 'https://openstax.org/books/college-physics-2e/pages/14-3-phase-change-and-latent-heat',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: CountBonds,
  deep: [
    {
      id: 'hyper',
      kind: 'read',
      title: 'Energy Involved in the Phase Changes of Water',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/thermo/phase.html',
      lang: 'en',
      depth: 4,
    },
    {
      id: 'chaplin',
      kind: 'paper',
      title: "Water's Hydrogen Bond Strength",
      site: 'Martin Chaplin, arXiv, 2007',
      url: 'https://arxiv.org/abs/0706.1355',
      lang: 'en',
      depth: 5,
    },
  ],
  unknown: [
    {
      id: 'mit',
      kind: 'read',
      title: 'How light can vaporize water without the need for heat',
      site: 'MIT News, 2024',
      url: 'https://news.mit.edu/2024/how-light-can-vaporize-water-without-heat-0423',
      lang: 'en',
      depth: 3,
    },
    {
      id: 'mainz',
      kind: 'read',
      title:
        'Scientists Blasted Water With Light 10 Billion Times Brighter Than Sunlight. It Still Didn’t Evaporate Faster.',
      site: 'ScienceAlert, 2026',
      url: 'https://www.sciencealert.com/scientists-blasted-water-with-light-10-billion-times-brighter-than-sunlight-it-still-didnt-evaporate-faster',
      lang: 'en',
      depth: 3,
    },
  ],
};
export default curious;
