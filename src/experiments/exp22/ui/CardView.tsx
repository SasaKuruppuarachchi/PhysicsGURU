/**
 * The card of the rough focal length, seen from the front: the lens's picture of a far window,
 * upside down and turned left to right, sharp only when the card is at the focus (the blur grows
 * with the card's distance from it, from the simulation). SVG with no words.
 */
import { useId } from 'react';
import { useRun } from '../run';
import { useExpT } from '../i18n';
import { useGame } from '../game';
import { ReadZooms } from './ReadZooms';
import { cardDefocus } from '../view';

const W = 300;
const H = 200;

export function CardView() {
  const et = useExpT();
  const id = useId().replace(/:/g, '');
  useRun((s) => s.ver);
  const card = useRun((s) => s.card);
  const reading = useGame((s) => s.reading);
  const bench = useRun.getState().bench;
  if (card === null) return null;
  if (reading) return <ReadZooms q={reading.q} />;
  const blur = Math.min(14, cardDefocus(bench, card) * 3.2);
  return (
    <div className="eye-view" data-testid="card-view">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={et('card.aria')} className="eye-svg">
        <defs>
          <filter id={`b${id}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={blur} />
          </filter>
        </defs>
        <rect x={0} y={0} width={W} height={H} fill="#ffffff" stroke="#c7c2b5" strokeWidth={4} />
        {/* the window inverted: its sun (top left) lands bottom right */}
        <g filter={`url(#b${id})`} transform={`rotate(180 ${W / 2} ${H / 2})`}>
          <rect x={95} y={45} width={110} height={110} fill="#9fd0f0" />
          <rect x={95} y={120} width={110} height={35} fill="#5aa05a" />
          <circle cx={120} cy={70} r={12} fill="#f3c23a" />
          <rect x={146} y={45} width={8} height={110} fill="#6b4a2b" />
          <rect x={95} y={96} width={110} height={8} fill="#6b4a2b" />
          <rect
            x={95}
            y={45}
            width={110}
            height={110}
            fill="none"
            stroke="#6b4a2b"
            strokeWidth={8}
          />
        </g>
      </svg>
    </div>
  );
}
