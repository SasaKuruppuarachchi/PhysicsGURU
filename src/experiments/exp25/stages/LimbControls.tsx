import { moveLimb } from '../actions';
import { useExpT } from '../i18n';

/** Raise or lower the open limb M on its stand: ±10 mm and ±1 mm (the arrows say which way). */
export function LimbControls({ compact = false }: { compact?: boolean }) {
  const et = useExpT();
  const steps = compact ? [-10, 10] : [-10, -1, 1, 10];
  return (
    <div className="row limb-row" role="group" aria-label={et('limb.label')}>
      <span className="limb-name" aria-hidden>
        M
      </span>
      {steps.map((d) => (
        <button
          key={d}
          className="btn"
          data-testid={`limb-${d > 0 ? 'up' : 'down'}${Math.abs(d)}`}
          aria-label={et(d > 0 ? 'limb.up' : 'limb.down', { d: Math.abs(d) })}
          title={et(d > 0 ? 'limb.up' : 'limb.down', { d: Math.abs(d) })}
          onClick={() => moveLimb(d)}
        >
          {/* no number: the stand moves d mm, the mercury in C less (teen tester round 10) */}
          {d > 0 ? (d > 1 ? '⏫' : '🔼') : d < -1 ? '⏬' : '🔽'}
        </button>
      ))}
    </div>
  );
}
