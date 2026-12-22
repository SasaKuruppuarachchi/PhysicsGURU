/** Small pieces the "Ask a teacher" screens share. */
import { useState, type FormEvent, type ReactNode } from 'react';
import { ASK_LIMITS, HELPLINE } from './shared';
import { enLang, errorKey, useAskT, type AskKey } from './i18n';

/** A label in the current language, marked as English for the screen reader when it is. */
export function T({ k, vars }: { k: AskKey; vars?: Record<string, string | number> }) {
  const s = useAskT()(k, vars);
  return <span {...enLang(s)}>{s}</span>;
}

/** The child helpline: on every screen of the board, stronger after a worrying question. */
export function Helpline({ urgent }: { urgent?: boolean }) {
  const t = useAskT();
  const text = t(urgent ? 'help.urgent' : 'help', { n: '\n' });
  const [before, after] = text.split('\n');
  return (
    <p className={'ask-help' + (urgent ? ' urgent' : '')} role={urgent ? 'alert' : undefined}>
      <span aria-hidden="true">☎ </span>
      {before}
      <a href={`tel:${HELPLINE}`}>{HELPLINE}</a>
      {after}
    </p>
  );
}

export function ErrorLine({ code }: { code: string | null }) {
  const t = useAskT();
  if (!code) return null;
  return (
    <p className="ask-error" role="alert" data-testid="ask-error">
      <span aria-hidden="true">⚠ </span>
      {t(errorKey(code))}
    </p>
  );
}

/** Loading, or why not (with "try again"). */
export function Loading({ error, again }: { error: string | null; again: () => void }) {
  if (!error)
    return (
      <p className="muted">
        <T k="loading" />
      </p>
    );
  return (
    <>
      <ErrorLine code={error} />
      <button className="btn" onClick={again}>
        ↻ <T k="retry" />
      </button>
    </>
  );
}

/** A button that asks once more, in place, before it does something that cannot be undone. */
export function SureButton(props: {
  label: AskKey;
  sure: string;
  onYes: () => void;
  testId?: string;
  disabled?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button
        type="button"
        className="btn"
        data-testid={props.testId}
        disabled={props.disabled}
        onClick={() => setAsking(true)}
      >
        <T k={props.label} />
      </button>
    );
  return (
    <div className="ask-sure" role="group" aria-label={props.sure}>
      <p>{props.sure}</p>
      <div className="row">
        <button
          type="button"
          className="btn"
          data-testid={props.testId && `${props.testId}-yes`}
          onClick={() => {
            setAsking(false);
            props.onYes();
          }}
        >
          <T k="yes" />
        </button>
        <button type="button" className="btn primary" onClick={() => setAsking(false)}>
          <T k="no" />
        </button>
      </div>
    </div>
  );
}

/** A text field with its label and, if any, a line of help under the label. */
export function Field(props: {
  k: AskKey;
  help?: AskKey;
  value: string;
  onChange: (v: string) => void;
  testId: string;
  max?: number;
  type?: 'text' | 'password';
  pin?: boolean;
  auto?: string;
  rows?: number;
  placeholder?: string;
}) {
  const shared = {
    'data-testid': props.testId,
    maxLength: props.max ?? ASK_LIMITS.field,
    value: props.value,
    placeholder: props.placeholder,
    onChange: (e: { target: { value: string } }) => props.onChange(e.target.value),
  };
  return (
    <label className="field ask-field">
      <strong>
        <T k={props.k} />
      </strong>
      {props.help && (
        <span className="muted">
          <T k={props.help} />
        </span>
      )}
      {props.rows ? (
        <textarea rows={props.rows} {...shared} />
      ) : (
        <input
          type={props.type ?? 'text'}
          inputMode={props.pin ? 'numeric' : undefined}
          autoComplete={props.auto ?? 'off'}
          autoCapitalize="none"
          spellCheck={false}
          {...shared}
        />
      )}
    </label>
  );
}

export function Form(props: {
  onSubmit: () => void;
  submit: AskKey;
  busy: boolean;
  error: string | null;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <form
      className="ask-form"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        props.onSubmit();
      }}
    >
      {props.children}
      <ErrorLine code={props.error} />
      <button
        className="btn primary"
        type="submit"
        data-testid="ask-submit"
        disabled={props.busy || props.disabled}
      >
        <T k={props.submit} />
      </button>
    </form>
  );
}
