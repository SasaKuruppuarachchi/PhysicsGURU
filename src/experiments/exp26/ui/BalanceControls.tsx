import { FOUR_BEAM, balancePointer, riderSum, roundTo } from '../../../sim/instruments';
import { useRun } from '../run';
import { useExpT } from '../i18n';
import { massOnPan } from '../readings';

/** Rider controls for the four beams, plus a text pointer state (never colour alone). */
export function BalanceControls({ which }: { which: 'm1' | 'm2' | 'm3' }) {
  const et = useExpT();
  const riders = useRun((s) => s.riders);
  const atBalance = useRun((s) => s.calorimeterAt === 'balance');
  if (!atBalance) return null;
  const pointer = balancePointer(massOnPan(which), riderSum(riders));
  const move = (b: number, d: number) => {
    const n = FOUR_BEAM[b]!.positions;
    const next = riders.slice();
    next[b] = Math.max(0, Math.min(n - 1, (next[b] ?? 0) + d));
    useRun.setState({ riders: next });
  };
  const state = Math.abs(pointer) < 0.1 ? 'ok' : pointer > 0 ? 'heavy' : 'light';
  return (
    <div className="balance-controls" data-testid="balance">
      <p
        className={'pointer-state ' + state}
        role="status"
        data-testid="pointer-state"
        data-state={state}
      >
        {et(`balance.${state}`)}
      </p>
      {FOUR_BEAM.map((beam, b) => {
        const v = roundTo((riders[b] ?? 0) * beam.step, 0.01);
        const fine = beam.step < 1;
        return (
          <div className="beam-row" key={b}>
            <span className="beam-label">
              {et('balance.beam', { step: beam.step < 1 ? '0.01' : beam.step })}
            </span>
            {fine && (
              <button
                className="btn small"
                aria-label={`${et('balance.less')} 0.1 g`}
                onClick={() => move(b, -10)}
              >
                «
              </button>
            )}
            <button
              className="btn small"
              aria-label={et('balance.less')}
              data-testid={`rider-${b}-minus`}
              onClick={() => move(b, -1)}
            >
              −
            </button>
            <output className="beam-value">{fine ? v.toFixed(2) : v} g</output>
            <button
              className="btn small"
              aria-label={et('balance.more')}
              data-testid={`rider-${b}-plus`}
              onClick={() => move(b, 1)}
            >
              +
            </button>
            {fine && (
              <button
                className="btn small"
                aria-label={`${et('balance.more')} 0.1 g`}
                onClick={() => move(b, 10)}
              >
                »
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
