import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from '../i18n';
import { useLab } from '../engine/lab';
import { enLang } from '../i18n/translator';
import { NumPad } from './NumPad';
import { angleText, parseAngle } from './angle';

export interface CalcStepSpec {
  id: string;
  /** translated label */
  label: string;
  unit: string;
  /** the value may be negative (the pad gets a ± key) */
  signed?: boolean;
  /** an angle: typed in degrees and minutes, kept in arc-minutes */
  angle?: boolean;
}

/**
 * The calculation panel: one button per step that opens the number pad, ✓/✗ marks after a check
 * (practice mode), and the Check button. The experiment computes what is right.
 */
export function CalcSteps({
  steps,
  entered,
  marks,
  locked,
  onEnter,
  onCheck,
  fixed,
  below,
}: {
  steps: readonly CalcStepSpec[];
  entered: Readonly<Record<string, number | undefined>>;
  /** right/wrong per step to show, or null (undefined: not checked yet) */
  marks: Readonly<Record<string, boolean | undefined>> | null;
  /** exam mode after the check */
  locked: boolean;
  onEnter: (id: string, v: number) => void;
  onCheck: () => void;
  /** steps that cannot be changed any more (an answer was unlocked) */
  fixed?: Readonly<Record<string, boolean>>;
  /** drawn under a step: its hints (D87) */
  below?: (id: string) => ReactNode;
}) {
  const et = useLab().useExpT();
  const [active, setActive] = useState<CalcStepSpec | null>(null);
  const [value, setValue] = useState('');
  /** the pad opened on an old value: the first digit typed replaces it */
  const [fresh, setFresh] = useState(false);
  const t = useT();
  const padRef = useRef<HTMLDivElement>(null);
  // the pad opens where the step list was: bring its end (Confirm) into view; the value row
  // with the step's name is sticky, so it stays in view too
  useEffect(() => {
    if (active) padRef.current?.scrollIntoView?.({ block: 'end' });
  }, [active]);
  if (active)
    return (
      <div ref={padRef} data-testid="calc-pad">
        <NumPad
          label={`${steps.findIndex((s) => s.id === active.id) + 1}. ${active.label}`}
          unit={active.unit}
          value={value}
          maxLength={9}
          signed={active.signed}
          angle={active.angle}
          onChange={(nv) => {
            if (fresh) {
              setFresh(false);
              if (nv.length > value.length && nv.startsWith(value)) {
                setValue(nv.slice(value.length));
                return;
              }
            }
            setValue(nv);
          }}
          submitLabel={et('reading.confirm')}
          deleteLabel={et('numpad.del')}
          signLabel={et('numpad.sign')}
          onSubmit={() => {
            const v = active.angle ? parseAngle(value) : Number(value);
            if (!value || v === null || !Number.isFinite(v)) return;
            onEnter(active.id, v);
            setActive(null);
            setValue('');
          }}
          onCancel={() => {
            setActive(null);
            setValue('');
          }}
          cancelLabel={t('common.cancel')}
        />
      </div>
    );
  const all = steps.every((s) => entered[s.id] !== undefined);
  return (
    <div className="stack">
      <ol className="calc-steps">
        {steps.map((s, i) => {
          const m = marks?.[s.id];
          const mark = !marks || (below && m === undefined) ? null : m ? '✓' : '✗';
          const v = entered[s.id];
          return (
            <li key={s.id} className={mark ? (mark === '✓' ? 'ok' : 'bad') : undefined}>
              <span className="calc-label">{s.label}</span>
              <button
                className="btn small calc-value"
                data-testid={`calc-${s.id}`}
                disabled={locked || fixed?.[s.id]}
                aria-label={`${i + 1}. ${s.label}`}
                onClick={() => {
                  setValue(v !== undefined ? (s.angle ? angleText(v) : String(v)) : '');
                  setFresh(v !== undefined);
                  setActive(s);
                }}
              >
                {v === undefined
                  ? '—'
                  : s.angle
                    ? angleText(v).replace('-', '−') + '′'
                    : String(v).replace('-', '−')}{' '}
                <small>{s.unit}</small>
              </button>
              {mark && (
                <span
                  className="calc-mark"
                  aria-label={mark === '✓' ? et('calc.markRight') : et('calc.markWrong')}
                >
                  {mark}
                </span>
              )}
              {below?.(s.id)}
            </li>
          );
        })}
      </ol>
      <button
        className="btn primary"
        data-testid="calc-check"
        {...enLang(et('calc.check'))}
        disabled={!all || locked}
        onClick={onCheck}
      >
        {et('calc.check')}
      </button>
    </div>
  );
}
