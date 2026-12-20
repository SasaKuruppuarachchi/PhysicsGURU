/**
 * Straight-line graph from the origin: plotted points, the student's line through two draggable
 * handles (P₁, P₂), and optionally the best line for comparison. Coordinates in CSS pixels
 * (viewBox = measured size), so hit radii stay the same on every screen. Handles snap to a fiftieth of
 * a tick, so the snap never limits how well the line can be drawn. Marks differ by shape as well as colour.
 */
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { XY } from '../sim/linefit';

export interface LineGraphProps {
  points: readonly XY[];
  xLabel: string;
  yLabel: string;
  /** the student's two handles (null = no line yet) */
  handles: readonly [XY, XY] | null;
  onHandles?: (h: [XY, XY]) => void;
  /** dashed best line y = G x + C, shown for comparison */
  best?: { G: number; C: number } | null;
  ariaLabel: string;
  /** names of the handles, e.g. P₁, P₂ (symbols) */
  handleNames?: readonly [string, string];
  /** the axes reach at least this far (e.g. so a falling line meets both axes) */
  extent?: XY;
  /** the y axis starts here instead of 0 (a false origin, for points far from y = 0) */
  yFrom?: number;
}

const C = {
  point: '#0072B2',
  line: '#D55E00',
  best: '#009E73',
  grid: '#dfe5ea',
  minor: '#eef2f5',
  axis: '#33414f',
};
const M = { l: 56, r: 14, t: 24, b: 40 };
const HIT_PX = 26;

export function niceStep(range: number, target: number): number {
  const raw = range / Math.max(1, target);
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}

/**
 * Axis ends and steps for these points (x from the origin, y from `yFrom`), reaching at least
 * `extent`.
 */
export function axesFor(points: readonly XY[], extent?: XY, yFrom = 0) {
  const xMax = Math.max(1e-9, extent?.x ?? 0, ...points.map((p) => p.x)) * 1.12;
  const ySpan = Math.max(1e-9, (extent?.y ?? 0) - yFrom, ...points.map((p) => p.y - yFrom)) * 1.12;
  const xStep = niceStep(xMax, 5);
  const yStep = niceStep(ySpan, 6);
  const yStart = Math.floor(yFrom / yStep + 1e-9) * yStep;
  return {
    xStep,
    yStep,
    xEnd: Math.ceil(xMax / xStep) * xStep,
    yStart,
    yEnd: yStart + Math.ceil((ySpan + yFrom - yStart) / yStep) * yStep,
  };
}

const decimalsOf = (step: number) => Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));

/** Snap a value to a fiftieth of the tick step (finer than a finger can place it). */
export function snapTo(v: number, step: number): number {
  const s = step / 50;
  return Number((Math.round(v / s) * s).toFixed(decimalsOf(s)));
}

