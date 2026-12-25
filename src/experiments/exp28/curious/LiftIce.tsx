/** How large L is: the height to which the heat that melts some ice could lift the same ice. */
import { useState } from 'react';
import { useExpT } from '../i18n';

/** tests/unit/whatIf28.test.ts holds the last one to L/g */
const CHOICES = ['34 m', '340 m', '34 km'] as const;
const RIGHT = '34 km';

export function LiftIce() {
  const et = useExpT();
  const [guess, setGuess] = useState<string | null>(null);
  return (
    <div className="cu-card" data-testid="curious-lift">
      <h3>{et('curious.lift.q')}</h3>
      {guess === null ? (
        <div className="row">
          {CHOICES.map((c) => (
            <button
              key={c}
              className="btn"
              data-testid={`curious-lift-${c.replace(' ', '')}`}
              onClick={() => setGuess(c)}
            >
              {c}
            </button>
          ))}
        </div>
      ) : (
        <div role="status">
          <p>
            <b>{et(guess === RIGHT ? 'curious.lift.yes' : 'curious.lift.no')}</b>
          </p>
          <p>{et('curious.lift.a')}</p>
          <p>{et('curious.lift.more')}</p>
        </div>
      )}
    </div>
  );
}
