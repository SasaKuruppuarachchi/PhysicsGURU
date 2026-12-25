/**
 * Two curves on the same axes: the usual run and the one with a single change (D94). They differ by
 * dashes and by the shape of their mark, not only by colour.
 */
import { niceStep } from './LineGraph';

export interface Curve {
  /** x rising */
  points: readonly { x: number; y: number }[];
  /** the point that is compared: a highest reading, a balance point … */
  mark?: { x: number; y: number };
}

const W = 340;
const H = 178;
const M = { l: 42, r: 8, t: 26, b: 24 };

const places = (step: number) => Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));
const tick = (v: number, step: number) =>
  (Math.abs(v) < step / 1e6 ? 0 : v).toFixed(places(step)).replace('-', '−');

export function CompareCurves(p: {
  usual: Curve;
  changed: Curve;
  /** the changed curve is drawn up to this x */
  upTo: number;
  xLabel: string;
  yLabel: string;
  label: string;
}) {
  const all = [...p.usual.points, ...p.changed.points];
  const xs = all.map((q) => q.x);
  const ys = all.map((q) => q.y);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  const yStep = niceStep(hi - lo || 1, 4);
  const from = Math.floor(lo / yStep + 1e-9) * yStep;
  const to = Math.ceil((hi + yStep * 0.1) / yStep) * yStep;
  // whole minutes for a time in seconds
  const xStep = x1 - x0 > 100 && p.xLabel.includes('/ s') ? 60 : niceStep(x1 - x0 || 1, 4);
  const x = (v: number) => M.l + ((v - x0) / (x1 - x0 || 1)) * (W - M.l - M.r);
  const y = (v: number) => M.t + (1 - (v - from) / (to - from)) * (H - M.t - M.b);
  const path = (pts: Curve['points']) =>
    pts.map((q, i) => `${i ? 'L' : 'M'}${x(q.x).toFixed(1)} ${y(q.y).toFixed(1)}`).join('');
  const drawn = p.changed.points.filter((q) => q.x <= p.upTo);
  const ticks = (a: number, b: number, step: number) => {
    const out: number[] = [];
    for (let i = Math.ceil(a / step - 1e-9); i * step <= b + step * 1e-6; i++) out.push(i * step);
    return out;
  };
  const u = p.usual.mark;
  const c = p.changed.mark;
  return (
    <svg className="compare" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={p.label}>
      <g className="compare-grid">
        {ticks(from, to, yStep).map((v) => (
          <g key={v}>
            <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} />
            <text x={M.l - 5} y={y(v) + 5} textAnchor="end">
              {tick(v, yStep)}
            </text>
          </g>
        ))}
        {ticks(x0, x1, xStep).map((v) => (
          <text
            key={v}
            x={x(v)}
            y={H - 7}
            textAnchor={x(v) > W - 22 ? 'end' : x(v) < M.l + 6 ? 'start' : 'middle'}
          >
            {tick(v, xStep)}
          </text>
        ))}
        <text x={2} y={12}>
          {p.yLabel}
        </text>
        <text x={W - M.r} y={12} textAnchor="end">
          {p.xLabel} →
        </text>
      </g>
      <path className="compare-usual" d={path(p.usual.points)} />
      {u && <circle className="compare-usual-mark" cx={x(u.x)} cy={y(u.y)} r={4.5} />}
      {drawn.length > 1 && <path className="compare-changed" d={path(drawn)} />}
      {c && c.x <= p.upTo && (
        <rect
          className="compare-changed-mark"
          x={x(c.x) - 4.5}
          y={y(c.y) - 4.5}
          width={9}
          height={9}
        />
      )}
    </svg>
  );
}