export function LineGraph(props: LineGraphProps) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 360, h: 300 });
  const drag = useRef<0 | 1 | null>(null);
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

  const { points, handles, best } = props;
  const ax = axesFor(points, props.extent, props.yFrom);
  const yLen = ax.yEnd - ax.yStart;
  const W = size.w - M.l - M.r;
  const H = size.h - M.t - M.b;
  const sx = (x: number) => M.l + (x / ax.xEnd) * W;
  const sy = (y: number) => M.t + (1 - (y - ax.yStart) / yLen) * H;
  const fromPx = (px: number, py: number): XY => ({
    x: snapTo(Math.min(ax.xEnd, Math.max(0, ((px - M.l) / W) * ax.xEnd)), ax.xStep),
    y: snapTo(
      Math.min(ax.yEnd, Math.max(ax.yStart, ax.yStart + (1 - (py - M.t) / H) * yLen)),
      ax.yStep,
    ),
  });
  const local = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    if (!handles || !props.onHandles) return;
    const [px, py] = local(e);
    let best: 0 | 1 | null = null;
    let bestD = HIT_PX * HIT_PX;
    handles.forEach((h, i) => {
      const d = (sx(h.x) - px) ** 2 + (sy(h.y) - py) ** 2;
      if (d <= bestD) [best, bestD] = [i as 0 | 1, d];
    });
    if (best === null) return;
    drag.current = best;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (drag.current === null || !handles || !props.onHandles) return;
    const [px, py] = local(e);
    const p = fromPx(px, py);
    const next: [XY, XY] = [handles[0], handles[1]];
    next[drag.current] = p;
    props.onHandles(next);
  };
  const onUp = () => {
    drag.current = null;
  };

  const xTicks: number[] = [];
  for (let i = 0; i * ax.xStep <= ax.xEnd + 1e-12; i++) xTicks.push(i * ax.xStep);
  const yTicks: number[] = [];
  for (let i = 0; ax.yStart + i * ax.yStep <= ax.yEnd + 1e-9; i++)
    yTicks.push(ax.yStart + i * ax.yStep);
  const minorX: number[] = [];
  for (let i = 0; (i * ax.xStep) / 5 <= ax.xEnd + 1e-12; i++) minorX.push((i * ax.xStep) / 5);
  const minorY: number[] = [];
  for (let i = 0; ax.yStart + (i * ax.yStep) / 5 <= ax.yEnd + 1e-9; i++)
    minorY.push(ax.yStart + (i * ax.yStep) / 5);

  /** a line y = G x + C clipped to the plot box */
  const segment = (G: number, Cc: number) => {
    const ends: XY[] = [];
    const add = (x: number, y: number) => {
      if (x >= -1e-12 && x <= ax.xEnd + 1e-12 && y >= ax.yStart - 1e-9 && y <= ax.yEnd + 1e-9)
        ends.push({ x, y });
    };
    add(0, Cc);
    add(ax.xEnd, G * ax.xEnd + Cc);
    if (G !== 0) {
      add((ax.yStart - Cc) / G, ax.yStart);
      add((ax.yEnd - Cc) / G, ax.yEnd);
    }
    if (ends.length < 2) return null;
    ends.sort((a, b) => a.x - b.x);
    return [ends[0]!, ends[ends.length - 1]!] as const;
  };
  const studentLine =
    handles && handles[1].x !== handles[0].x
      ? (() => {
          const G = (handles[1].y - handles[0].y) / (handles[1].x - handles[0].x);
          return segment(G, handles[0].y - G * handles[0].x);
        })()
      : null;
  const bestLine = best ? segment(best.G, best.C) : null;
  const names = props.handleNames ?? ['P₁', 'P₂'];

  return (
    <svg
      ref={ref}
      className="graph line-graph"
      viewBox={`0 0 ${size.w} ${size.h}`}
      role="img"
      aria-label={props.ariaLabel}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      data-testid="line-graph"
    >
      {minorX.map((x) => (
        <line key={'mx' + x} x1={sx(x)} x2={sx(x)} y1={M.t} y2={M.t + H} stroke={C.minor} />
      ))}
      {minorY.map((y) => (
        <line key={'my' + y} x1={M.l} x2={M.l + W} y1={sy(y)} y2={sy(y)} stroke={C.minor} />
      ))}
      {xTicks.map((x) => (
        <g key={'x' + x}>
          <line x1={sx(x)} x2={sx(x)} y1={M.t} y2={M.t + H} stroke={C.grid} />
          <text x={sx(x)} y={M.t + H + 16} textAnchor="middle" className="tick">
            {x.toFixed(decimalsOf(ax.xStep))}
          </text>
        </g>
      ))}
      {yTicks.map((y) => (
        <g key={'y' + y}>
          <line x1={M.l} x2={M.l + W} y1={sy(y)} y2={sy(y)} stroke={C.grid} />
          <text x={M.l - 6} y={sy(y) + 4} textAnchor="end" className="tick">
            {y.toFixed(decimalsOf(ax.yStep))}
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

      {bestLine && (
        <line
          x1={sx(bestLine[0].x)}
          y1={sy(bestLine[0].y)}
          x2={sx(bestLine[1].x)}
          y2={sy(bestLine[1].y)}
          stroke={C.best}
          strokeWidth={2}
          strokeDasharray="8 5"
          data-testid="best-line"
        />
      )}
      {studentLine && (
        <line
          x1={sx(studentLine[0].x)}
          y1={sy(studentLine[0].y)}
          x2={sx(studentLine[1].x)}
          y2={sy(studentLine[1].y)}
          stroke={C.line}
          strokeWidth={2.5}
          data-testid="student-line"
        />
      )}

      {points.map((p, i) => (
        <g key={i} className="pop-in" style={{ animationDelay: `${i * 90}ms` }}>
          <line
            x1={sx(p.x) - 6}
            x2={sx(p.x) + 6}
            y1={sy(p.y)}
            y2={sy(p.y)}
            stroke={C.point}
            strokeWidth={2}
          />
          <line
            x1={sx(p.x)}
            x2={sx(p.x)}
            y1={sy(p.y) - 6}
            y2={sy(p.y) + 6}
            stroke={C.point}
            strokeWidth={2}
          />
          <circle cx={sx(p.x)} cy={sy(p.y)} r={3} fill="none" stroke={C.point} strokeWidth={1.5} />
        </g>
      ))}

      {handles?.map((h, i) => (
        <g key={'h' + i} data-testid={`handle-${i + 1}`}>
          <circle cx={sx(h.x)} cy={sy(h.y)} r={HIT_PX} fill="transparent" />
          <rect
            x={sx(h.x) - 8}
            y={sy(h.y) - 8}
            width={16}
            height={16}
            transform={`rotate(45 ${sx(h.x)} ${sy(h.y)})`}
            fill="none"
            stroke={C.line}
            strokeWidth={3}
          />
          {/* hollow, so a data point under the handle stays visible; a dot marks its centre */}
          <circle cx={sx(h.x)} cy={sy(h.y)} r={1.5} fill={C.line} />
          <text x={sx(h.x) + 12} y={sy(h.y) - 12} className="mark-label">
            {names[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}
