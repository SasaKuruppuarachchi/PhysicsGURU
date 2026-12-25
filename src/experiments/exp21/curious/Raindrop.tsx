/** The student moves a ray over a raindrop and finds that its angle stops at 42° and turns back. */
import { useState } from 'react';
import { useExpT } from '../i18n';
import { bowOf, dropRay } from './drop';

const R = 62;
const C = { x: 190, y: 92 };
const LEN = 250;
const FROM = 0.1;
const TO = 0.99;

export function Raindrop() {
  const et = useExpT();
  const [b, setB] = useState(0.3);
  const [most, setMost] = useState(() => dropRay(0.3).angle);
  const [past, setPast] = useState(false);
  const ray = dropRay(b);
  const px = (p: { x: number; y: number }) => `${C.x + p.x * R} ${C.y - p.y * R}`;
  const end = ray.at[2];
  const go = (d: number) => ({
    x: end.x + (d / R) * Math.cos(ray.out),
    y: end.y + (d / R) * Math.sin(ray.out),
  });
  const move = (v: number) => {
    setB(v);
    setMost((m) => Math.max(m, dropRay(v).angle));
    // seen to grow, to stop and to turn back
    if (v > bowOf().b + 0.05 && most > bowOf().angle - 0.5) setPast(true);
  };
  return (
    <div className="cu-card" data-testid="curious-drop">
      <h3>{et('curious.ii.bow.q')}</h3>
      <p>{et('curious.ii.bow.how')}</p>
      <svg
        viewBox="0 0 340 214"
        role="img"
        aria-label={et('curious.ii.bow.aria', { a: ray.angle.toFixed(0) })}
        style={{ display: 'block', width: '100%', borderRadius: 8, background: '#dff0f8' }}
      >
        <circle cx={C.x} cy={C.y} r={R} fill="#9fd3ec" stroke="#2f7ea6" strokeWidth="2" />
        <path
          d={`M${C.x + end.x * R} ${C.y - end.y * R}h-150`}
          stroke="#44546c"
          strokeWidth="2"
          strokeDasharray="5 5"
        />
        <path
          d={`M0 ${C.y - b * R}L${ray.at.map(px).join('L')}L${px(go(LEN))}`}
          fill="none"
          stroke="#d95a08"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d={`M${40} ${C.y - b * R}m-9 -6l10 6l-10 6`}
          fill="none"
          stroke="#d95a08"
          strokeWidth="3"
        />
      </svg>
      <label style={{ display: 'block', marginTop: 10 }}>
        {et('curious.ii.bow.slider')}
        <input
          type="range"
          min={FROM}
          max={TO}
          step={0.01}
          value={b}
          data-testid="curious-drop-ray"
          aria-valuetext={`${ray.angle.toFixed(1)}°`}
          onChange={(e) => move(Number(e.target.value))}
          style={{ display: 'block', width: '100%', height: 44 }}
        />
      </label>
      <p>
        {et('curious.ii.bow.now')}: <b>{ray.angle.toFixed(1)}°</b> · {et('curious.ii.bow.most')}:{' '}
        <b>{most.toFixed(1)}°</b>
      </p>
      {past && <p role="status">{et('curious.ii.bow.a')}</p>}
    </div>
  );
}
