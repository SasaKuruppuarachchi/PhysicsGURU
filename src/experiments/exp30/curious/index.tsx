/** "Still curious?" for Experiment 30 (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf30';
import { useExpT } from '../i18n';
import { ColdBottle, DampHeat, FlatClouds, Spectacles } from './art';
import { CloudHeight } from './CloudHeight';

const curious: Curious = {
  id: 'exp30',
  prefix: 'curious',
  useExpT,
  Hero: ColdBottle,
  around: [
    { id: 'damp', Art: DampHeat },
    { id: 'glasses', Art: Spectacles },
    { id: 'clouds', Art: FlatClouds },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'metoffice',
      kind: 'video',
      title: 'How do clouds form?',
      site: 'Met Office (UK)',
      url: 'https://www.youtube.com/watch?v=q87Ekar3emA',
      lang: 'en',
      minutes: 2,
      depth: 1,
    },
    {
      id: 'nws',
      kind: 'video',
      title: 'Relative Humidity vs Dewpoint',
      site: 'U.S. National Weather Service, Chicago',
      url: 'https://www.youtube.com/watch?v=OiejHVHrdOo',
      lang: 'en',
      minutes: 3,
      depth: 2,
    },
  ],
  read: [
    {
      id: 'usgs',
      kind: 'read',
      title: 'Condensation and the Water Cycle',
      site: 'U.S. Geological Survey',
      url: 'https://www.usgs.gov/water-science-school/science/condensation-and-water-cycle',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'dewVsRh',
      kind: 'read',
      title: 'Dew Point vs. Humidity',
      site: 'U.S. National Weather Service',
      url: 'https://www.weather.gov/arx/why_dewpoint_vs_humidity',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'Humidity, Evaporation, and Boiling',
      site: 'OpenStax',
      url: 'https://openstax.org/books/college-physics-2e/pages/13-6-humidity-evaporation-and-boiling',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: CloudHeight,
  deep: [
    {
      id: 'ubc',
      kind: 'read',
      title: 'Estimating Cloud Height',
      site: 'University of British Columbia',
      url: 'https://www.eoas.ubc.ca/courses/atsc113/flying/met_concepts/01-met_concepts/01d-ceilings/zlcl.html',
      lang: 'en',
      depth: 4,
    },
    {
      id: 'heat',
      kind: 'paper',
      title:
        'Evaluating the 35°C wet-bulb temperature adaptability threshold for young, healthy subjects (PSU HEAT Project)',
      site: 'Journal of Applied Physiology, 2022',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8799385/',
      lang: 'en',
      depth: 5,
    },
  ],
  unknown: [
    {
      id: 'earthcare',
      kind: 'read',
      title: 'EarthCARE lifts the clouds on climate models',
      site: 'European Space Agency, 2025',
      url: 'https://www.esa.int/articles/about-us/directorates/earth-observation-programmes/futureeo/earthcare/earthcare-lifts-the-clouds-on-climate-models',
      lang: 'en',
      depth: 4,
    },
  ],
};
export default curious;
