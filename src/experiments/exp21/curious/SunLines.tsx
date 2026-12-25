/** Which elements are in the Sun? The student compares their lines with the dark lines in sunlight. */
import { useState } from 'react';
import { useExpT } from '../i18n';
import { colourOf, ELEMENT_IDS, ELEMENTS, inSun, RANGE, SUN, type ElementId } from './lines';

const W = 360;
const x = (nm: number) => ((nm - RANGE[0]) / (RANGE[1] - RANGE[0])) * W;
const STOPS = Array.from({ length: 13 }, (_, i) => RANGE[0] + i * 25);

export function SunLines() {
  const et = useExpT();
  const [id, setId] = useState<ElementId | null>(null);
  const [tried, setTried] = useState<readonly ElementId[]>([]);
  const choose = (k: ElementId) => {
    setId(k);
    setTried((t) => (t.includes(k) ? t : [...t, k]));
  };
  return (
    <div className="cu-card" data-testid="curious-lines">
      <h3>{et('curious.i.lines.q')}</h3>
      <p>{et('curious.i.lines.how')}</p>
      <svg
        viewBox={`0 0 ${W} 118`}
        role="img"
        aria-label={et('curious.i.lines.aria')}
        style={{ display: 'block', width: '100%', borderRadius: 8 }}
      >
        <defs>
          <linearGradient id="cu21-spectrum">
            {STOPS.map((nm) => (
              <stop
                key={nm}
                offset={(nm - RANGE[0]) / (RANGE[1] - RANGE[0])}
                stopColor={colourOf(nm)}
              />
            ))}
          </linearGradient>
        </defs>
        <rect width={W} height="118" fill="#0b1118" />
        <rect width={W} height="54" fill="url(#cu21-spectrum)" />
        <g stroke="#0b1118" strokeWidth="1.3">
          {SUN.map((nm) => (
            <path key={nm} d={`M${x(nm)} 0V54`} />
          ))}
        </g>
        {id && (
          <>
            <g stroke="#fff" strokeWidth="1" strokeDasharray="2 3" opacity=".75">
              {ELEMENTS[id].map((nm) => (
                <path key={nm} d={`M${x(nm)} 54V72`} />
              ))}
            </g>
            <g strokeWidth="2">
              {ELEMENTS[id].map((nm) => (
                <path key={nm} d={`M${x(nm)} 72V112`} stroke={colourOf(nm)} />
              ))}
            </g>
          </>
        )}
      </svg>
      <div className="row" role="group" style={{ flexWrap: 'wrap', margin: '10px 0' }}>
        {ELEMENT_IDS.map((k) => (
          <button
            key={k}
            className="btn"
            aria-pressed={id === k}
            data-testid={`curious-line-${k}`}
            onClick={() => choose(k)}
          >
            {tried.includes(k) && <span aria-hidden="true">{inSun(k) ? '✓' : '✗'} </span>}
            {et(`curious.i.lines.${k}`)}
          </button>
        ))}
      </div>
      {id && (
        <div role="status">
          <p>
            <strong>{et(`curious.i.lines.${id}`)}.</strong>{' '}
            {et(inSun(id) ? 'curious.i.lines.yes' : 'curious.i.lines.no')}
          </p>
          {tried.length === ELEMENT_IDS.length && <p>{et('curious.i.lines.more')}</p>}
        </div>
      )}
    </div>
  );
}
