/** Two metals make a cell: its emf is how far apart they stand in the row. */
import { useState } from 'react';
import { useExpT } from '../i18n';
import { METALS, pairOf, type MetalId } from './metals';

const at = (V: number) => 20 + ((V - METALS[0].V) / (METALS.at(-1)!.V - METALS[0].V)) * 300;

export function MetalPairs() {
  const et = useExpT();
  const [chosen, setChosen] = useState<MetalId[]>([]);
  // a third one takes the place of the first
  const pick = (id: MetalId) =>
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c.slice(-1), id]));
  const [a, b] = chosen;
  const pair = a && b ? pairOf(a, b) : null;
  const name = (id: MetalId) => et(`curious.metals.${id}`);
  const is = (x: MetalId, y: MetalId) => pair?.minus.id === x && pair.plus.id === y;
  return (
    <div className="cu-card" data-testid="curious-metals">
      <h3>{et('curious.metals.q')}</h3>
      <div className="row">
        {METALS.map(({ id }) => (
          <button
            key={id}
            className="btn"
            aria-pressed={chosen.includes(id)}
            data-testid={`curious-metal-${id}`}
            onClick={() => pick(id)}
          >
            {chosen.includes(id) && '✓ '}
            {name(id)}
          </button>
        ))}
      </div>
      <svg viewBox="0 0 340 40" aria-hidden="true" style={{ display: 'block', width: '100%' }}>
        <path d="M20 20H320" stroke="#b8c4cc" strokeWidth="3" />
        {pair && (
          <path
            d={`M${at(pair.minus.V)} 20H${at(pair.plus.V)}`}
            stroke="#c8500a"
            strokeWidth="9"
            strokeLinecap="round"
          />
        )}
        {METALS.map(({ id, V }) => (
          <circle
            key={id}
            cx={at(V)}
            cy="20"
            r={chosen.includes(id) ? 11 : 7}
            fill={chosen.includes(id) ? '#c8500a' : '#fff'}
            stroke="#53627a"
            strokeWidth="3"
          />
        ))}
      </svg>
      <div role="status">
        {pair && (
          <>
            <p>
              {et('curious.metals.pair', { a: name(pair.minus.id), b: name(pair.plus.id) })}:{' '}
              <strong className="cu-found">
                <i>E</i> = {pair.E.toFixed(2)} V
              </strong>
            </p>
            {is('Zn', 'Cu') && <p>{et('curious.metals.daniell')}</p>}
            {is('Mg', 'Ag') && <p>{et('curious.metals.best')}</p>}
            <p>{et('curious.metals.more')}</p>
          </>
        )}
      </div>
    </div>
  );
}
