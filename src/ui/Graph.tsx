/**
 * Small SVG scatter graph with tappable points, an optional fitted line and markers. Coordinates
 * are in CSS pixels (viewBox = measured size), so hit radii and strokes stay the same on every
 * screen. Marks differ by shape as well as colour (Okabe–Ito palette), never by colour alone.
 */
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';

export interface GraphPoint {
  x: number;
  y: number;
  mark?: 'max' | 'line';
}

export interface GraphProps {
  points: readonly GraphPoint[];
  xLabel: string;
  yLabel: string;
  /** line y = slope·x + intercept, drawn from x = 0 to xEnd */
  line?: { slope: number; intercept: number; xEnd: number } | null;
  /** labelled horizontal guide (θ₁) */
  hLine?: { y: number; label?: string } | null;
  /** labelled marker on the y axis (θ₂) */
  yMarker?: { y: number; label?: string } | null;
  onTap?: (index: number) => void;
  ariaLabel: string;
  /** x tick spacing (data units) */
  xStep?: number;
}

const C = {
  point: '#0072B2',
  max: '#E69F00',
  line: '#D55E00',
  fit: '#009E73',
  grid: '#dfe5ea',
  axis: '#33414f',
};
const M = { l: 46, r: 12, t: 26, b: 38 };
const HIT_PX = 28;

function niceStep(range: number, target: number): number {
  const raw = range / Math.max(1, target);
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}

export function Graph(props: GraphProps) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 360, h: 260 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (!e) return;
      const { width, height } = e.contentRect;
      if (width > 0 && height > 0) setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { points, line, hLine, yMarker } = props;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  if (line) ys.push(line.intercept);
  if (yMarker) ys.push(yMarker.y);
  const xMax = Math.max(60, ...xs);
  let yMin = Math.min(...ys);
  let yMax = Math.max(...ys);
  if (!Number.isFinite(yMin)) [yMin, yMax] = [20, 30];
  const pad = Math.max(0.3, (yMax - yMin) * 0.08);
  yMin -= pad;
  yMax += pad;
  const yStep = niceStep(yMax - yMin, 6);
  yMin = Math.floor(yMin / yStep) * yStep;
  yMax = Math.ceil(yMax / yStep) * yStep;
  const xStep = props.xStep ?? niceStep(xMax, 6);
  const xEnd = Math.ceil(xMax / xStep) * xStep;

  const W = size.w - M.l - M.r;
  const H = size.h - M.t - M.b;
  const sx = (x: number) => M.l + (x / xEnd) * W;
  const sy = (y: number) => M.t + (1 - (y - yMin) / (yMax - yMin)) * H;

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    if (!props.onTap) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    let best = -1;
    let bestD = HIT_PX * HIT_PX;
    points.forEach((p, i) => {
      const d = (sx(p.x) - px) ** 2 + (sy(p.y) - py) ** 2;
      if (d <= bestD) [best, bestD] = [i, d];
    });
    if (best >= 0) props.onTap(best);
  };

  const xTicks: number[] = [];
  for (let x = 0; x <= xEnd + 1e-9; x += xStep) xTicks.push(x);
  const yTicks: number[] = [];
  for (let y = yMin; y <= yMax + 1e-9; y += yStep) yTicks.push(Math.round(y * 1000) / 1000);
  const decimals = yStep < 1 ? (yStep < 0.1 ? 2 : 1) : 0;

  return (
    <svg
      ref={ref}
      className="graph"
      viewBox={`0 0 ${size.w} ${size.h}`}
      role="img"
      aria-label={props.ariaLabel}
      onPointerDown={onDown}
      data-testid="graph"
    >
      {xTicks.map((x) => (
        <g key={'x' + x}>
          <line x1={sx(x)} x2={sx(x)} y1={M.t} y2={M.t + H} stroke={C.grid} />
          <text x={sx(x)} y={M.t + H + 16} textAnchor="middle" className="tick">
            {x}
          </text>
        </g>
      ))}
      {yTicks.map((y) => (
        <g key={'y' + y}>
          <line x1={M.l} x2={M.l + W} y1={sy(y)} y2={sy(y)} stroke={C.grid} />
          <text x={M.l - 6} y={sy(y) + 4} textAnchor="end" className="tick">
            {y.toFixed(decimals)}
          </text>
        </g>
      ))}
      <line x1={M.l} x2={M.l} y1={M.t} y2={M.t + H} stroke={C.axis} strokeWidth={1.5} />
      <line x1={M.l} x2={M.l + W} y1={M.t + H} y2={M.t + H} stroke={C.axis} strokeWidth={1.5} />
      <text x={M.l + W} y={size.h - 4} textAnchor="end" className="axis-label">
        {props.xLabel}
      </text>
      <text x={6} y={15} className="axis-label">
        {props.yLabel}
      </text>

      {hLine && (
        <g>
          <line
            x1={M.l}
            x2={M.l + W}
            y1={sy(hLine.y)}
            y2={sy(hLine.y)}
            stroke={C.max}
            strokeDasharray="2 4"
            strokeWidth={2}
          />
          {hLine.label && (
            <text x={M.l + W - 4} y={sy(hLine.y) - 6} textAnchor="end" className="mark-label">
              {hLine.label}
            </text>
          )}
        </g>
      )}
      {line && (
        <line
          x1={sx(0)}
          x2={sx(line.xEnd)}
          y1={sy(line.intercept)}
          y2={sy(line.slope * line.xEnd + line.intercept)}
          stroke={C.fit}
          strokeWidth={2.5}
          strokeDasharray="8 5"
          data-testid="fit-line"
        />
      )}
      {yMarker && (
        <g>
          <path
            d={`M ${sx(0)} ${sy(yMarker.y) - 7} l 7 7 l -7 7 l -7 -7 z`}
            fill={C.fit}
            stroke="#fff"
          />
          {yMarker.label && (
            <text x={sx(0) + 10} y={sy(yMarker.y) + 18} className="mark-label">
              {yMarker.label}
            </text>
          )}
        </g>
      )}

      {points.map((p, i) => {
        const x = sx(p.x);
        const y = sy(p.y);
        if (p.mark === 'max')
          return (
            <path
              key={i}
              d={`M ${x} ${y - 8} l 8 13 l -16 0 z`}
              fill={C.max}
              stroke={C.axis}
              data-mark="max"
            />
          );
        if (p.mark === 'line')
          return (
            <rect
              key={i}
              x={x - 5.5}
              y={y - 5.5}
              width={11}
              height={11}
              fill={C.line}
              stroke={C.axis}
              data-mark="line"
            />
          );
        return (
          <circle key={i} cx={x} cy={y} r={4.5} fill="#fff" stroke={C.point} strokeWidth={2} />
        );
      })}
    </svg>
  );
}
