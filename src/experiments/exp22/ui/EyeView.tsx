/**
 * The view along the bench from the student's eye (as in the sheet's figure 22.(i).2): the lens's
 * outline with the image of the object pin seen through it, the search pin in front, or with the
 * mirror method the mirror over the upper half with pin B's image in it. Below it the eye's
 * sideways slider and its distance. Every position comes from eyeScene() (the simulation), so the
 * tips move apart as the eye moves unless they are at the same place: parallax is seen, not told.
 * SVG with no words; the labels are HTML.
 */
import { useId } from 'react';
import { useRun } from '../run';
import { useExpT } from '../i18n';
import { useGame } from '../game';
import { ReadZooms } from './ReadZooms';
import { eyeScene, type PinView } from '../view';
import { setEyeBack, setEyeSide } from '../actions';
import { RepeatButton } from '../../../ui/RepeatButton';
import { PIN_COLORS } from '../../../apparatus/OpticalBench';

const W = 320;
const H = 220;
const CX = W / 2;
const CY = H / 2;
/** px per radian of the eye's view */
const K = 5200;

/** A pin's shaft from its tip (at the axis), with its coloured tip end. */
function Pin({ p, tip }: { p: PinView; tip: string }) {
  const x = CX + K * p.x;
  const w = Math.max(2, K * p.w);
  const len = K * p.len;
  const tipLen = Math.min(len, Math.max(6, len * 0.14));
  const y0 = p.up ? CY - len : CY;
  const ty = p.up ? CY - tipLen : CY;
  return (
    <g>
      <rect x={x - w / 2} y={y0} width={w} height={len} fill="#59636e" />
      <rect x={x - w / 2} y={ty} width={w} height={tipLen} fill={tip} />
    </g>
  );
}

export function EyeView() {
  const et = useExpT();
  const id = useId().replace(/:/g, '');
  useRun((s) => s.ver);
  const swung = useRun((s) => s.swung);
  const reading = useGame((s) => s.reading);
  const bench = useRun.getState().bench;
  const raw = eyeScene(bench);
  // the eye keeps looking at the pin it matches (the search pin or B's image): the view turns
  // with it, so only the parallax and the lens's rim move as the eye swings
  const fx = raw.search?.x ?? raw.imageOfB?.x ?? raw.image?.x ?? 0;
  const sh = <T extends { x: number }>(p: T | null): T | null => (p ? { ...p, x: p.x - fx } : null);
  const v = {
    ...raw,
    lens: { ...raw.lens, x: raw.lens.x - fx },
    image: sh(raw.image),
    search: sh(raw.search),
    imageOfB: sh(raw.imageOfB),
    mirror: raw.mirror && { ...raw.mirror, x1: raw.mirror.x1 - fx, x2: raw.mirror.x2 - fx },
  };
  const lens = { x: CX + K * v.lens.x, r: K * v.lens.r };
  const blur = Math.min(6, v.blurNear / 3);
  const mirror = v.mirror;
  const side = bench.state.eyeSide;
  if (reading) return <ReadZooms q={reading.q} />;
  return (
    <div className="eye-view" data-testid="eye-view">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={et('eye.aria')} className="eye-svg">
        <defs>
          <clipPath id={`lens${id}`}>
            <circle cx={lens.x} cy={CY} r={lens.r} />
          </clipPath>
          <clipPath id={`low${id}`}>
            <rect x={0} y={CY} width={W} height={H - CY} />
          </clipPath>
          {mirror && (
            <clipPath id={`mir${id}`}>
              <rect
                x={CX + K * mirror.x1}
                y={CY - K * mirror.h}
                width={K * (mirror.x2 - mirror.x1)}
                height={K * mirror.h}
              />
            </clipPath>
          )}
          <filter id={`blur${id}`}>
            <feGaussianBlur stdDeviation={blur} />
          </filter>
        </defs>
        <rect x={0} y={0} width={W} height={H} fill="#e9e4d8" />
        <circle cx={lens.x} cy={CY} r={lens.r} fill="#f7fbff" stroke="#33414f" strokeWidth={2} />
        <line x1={lens.x - lens.r} x2={lens.x + lens.r} y1={CY} y2={CY} stroke="#b9c3cc" />
        {v.image && (
          <g clipPath={`url(#lens${id})`}>
            <g clipPath={mirror ? `url(#low${id})` : undefined}>
              <Pin p={v.image} tip={PIN_COLORS.object} />
            </g>
          </g>
        )}
        {mirror && (
          <g>
            <rect
              x={CX + K * mirror.x1}
              y={CY - K * mirror.h}
              width={K * (mirror.x2 - mirror.x1)}
              height={K * mirror.h}
              fill="#d7e6ee"
              stroke="#33414f"
              strokeWidth={2}
            />
            {v.imageOfB && (
              <g clipPath={`url(#mir${id})`} filter={blur > 0 ? `url(#blur${id})` : undefined}>
                <Pin p={v.imageOfB} tip={PIN_COLORS.search} />
              </g>
            )}
          </g>
        )}
        {v.search && (
          <g filter={blur > 0 ? `url(#blur${id})` : undefined}>
            <Pin p={v.search} tip={PIN_COLORS.search} />
          </g>
        )}
      </svg>
      <div className="eye-controls">
        <span className="eye-mark" aria-hidden="true">
          {swung.left ? '✓' : '◀'}
        </span>
        <input
          type="range"
          className="bench-range"
          min={-1}
          max={1}
          step={0.02}
          value={side}
          data-testid="eye-side"
          aria-label={et('eye.side')}
          onChange={(e) => setEyeSide(Number(e.currentTarget.value))}
        />
        <span className="eye-mark" aria-hidden="true">
          {swung.right ? '✓' : '▶'}
        </span>
      </div>
      <div className="eye-controls">
        <span>
          {et(bench.state.mirror !== null ? 'eye.back.pinB' : 'eye.back.search', {
            d: bench.state.eyeBack,
          })}
        </span>
        <RepeatButton
          className="icon"
          label={et('eye.nearer')}
          testId="eye-nearer"
          onStep={() => setEyeBack(bench.state.eyeBack - 2)}
        >
          −
        </RepeatButton>
        <RepeatButton
          className="icon"
          label={et('eye.further')}
          testId="eye-further"
          onStep={() => setEyeBack(bench.state.eyeBack + 2)}
        >
          +
        </RepeatButton>
      </div>
    </div>
  );
}
