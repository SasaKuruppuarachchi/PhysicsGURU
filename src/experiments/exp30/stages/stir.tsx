import { HoldButton, SpeedSelect } from '../../../ui/controls';
import { useRun, type Speed } from '../run';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';

/** Stir (tap for a few seconds, or hold) and, when nothing is in hand, the time speed. */
export function StirAndSpeed({ speedOk = true }: { speedOk?: boolean }) {
  const et = useExpT();
  const speed = useRun((s) => s.speed);
  const thermoIn = useRun((s) => s.thermoIn);
  const stirring = useRun((s) => (s.speed > 1 && s.thermoIn) || s.lab.state.t < s.stirUntil);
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
      {speed > 1 && thermoIn && (
        <p className="muted auto-stir" data-testid="auto-stir">
          🥄 {et('mix.autoStir', { x: speed })}
        </p>
      )}
      {speedOk && (
        <SpeedSelect<Speed>
          label={et('speed.label')}
          value={speed}
          options={[1, 10, 30, 60]}
          onChange={(s) => useRun.setState({ speed: s })}
        />
      )}
    </>
  );
}
