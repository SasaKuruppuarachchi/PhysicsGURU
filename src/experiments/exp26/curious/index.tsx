/** "Still curious?" for Experiment 26 (src/engine/curious.ts, D94). Links checked 2026-12-25. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf26';
import { useExpT } from '../i18n';
import { Beach, Body, Radiator, SandSilo } from './art';
import { MolePattern } from './MolePattern';

const curious: Curious = {
  id: 'exp26',
  prefix: 'curious',
  useExpT,
  Hero: Beach,
  around: [
    { id: 'radiator', Art: Radiator },
    { id: 'silo', Art: SandSilo },
    { id: 'body', Art: Body },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'balloon',
      kind: 'video',
      title: 'Feel the Heat Capacity',
      site: 'Paleontological Research Institution',
      url: 'https://www.youtube.com/watch?v=JNC8udx98BM',
      lang: 'en',
      minutes: 3,
      depth: 1,
    },
    {
      id: 'sandBattery',
      kind: 'video',
      title: 'What Is a Sand Battery?',
      site: 'Polar Night Energy',
      url: 'https://www.youtube.com/watch?v=bZ9TyJ1bQ3Y',
      lang: 'en',
      minutes: 3,
      depth: 1,
    },
    {
      id: 'phet',
      kind: 'play',
      title: 'Energy Forms and Changes',
      site: 'PhET, University of Colorado',
      url: 'https://phet.colorado.edu/en/simulations/energy-forms-and-changes',
      lang: 'en',
      depth: 2,
    },
  ],
  read: [
    {
      id: 'usgs',
      kind: 'read',
      title: 'Specific Heat Capacity and Water',
      site: 'U.S. Geological Survey',
      url: 'https://www.usgs.gov/water-science-school/science/specific-heat-capacity-and-water',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'seaBreeze',
      kind: 'read',
      title: 'The Sea Breeze',
      site: 'NOAA',
      url: 'https://www.noaa.gov/jetstream/ocean/sea-breeze',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'Heat Transfer, Specific Heat, and Calorimetry',
      site: 'OpenStax',
      url: 'https://openstax.org/books/university-physics-volume-2/pages/1-4-heat-transfer-specific-heat-and-calorimetry',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: MolePattern,
  deep: [
    {
      id: 'dulong',
      kind: 'read',
      title: 'Law of Dulong and Petit',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/thermo/dulong.html',
      lang: 'en',
      depth: 4,
    },
    {
      id: 'pnas',
      kind: 'paper',
      title:
        'Enhancement and maximum in the isobaric specific-heat capacity measurements of deeply supercooled water using ultrafast calorimetry',
      site: 'PNAS, 2021',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8017957/',
      lang: 'en',
      depth: 5,
    },
  ],
  unknown: [
    {
      id: 'critical',
      kind: 'read',
      title: 'Experimental Discovery of a New Critical Point in Water',
      site: 'Stockholm University, 2026',
      url: 'https://www.su.se/english/divisions/department-of-physics/news/articles/2026-03-27-experimental-discovery-of-a-new-critical-point-in-water',
      lang: 'en',
      depth: 4,
    },
  ],
};
export default curious;
