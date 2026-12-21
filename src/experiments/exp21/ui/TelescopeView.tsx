/**
 * What the eye sees through the telescope's eyepiece (SVG laid on the eyepiece of
 * the 3D telescope, see src/ui/eyepiece.ts; no words): the
 * cross-wires, and either a bright wall (focusing the eyepiece), a distant tree and house seen
 * upside down (focusing the telescope for parallel light), or the yellow slit images in the dark.
 * Blur comes from the simulation's focus; the slit image's width from the slit. Magnified, the
 * field is 8 times smaller, for setting the vertical cross-wire on an image to the minute.
 */
import { SPECTRO_PARAMS as P } from '../../../sim/spectroParams';
import { wrap180 } from '../../../sim/spectroCalc';
import type { ImageKind } from '../../../sim/spectrometer';
import { eyepiece } from '../../../ui/eyepiece';
import { imageFor } from '../actions';
import { useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';

const R = 92;
/** the radius it is drawn with; the scene scales it onto the eyepiece's rim */
export const TELESCOPE_VIEW_R = R;
const MAG = 8;

export type ViewMode = 'wall' | 'distant' | 'slit';

function Blur({ id, px }: { id: string; px: number }) {
  return (
    <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation={px} />
    </filter>
  );
}

/** A tree and a house far away, drawn the right way up (the view turns them over). */
function DistantScene() {
  return (
    <g>
      <rect x={-R} y={-R} width={2 * R} height={R + 20} fill="#9fd0f0" />
      <rect x={-R} y={20} width={2 * R} height={R} fill="#7fae62" />
      <rect x={-44} y={-6} width={36} height={26} fill="#e8d6b0" />
      <polygon points="-48,-6 -26,-26 -4,-6" fill="#b2533e" />
      <rect x={-32} y={6} width={9} height={14} fill="#6d4c33" />
      <rect x={28} y={-8} width={7} height={30} fill="#6d4c33" />
      <circle cx={31} cy={-22} r={20} fill="#3f7d3a" />
      <circle cx={18} cy={-12} r={12} fill="#4b8d44" />
      <circle cx={44} cy={-12} r={12} fill="#4b8d44" />
    </g>
  );
}

/** Blur that never stops changing: steep near focus, easing off far from it (no dead zone). */
const soft = (perMm: number, mm: number, max = 9) => max * (1 - Math.exp((-perMm * mm) / max));

/** The image the open step looks for (the hint arrow points at it, not at the nearest). */
function wanted(): ImageKind[] {
  const g = useGame.getState();
  const found = useRun.getState().found;
  switch (g.stage) {
    case 'collimator':
      return ['direct'];
    case 'level': {
      const left = (['reflectAB', 'reflectAC'] as const).filter((k) => !found[k]);
      return left.length > 0 ? [...left] : ['reflectAB', 'reflectAC'];
    }
    case 'mindev':
      return ['refracted'];
    case 'readQ':
      return [imageFor('Q')];
    case 'readP':
      return [imageFor('P')];
    default:
      return [];
  }
}

export function TelescopeView({ mode }: { mode: ViewMode }) {
  const et = useExpT();
  useRun((s) => s.ver);
  const b = useRun((s) => s.spectro);
  const magnify = useRun((s) => s.magnify);
  const practice = useGame((s) => s.mode === 'practice');
  const s = b.state;
  const scale = (R / P.fieldDeg) * (magnify && mode === 'slit' ? MAG : 1);
  const wireBlur = soft(4, b.crosswireBlur());
  const imgBlur = soft(3.2, b.slitBlur() + b.crosswireBlur());
  const farBlur = soft(2.2, b.distantBlur() + b.crosswireBlur());
  const seen = mode === 'slit' ? b.seen() : [];
  // the slit's angular width w/f, in px; brighter as it opens
  const wDeg = ((s.slit / P.collimatorFocalMm) * 180) / Math.PI;
  const wPx = Math.max(2.4, wDeg * scale);
  const glow = Math.min(1, 0.3 + s.slit * 3.5);
  const hPx = P.slitHalfHeightDeg * scale;
  // practice, the wanted image not in view: an arrow towards the nearest of those wanted (the
  // telescope cannot pass the collimator at 180°, so the way is the difference of the angles)
  let hint: 'left' | 'right' | null = null;
  const want = wanted();
  if (practice && mode === 'slit' && !magnify && !seen.some((i) => want.includes(i.kind))) {
    const ims = b.images().filter((i) => want.length === 0 || want.includes(i.kind));
    if (ims.length > 0) {
      const off = ims
        .map((i) => wrap180(i.at) - wrap180(s.telescope))
        .sort((a, c) => Math.abs(a) - Math.abs(c))[0]!;
      hint = off > 0 ? 'left' : 'right';
    }
  }
  const bg = mode === 'wall' ? '#f4f1e8' : mode === 'distant' ? '#9fd0f0' : '#07090c';
  const wire = mode === 'slit' ? '#d9dde2' : '#1b1f24';
  return (
    <div
      className="telescope-view"
      data-testid="telescope-view"
      ref={(e) => {
        eyepiece.el = e;
      }}
    >
      <svg
        width={2 * R}
        height={2 * R}
        viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`}
        role="img"
        aria-label={et(`view.aria.${mode}`)}
      >
        <defs>
          <clipPath id="tv-clip">
            <circle r={R - 1} />
          </clipPath>
          <Blur id="tv-wire" px={wireBlur} />
          <Blur id="tv-img" px={imgBlur} />
          <Blur id="tv-far" px={farBlur} />
        </defs>
        <g clipPath="url(#tv-clip)">
          <rect x={-R} y={-R} width={2 * R} height={2 * R} fill={bg} />
          {mode === 'distant' && (
            <g filter="url(#tv-far)" transform="rotate(180)">
              <DistantScene />
            </g>
          )}
          {/* the wires first: a slit image set on the vertical wire stays visible, the wire
              showing above and below it */}
          <g filter="url(#tv-wire)" stroke={wire} strokeWidth={1.4}>
            <line x1={-R} x2={R} y1={0} y2={0} />
            <line x1={0} x2={0} y1={-R} y2={R} />
          </g>
          {seen.map((im) => (
            <rect
              key={im.kind}
              data-testid={`image-${im.kind}`}
              x={im.x * scale - wPx / 2}
              y={-im.y * scale - hPx}
              width={wPx}
              height={2 * hPx}
              fill="#ffd23c"
              opacity={glow}
              filter="url(#tv-img)"
            />
          ))}
        </g>
        <circle r={R - 1} fill="none" stroke="#2b3440" strokeWidth={3} />
        {hint && (
          <text
            x={hint === 'left' ? -R + 18 : R - 18}
            y={6}
            textAnchor="middle"
            fontSize={22}
            fill="#ffd23c"
            data-testid="view-hint"
          >
            {hint === 'left' ? '◀' : '▶'}
          </text>
        )}
      </svg>
    </div>
  );
}
