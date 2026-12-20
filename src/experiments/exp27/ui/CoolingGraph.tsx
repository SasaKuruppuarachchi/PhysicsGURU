/**
 * The cooling curves (temperature against time, minutes) as an SVG overlay: water ○ and the
 * liquid △ (told apart by shape and by label, not by colour alone). In the graph stage it draws
 * the guide lines θ₁, θ′, θ₂ and the tangents. Digits and symbols only; words come in as props.
 */
import type { CoolPoint } from '../../../sim/coolCalc';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { CONFIG, type RunKind } from '../content';

export interface DrawnTangent {
  kind: RunKind;
  theta: number;
  /** where the tangent touches the curve, min */
  t0: number;
  /** °C per minute (negative) */
  slope: number;
  active?: boolean;
}

const W = 360;
const H = 250;
const M = { l: 38, r: 10, t: 10, b: 30 };

function niceMax(x: number, step: number): number {
  return Math.ceil(x / step) * step;
}

export function CoolingGraph(props: {
  water: readonly CoolPoint[];
  liquid: readonly CoolPoint[];
  /** the run in progress is drawn bold, the other faint */
  focus?: RunKind | null;
  tangents?: readonly DrawnTangent[];
  /** θ′ of the tangents in progress: guides at θ′ + h, θ′, θ′ − h */
  guideTheta?: number | null;
  labels: { x: string; y: string; water: string; liquid: string };
  compact?: boolean;
}) {
  const all = [...props.water, ...props.liquid];
  const tMax = Math.max(5, niceMax(Math.max(0, ...all.map((p) => p.t)) / 60 + 0.5, 5));
  const yMax = Math.max(50, niceMax(Math.max(0, ...all.map((p) => p.temp)) + 1, 5));
  const yMin = 30;
  const x = (min: number) => M.l + (min / tMax) * (W - M.l - M.r);
  const y = (temp: number) => H - M.b - ((temp - yMin) / (yMax - yMin)) * (H - M.t - M.b);
  const xTicks = Array.from({ length: tMax / 5 + 1 }, (_, i) => i * 5);
  const yTicks = Array.from({ length: (yMax - yMin) / 5 + 1 }, (_, i) => yMin + i * 5);
  const h = CONFIG.halfRange;
  const series = (pts: readonly CoolPoint[]) =>
    pts.map((p) => `${x(p.t / 60).toFixed(1)},${y(p.temp).toFixed(1)}`).join(' ');
  const faint = (k: RunKind) => props.focus && props.focus !== k;
  return (
    <svg
      className={'cooling-graph' + (props.compact ? ' compact' : '')}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`${props.labels.y} / ${props.labels.x}`}
      data-testid="cooling-graph"
    >
      {/* grid: a line every minute and every °C, darker every 5 */}
      {!props.compact &&
        Array.from({ length: tMax + 1 }, (_, i) => (
          <line
            key={'gx' + i}
            className={i % 5 ? 'grid' : 'grid major'}
            x1={x(i)}
            x2={x(i)}
            y1={y(yMin)}
            y2={y(yMax)}
          />
        ))}
      {!props.compact &&
        Array.from({ length: yMax - yMin + 1 }, (_, i) => (
          <line
            key={'gy' + i}
            className={i % 5 ? 'grid' : 'grid major'}
            x1={x(0)}
            x2={x(tMax)}
            y1={y(yMin + i)}
            y2={y(yMin + i)}
          />
        ))}
      <line className="axis" x1={x(0)} x2={x(tMax)} y1={y(yMin)} y2={y(yMin)} />
      <line className="axis" x1={x(0)} x2={x(0)} y1={y(yMin)} y2={y(yMax)} />
      {xTicks.map((v) => (
        <text key={'tx' + v} className="tick" x={x(v)} y={H - M.b + 14} textAnchor="middle">
          {v}
        </text>
      ))}
      {yTicks.map((v) => (
        <text key={'ty' + v} className="tick" x={M.l - 4} y={y(v) + 4} textAnchor="end">
          {v}
        </text>
      ))}
      <text className="axis-label" x={W - M.r} y={H - 4} textAnchor="end">
        {props.labels.x}
      </text>
      <text className="axis-label" x={M.l + 4} y={M.t + 10}>
        {props.labels.y}
      </text>

      {props.guideTheta != null &&
        [props.guideTheta + h, props.guideTheta, props.guideTheta - h].map((v, i) => (
          <g key={'g' + i}>
            <line
              className={i === 1 ? 'guide mid' : 'guide'}
              x1={x(0)}
              x2={x(tMax)}
              y1={y(v)}
              y2={y(v)}
            />
            <text className="guide-label" x={x(tMax) - 2} y={y(v) - 3} textAnchor="end">
              {['θ₁', 'θ′', 'θ₂'][i]} = {v}
            </text>
          </g>
        ))}

      <polyline
        className={'curve water' + (faint('water') ? ' faint' : '')}
        points={series(props.water)}
      />
      <polyline
        className={'curve liquid' + (faint('liquid') ? ' faint' : '')}
        points={series(props.liquid)}
      />
      {props.water.map((p, i) => (
        <circle
          key={'w' + i}
          className={'pt water' + (faint('water') ? ' faint' : '')}
          cx={x(p.t / 60)}
          cy={y(p.temp)}
          r={2.6}
        />
      ))}
      {props.liquid.map((p, i) => {
        const cx = x(p.t / 60);
        const cy = y(p.temp);
        return (
          <path
            key={'l' + i}
            className={'pt liquid' + (faint('liquid') ? ' faint' : '')}
            d={`M${cx},${cy - 3.2} L${cx + 3},${cy + 2.2} L${cx - 3},${cy + 2.2} Z`}
          />
        );
      })}

      {(props.tangents ?? []).map((tg, i) => {
        // drawn from 2 °C above θ₁ to 2 °C below θ₂
        const a = tg.theta + h + 2;
        const b = tg.theta - h - 2;
        const tAt = (temp: number) => tg.t0 + (temp - tg.theta) / tg.slope;
        const t1 = tAt(tg.theta + h);
        const t2 = tAt(tg.theta - h);
        return (
          <g key={'tg' + i} className={'tangent ' + tg.kind + (tg.active ? ' active' : '')}>
            <line x1={x(tAt(a))} y1={y(a)} x2={x(tAt(b))} y2={y(b)} />
            {tg.active && (
              <>
                <line className="drop" x1={x(t1)} x2={x(t1)} y1={y(tg.theta + h)} y2={y(yMin)} />
                <line className="drop" x1={x(t2)} x2={x(t2)} y1={y(tg.theta - h)} y2={y(yMin)} />
                <line
                  className="span"
                  x1={x(t1)}
                  x2={x(t2)}
                  y1={y(yMin) - 6}
                  y2={y(yMin) - 6}
                  markerStart="url(#arrow)"
                  markerEnd="url(#arrow)"
                />
                <circle className="touch" cx={x(tg.t0)} cy={y(tg.theta)} r={3.5} />
              </>
            )}
          </g>
        );
      })}
      <defs>
        <marker
          id="arrow"
          viewBox="0 0 6 6"
          refX="3"
          refY="3"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M0,0 L6,3 L0,6 Z" />
        </marker>
      </defs>

      <g className="legend" transform={`translate(${W - M.r - 120}, ${M.t + 6})`}>
        <circle className="pt water" cx={6} cy={0} r={3} />
        <text x={14} y={4}>
          {props.labels.water}
        </text>
        <path className="pt liquid" d="M6,13 L9,18.2 L3,18.2 Z" />
        <text x={14} y={20}>
          {props.labels.liquid}
        </text>
      </g>
    </svg>
  );
}

/** While a run cools: its curve grows, with the other run's curve faint behind it. */
export function LiveCurve({ kind }: { kind: RunKind }) {
  const et = useExpT();
  const water = useGame((g) => g.readings.water.readings);
  const liquid = useGame((g) => g.readings.liquid.readings);
  const pts = (r: typeof water) => r.map((p) => ({ t: p.t, temp: p.value }));
  if (water.length + liquid.length === 0) return null;
  return (
    <div className="live-curve" data-testid="live-curve">
      <CoolingGraph
        water={pts(water)}
        liquid={pts(liquid)}
        focus={kind}
        compact
        labels={{
          x: et('graph.xShort'),
          y: '°C',
          water: et('graph.water'),
          liquid: et('graph.liquid'),
        }}
      />
    </div>
  );
}
