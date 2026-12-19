import { useEffect, useRef, type ReactNode } from 'react';
import { FOUR_BEAM, balancePointer, riderSum, roundTo } from '../sim/instruments';
import { useLab } from '../engine/lab';

/** hold a rider button: one step at once, then a step every REPEAT_MS after HOLD_MS */
const HOLD_MS = 400;
const REPEAT_MS = 110;

/** A button that steps once on a tap and keeps stepping while it is held. */
function RepeatButton(props: {
  className: string;
  label: string;
  testId?: string;
  onStep: () => void;
  children: ReactNode;
}) {
  const timer = useRef<{ hold?: number; rep?: number }>({});
  const step = useRef(props.onStep);
  useEffect(() => {
    step.current = props.onStep;
  });
  const stop = () => {
    clearTimeout(timer.current.hold);
    clearInterval(timer.current.rep);
    timer.current = {};
  };
  useEffect(() => stop, []);
  return (
    <button
      className={'btn small ' + props.className}
      aria-label={props.label}
      data-testid={props.testId}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        stop();
        step.current();
        timer.current.hold = window.setTimeout(() => {
          timer.current.rep = window.setInterval(() => step.current(), REPEAT_MS);
        }, HOLD_MS);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      // keyboard (Enter / Space): a click without a pointer press
      onClick={(e) => {
        if (e.detail === 0) step.current();
      }}
    >
      {props.children}
    </button>
  );
}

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
        return (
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
      })}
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
