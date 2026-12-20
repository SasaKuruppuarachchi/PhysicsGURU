import { HoldButton, SpeedSelect } from '../../../ui/controls';
import { useRun, type Speed } from '../run';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { readThermometer } from '../../../sim/instruments';
import { GEN_PARAMS, isBoiling, type GenFlame } from '../../../sim/steamGenerator';
import { GEN_SPEC } from '../truth';

/** Stir (tap for a few seconds, or hold) and, when offered, the time speed. */
export function StirAndSpeed({ speedOk = true }: { speedOk?: boolean }) {
  const et = useExpT();
  const speed = useRun((s) => s.speed);
  const wet = useRun((s) => s.calAt === 'ice' || s.calAt === 'jacket');
  const stirring = useRun(
    (s) =>
      (s.speed > 1 && (s.calAt === 'ice' || s.calAt === 'jacket')) || s.lab.state.t < s.stirUntil,
  );
  return (
    <>
      <HoldButton
        className={'stir' + (stirring ? ' active' : '')}
        testId="stir"
        onDown={() => useRun.setState({ stirUntil: Number.POSITIVE_INFINITY })}
        onUp={(ms) => {
          const t = useRun.getState().lab.state.t;
          useRun.setState({ stirUntil: ms < 300 ? t + CONFIG.stirTap : t + 0.5 });
        }}
      >
        🥄 {et('mix.stir')}
        <small> {et('mix.stirHelp')}</small>
      </HoldButton>
      {speed > 1 && wet && (
        <p className="muted auto-stir" data-testid="auto-stir">
          🥄 {et('mix.autoStir', { x: speed })}
        </p>
      )}
      {speedOk && (
        <SpeedSelect<Speed>
          label={et('speed.label')}
          value={speed}
          options={[...CONFIG.speeds]}
          onChange={(s) => useRun.setState({ speed: s })}
        />
      )}
    </>
  );
}

const FLAMES: GenFlame[] = ['low', 'gentle', 'high'];

/** The generator's flame: small, gentle (the sheet's), strong. */
export function FlameControls() {
  const et = useExpT();
  const flame = useRun((s) => (s.hudTick >= 0 ? s.lab.state.gen.flame : 'off'));
  return (
    <div className="flame-row" role="group" aria-label={et('flame.label')}>
      <span className="muted small">🔥 {et('flame.label')}</span>
      {FLAMES.map((f) => (
        <button
          key={f}
          className="btn small"
          data-testid={`flame-${f}`}
          aria-pressed={flame === f}
          onClick={() => {
            useRun.getState().lab.setFlame(f);
            useRun.setState({ hudTick: useRun.getState().hudTick + 1e-6 });
          }}
        >
          {et(`flame.${f}`)}
        </button>
      ))}
    </div>
  );
}

/** The generator in words: its thermometer, the steam (spitting or steady), the pressure tube. */
export function SteamStatus() {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const lab = useRun.getState().lab;
  const g = lab.state.gen;
  const temp = readThermometer(GEN_SPEC, g.temp);
  let key: 'gen.heating' | 'gen.spitting' | 'gen.steady' = 'gen.heating';
  if (g.rate > 0.3 * GEN_PARAMS.rateGs.low) key = lab.steady ? 'gen.steady' : 'gen.spitting';
  const high = g.head > 0.6 * GEN_PARAMS.tubeAbove;
  return (
    <div className="steam-status" data-testid="steam-status" data-steady={lab.steady || undefined}>
      <p>
        🌡 {temp.toFixed(1)} °C {isBoiling(g) ? `· ${et('gen.boiling')}` : ''} ·{' '}
        {key === 'gen.steady' ? (
          <strong>
            <span className="done-tag" aria-hidden>
              ✓
            </span>{' '}
            {et(key)}
          </strong>
        ) : (
          et(key)
        )}
      </p>
      {(high || lab.boilingOver) && (
        <p className="bath-warn" data-testid="tube-warn" role="status">
          ⚠️ {et(lab.boilingOver ? 'gen.boilingOver' : 'gen.headHigh')}
        </p>
      )}
    </div>
  );
}
