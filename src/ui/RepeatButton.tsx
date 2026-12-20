import { useEffect, useRef, type ReactNode } from 'react';

/** hold the button: one step at once, then a step every REPEAT_MS after HOLD_MS */
const HOLD_MS = 400;
const REPEAT_MS = 110;

/** A button that steps once on a tap and keeps stepping while it is held. */
export function RepeatButton(props: {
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
