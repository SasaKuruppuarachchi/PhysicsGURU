/**
 * The question sheet over a practical (its "?" button): what others asked about this step, and
 * the student's own question. Asking needs a class; reading does not.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ASK_LIMITS, findContact } from './shared';
import { api, apiMe, useAsk } from './store';
import { enLang, useAskT } from './i18n';
import { useCall } from './calls';
import { ErrorLine, Field, Form, Helpline } from './parts';
import { Board } from './Board';
import { JoinClass, SignedOut } from './SignIn';
import './ask.css';

export interface AskPlace {
  exp: string;
  title: string;
  stage: string;
  step: number;
}

const close = () => useAsk.setState({ sheet: false });

export default function AskSheet({ place }: { place: AskPlace }) {
  const t = useAskT();
  useEffect(() => {
    // who is signed in; without a connection the board still opens
    if (useAsk.getState().me === undefined) apiMe('me').catch(() => useAsk.setState({ me: null }));
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  // on the page itself, above the lab's fixed buttons
  return createPortal(
    <div className="ask-backdrop" onClick={close}>
      <div
        className="ask-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ask-title"
        data-testid="ask-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="ask-sheet-head">
          <h2 id="ask-title" {...enLang(t('title'))}>
            {t('title')}
          </h2>
          <button
            className="btn icon"
            data-testid="ask-close"
            aria-label={t('close')}
            onClick={close}
          >
            <span aria-hidden="true">✕</span>
          </button>
        </header>
        <p className="muted">
          {place.title} · {t('board.step', { n: place.step })}
        </p>
        <Ask place={place} />
        <h3 {...enLang(t('board.title'))}>{t('board.title')}</h3>
        <Board exp={place.exp} stage={place.stage} />
        <Helpline />
      </div>
    </div>,
    document.body,
  );
}

/** What was typed stays while the lab is open: a dropped connection loses nothing. */
let draft = '';

function Ask({ place }: { place: AskPlace }) {
  const t = useAskT();
  const me = useAsk((s) => s.me);
  const [text, setText] = useState(draft);
  const [sent, setSent] = useState<'no' | 'sent' | 'urgent'>('no');
  const { busy, error, run } = useCall();
  // teachers and the admin only read here
  if (me === undefined || (me && me.role !== 'student')) return null;
  // signing in happens here, so that an unfinished practical is not lost
  if (!me) return <SignedOut inLab />;
  if (!me.canAsk)
    return (
      <div className="card" data-testid="ask-gate">
        <p>{me.classStatus ? t('ask.wait', { teacher: me.teacherName ?? '' }) : t('ask.join')}</p>
        {!me.classStatus && <JoinClass />}
      </div>
    );
  if (me.paused)
    return (
      <p className="card" data-testid="ask-paused">
        ⏸ {t('ask.paused')}
      </p>
    );
  const change = (v: string) => {
    draft = v;
    setText(v);
    setSent('no');
  };
  const contact = findContact(text);
  const send = () =>
    void run(async () => {
      const r = await api<{ urgent: boolean }>('ask', {
        exp: place.exp,
        stage: place.stage,
        step: place.step,
        text,
      });
      change('');
      setSent(r.urgent ? 'urgent' : 'sent');
    });
  return (
    <Form
      onSubmit={send}
      submit="ask.send"
      busy={busy}
      error={error}
      disabled={text.trim().length < 8 || contact !== null}
    >
      <Field
        k="ask.text"
        testId="ask-text"
        rows={3}
        max={ASK_LIMITS.question}
        placeholder={t('ask.placeholder')}
        value={text}
        onChange={change}
      />
      <ErrorLine code={contact} />
      <p className="muted">{t('ask.rules')}</p>
      {sent !== 'no' && (
        <p role="status" data-testid="ask-sent">
          ✓ {t('ask.sent')}
        </p>
      )}
      {sent === 'urgent' && <Helpline urgent />}
    </Form>
  );
}
