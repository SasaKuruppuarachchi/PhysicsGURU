/** From the dew point to the sky: how high the puffy clouds begin. */
import { useState } from 'react';
import { useExpT } from '../i18n';
import { AIR, cloudBase } from './cloud';

const FROM = 15;
const TO = 28;
/** m of sky in the picture */
const TOP = 2000;

export function CloudHeight() {
  const et = useExpT();
  const [dew, setDew] = useState(23);
  const [moved, setMoved] = useState(false);
  const h = cloudBase(dew);
  const y = 150 - (h / TOP) * 130;
  return (
    <div className="cu-card" data-testid="curious-cloud">
      <h3>{et('curious.cloud.q')}</h3>
      <p>{et('curious.cloud.how', { t: AIR })}</p>
      <svg viewBox="0 0 320 160" aria-hidden="true">
        <defs>
          <linearGradient id="cu30-air" x2="0" y2="1">
            <stop offset="0" stopColor="#3f94cb" />
            <stop offset="1" stopColor="#cfeaf5" />
          </linearGradient>
        </defs>
        <rect width="320" height="160" rx="10" fill="url(#cu30-air)" />
        <path d="M0 152Q80 144 160 150T320 146V160H0Z" fill="#4e8f4c" />
        <path d="M250 150v-12l9-8 9 8v12Z" fill="#c25b34" />
        <path d={`M160 148V${y + 4}`} stroke="#fff" strokeWidth="3" strokeDasharray="5 6" />
        <g transform={`translate(160 ${y})`}>
          <path
            d="M-62 0Q-70-16-50-18Q-44-36-20-28Q-2-42 18-28Q42-32 44-16Q68-14 60 0Z"
            fill="#fff"
          />
          <path d="M-62 0H60Q58-6 46-6H-48Q-60-6-62 0Z" fill="#bcd6e2" />
        </g>
      </svg>
      <label>
        {et('curious.cloud.dew')}: <b>{dew} °C</b>
        <input
          type="range"
          min={FROM}
          max={TO}
          step={1}
          value={dew}
          data-testid="curious-cloud-dew"
          style={{ display: 'block', width: '100%', height: 44 }}
          onChange={(e) => {
            setDew(Number(e.target.value));
            setMoved(true);
          }}
        />
      </label>
      <p role="status">
        {et('curious.cloud.height')}: <b className="cu-found">{h} m</b>
      </p>
      {moved && (
        <>
          <p>{et('curious.cloud.a')}</p>
          <p>{et('curious.cloud.more')}</p>
        </>
      )}
    </div>
  );
}
