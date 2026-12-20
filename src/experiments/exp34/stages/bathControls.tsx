import { SpeedSelect } from '../../../ui/controls';
import { useRun, type Speed } from '../run';
import { setFlame, setSpeed, setStir } from '../actions';
import { useExpT } from '../i18n';
import type { Flame } from '../../../sim/alphaLab';

const FLAMES: { f: Flame; icon: string; key: 'flame.off' | 'flame.hold' | 'flame.high' }[] = [
  { f: 'off', icon: '⚫', key: 'flame.off' },
  { f: 'hold', icon: '🕯️', key: 'flame.hold' },
  { f: 'high', icon: '🔥', key: 'flame.high' },
];

/** Roughly where the thermometer is and how fast it moves (words and an arrow, not colour
 * alone). Whole degrees only: the reading itself is taken from the thermometer's scale. */
export function BathReadout() {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const lab = useRun.getState().lab;
  const rate = lab.thermoRate();
  const arrow = rate > 0.3 ? '↑' : rate < -0.3 ? '↓' : '→';
  return (
    <p className="bath-readout" data-testid="bath-readout">
      🌡️ ≈ {Math.round(lab.bath.thermo)} °C{' '}
      <span className="muted">
        {arrow} {et('bath.rate', { r: Math.abs(rate).toFixed(1) })}
      </span>
    </p>
  );
}

/** The Bunsen flame (three settings), keep-stirring, and the time speed. */
export function BathControls({ speedOk }: { speedOk: boolean }) {
  const et = useExpT();
  useRun((s) => s.ver);
  const flame = useRun.getState().lab.bath.flame;
  const stirOn = useRun((s) => s.stirOn);
  const speed = useRun((s) => s.speed);
  return (
    <>
      <div className="row flame-row" role="group" aria-label={et('flame.label')}>
        {FLAMES.map(({ f, icon, key }) => (
          <button
            key={f}
            className={'btn' + (flame === f ? ' primary' : '')}
            aria-pressed={flame === f}
            data-testid={`flame-${f}`}
            onClick={() => setFlame(f)}
          >
            {flame === f ? '✓ ' : ''}
            {icon} {et(key)}
          </button>
        ))}
      </div>
      <button
        className={'btn stir' + (stirOn || speed > 1 ? ' active' : '')}
        aria-pressed={stirOn}
        data-testid="stir"
        onClick={() => setStir(!stirOn)}
      >
        🥄 {stirOn ? et('bath.stirOn') : et('bath.stirOff')}
      </button>
      {speed > 1 && <p className="muted small">🥄 {et('bath.autoStir', { x: speed })}</p>}
      {speedOk && (
        <SpeedSelect<Speed>
          label={et('speed.label')}
          value={speed}
          options={[1, 10, 30, 60]}
          onChange={setSpeed}
        />
      )}
    </>
  );
}
