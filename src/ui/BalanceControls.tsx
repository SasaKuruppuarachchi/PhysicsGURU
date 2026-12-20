import { Fragment } from 'react';
import { RepeatButton } from './RepeatButton';
import { FOUR_BEAM, balancePointer, riderSum, roundTo } from '../sim/instruments';
import { useLab } from '../engine/lab';

/**
 * Rider controls for the four beams, plus a text pointer state (never colour alone). The
 * experiment supplies the riders and the true mass on the pan.
 */
export function BalanceControls({
  riders,
  onChange,
  trueMassG,
}: {
  riders: readonly number[];
  onChange: (riders: number[]) => void;
  trueMassG: number;
}) {
  const et = useLab().useExpT();
  const pointer = balancePointer(trueMassG, riderSum(riders));
  const move = (b: number, d: number) => {
    const n = FOUR_BEAM[b]!.positions;
    const next = riders.slice();
    next[b] = Math.max(0, Math.min(n - 1, (next[b] ?? 0) + d));
    onChange(next);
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
        <span className="rider-total" data-testid="rider-total">
          Σ = {riderSum(riders).toFixed(2)} g
        </span>
      </p>
      {FOUR_BEAM.map((beam, b) => {
        const v = roundTo((riders[b] ?? 0) * beam.step, 0.01);
        const fine = beam.step < 1;
        const row = (
          <div className="beam-row" key={b}>
            <span className="beam-label">
              {et('balance.beam', { step: beam.step < 1 ? '0.01' : beam.step })}
            </span>
            {fine && (
              <RepeatButton
                className="coarse-less"
                label={`${et('balance.less')} 0.1 g`}
                onStep={() => move(b, -10)}
              >
                «
              </RepeatButton>
            )}
            <RepeatButton
              className="less"
              label={et('balance.less')}
              testId={`rider-${b}-minus`}
              onStep={() => move(b, -1)}
            >
              −
            </RepeatButton>
            <output className="beam-value">{fine ? v.toFixed(2) : v} g</output>
            <RepeatButton
              className="more"
              label={et('balance.more')}
              testId={`rider-${b}-plus`}
              onStep={() => move(b, 1)}
            >
              +
            </RepeatButton>
            {fine && (
              <RepeatButton
                className="coarse-more"
                label={`${et('balance.more')} 0.1 g`}
                onStep={() => move(b, 10)}
              >
                »
              </RepeatButton>
            )}
          </div>
        );
        // the coarse steps say what they do (symbols and units only: teen tester round 9)
        // a fragment, not a wrapper: every row stays in the one grid (teen tester round 11)
        return fine ? (
          <Fragment key={b}>
            {row}
            <p className="muted small coarse-note" data-testid="coarse-note">
              « » = 0.1 g · − + = 0.01 g
            </p>
          </Fragment>
        ) : (
          row
        );
      })}
      {riders.some((r) => r > 0) && (
        <button
          className="btn small riders-reset"
          data-testid="riders-reset"
          onClick={() => onChange(riders.map(() => 0))}
        >
          ↺ {et('balance.reset')}
        </button>
      )}
    </div>
  );
}

/** "Enter m₁" (or the value entered, to change it). `name` is the symbol, e.g. m₁. */
export function MassReadingButton({
  name,
  value,
  onOpen,
}: {
  name: string;
  value: number | null;
  onOpen: () => void;
}) {
  const et = useLab().useExpT();
  return (
    <button
      className={'btn big' + (value !== null ? '' : ' primary')}
      data-testid="enter-mass"
      onClick={onOpen}
    >
      {value !== null ? `${name} = ${value.toFixed(2)} g ✎` : et('reading.massPrompt', { name })}
    </button>
  );
}
