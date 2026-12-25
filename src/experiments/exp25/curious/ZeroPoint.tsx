/** Three amounts of ideal gas, each at constant volume, cooled by the student until the lines meet. */
import { useState } from 'react';
import { atConstantVolume, ZERO_C } from '../../../sim/whatIf25';
import { useExpT } from '../i18n';

/** pressures at 0 °C, mmHg, with a line style and a mark each (not told apart by colour alone) */
const BULBS = [
  { p0: 900, dash: undefined, color: '#c8500a' },
  { p0: 600, dash: '9 5', color: '#1f6fa8' },
  { p0: 300, dash: '3 5', color: '#2f7a45' },
] as const;
const minus = (t: number) => String(t).replace('-', '−');
const FROM = 80;
const END = Math.round(ZERO_C);

const W = 340;
const H = 190;
const M = { l: 14, r: 12, t: 20, b: 26 };
const x = (t: number) => M.l + ((t + 300) / (FROM + 300)) * (W - M.l - M.r);
const y = (p: number) => M.t + (1 - p / 1200) * (H - M.t - M.b);

export function ZeroPoint() {
  const et = useExpT();
  const [theta, setTheta] = useState(20);
  const [found, setFound] = useState(false);
  return (
    <div className="cu-card" data-testid="curious-zero">
      <h3>{et('curious.zero.q')}</h3>
      <svg
        className="compare"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={et('curious.zero.graph')}
      >
        <g className="compare-grid">
          <line x1={x(-300)} x2={x(FROM)} y1={y(0)} y2={y(0)} style={{ stroke: '#53627a' }} />
          <line x1={x(0)} x2={x(0)} y1={y(0)} y2={M.t} />
          {[-200, -100, 0].map((t) => (
            <text key={t} x={x(t)} y={H - 8} textAnchor="middle">
              {minus(t)}
            </text>
          ))}
          <text x={x(0) + 4} y={14}>
            p
          </text>
          <text x={W - M.r} y={H - 8} textAnchor="end">
            θ / °C
          </text>
        </g>
        {BULBS.map(({ p0, dash, color }) => (
          <g key={p0}>
            <line
              x1={x(FROM)}
              y1={y(atConstantVolume(p0, FROM))}
              x2={x(theta)}
              y2={y(atConstantVolume(p0, theta))}
              stroke={color}
              strokeWidth={3}
              strokeDasharray={dash}
            />
            <circle cx={x(theta)} cy={y(atConstantVolume(p0, theta))} r={5.5} fill={color} />
          </g>
        ))}
      </svg>
      <label style={{ display: 'block' }}>
        {et('curious.zero.slide')}: <b>{minus(theta)} °C</b>
        <input
          type="range"
          data-testid="curious-zero-slide"
          style={{ display: 'block', width: '100%', height: 44 }}
          min={END}
          max={FROM}
          step={1}
          value={theta}
          onChange={(e) => {
            const t = Number(e.target.value);
            setTheta(t);
            if (t <= END) setFound(true);
          }}
        />
      </label>
      {found && (
        <div role="status">
          <p>{et('curious.zero.a')}</p>
          <p>{et('curious.zero.more')}</p>
        </div>
      )}
    </div>
  );
}
