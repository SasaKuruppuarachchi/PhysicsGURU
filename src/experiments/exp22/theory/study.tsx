/** Sheets 22(i) and 22(ii) told slowly (D78): rays, image, no parallax, distances, f. */
import { AXIS_H } from '../../../apparatus/OpticalBench';
import { view, type Study } from '../../../engine/study';
import type { Variant } from '../content';
import { FOV } from '../scene/cameras';
import { useExpT } from '../i18n';
import { film } from './words';
import { B_CM, imageOf, LENS_CM, MIRROR_CM, OPTICS } from './story';

const LAW = '{1|v} − {1|u} = {1|f}';
const MEET = view([-0.17, AXIS_H - 0.02, 0], [-0.75, 0.5, 0.9], 0.34, 0.3);
const cm = (x: number) => String(Math.round(x * 10) / 10).replace('-', '−');

export function study(v: Variant): Study {
  const real = v === 'i';
  const { u, f } = OPTICS[v];
  const img = imageOf(v);
  const y = MIRROR_CM - B_CM;
  const x = LENS_CM - MIRROR_CM;
  return {
    id: `exp22${v}`,
    film: film(v),
    fov: FOV,
    prefix: `study.${v}`,
    useExpT,
    vars: { u: cm(u), v: cm(img.v), f: cm(f), fs: cm(Math.abs(f)), y: cm(y), x: cm(x) },
    parts: [
      {
        steps: [
          { scene: [0.6, 1.5], tags: ['object'] },
          { scene: [1.5, 3.2] },
          real
            ? // the lens and the place where the rays meet in one picture
              { scene: [3.5, 5.2], cam: MEET }
            : { scene: [3.5, 5.1] },
        ],
      },
      {
        steps: [
          { scene: real ? [5, 5.8] : [5.2, 6.3] },
          { scene: real ? [5.8, 6.3] : [6.3, 6.6], tags: ['image'] },
          { scene: real ? [6.3, 6.6] : [6.6, 6.9], tags: ['image'] },
        ],
        check: { right: real ? 1 : 2, of: 2 },
      },
      {
        steps: [
          { scene: [6.6, 7.8] },
          { scene: [8, 9.8] },
          { scene: [9.9, 10.9] },
          { scene: [10.9, 12.3] },
        ],
        check: { right: 1, of: 2 },
      },
      real
        ? {
            steps: [
              { scene: [13.4, 13.7], tags: ['u', 'v'], eq: '[u], [v]' },
              { scene: [13.7, 14.1], tags: ['u', 'v'], eq: `u = ${cm(u)} , v = [${cm(img.v)}]` },
              { scene: [14.1, 14.6], tags: ['u', 'v'], eq: LAW },
            ],
            check: { right: 2, of: 2 },
          }
        : {
            steps: [
              { scene: [13.4, 13.7], tags: ['u'], eq: '[u]' },
              {
                scene: [13.7, 14.1],
                tags: ['u', 'v'],
                eq: `v = y − x = ${cm(y)} − ${cm(x)} = [${cm(img.v)}]`,
              },
              { scene: [14.1, 14.6], tags: ['u', 'v'], eq: LAW },
            ],
          },
      {
        steps: [
          {
            scene: [14.6, 15.2],
            tags: ['u', 'v'],
            eq: real
              ? `−{1|${cm(-img.v)}} − {1|${cm(u)}} = {1|[f]}`
              : `{1|${cm(img.v)}} − {1|${cm(u)}} = {1|[f]}`,
          },
          { scene: [15.2, 15.8], tags: ['u', 'v'], eq: '{1|v} = {1|u} + [{1|f}]' },
          { scene: [15.8, 16.6], tags: ['u', 'v'], eq: LAW },
        ],
      },
    ],
  };
}
