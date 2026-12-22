/** One question as a teacher or the admin handles it: publish, answer, decline, keep, take off. */
import { useState } from 'react';
import { useT } from '../i18n';
import { experimentById } from '../engine/registry';
import { ASK_LIMITS, DECLINE_REASONS, findContact, HELPLINE, type TeacherQuestion } from './shared';
import { api } from './store';
import { useAskT } from './i18n';
import { useCall } from './calls';
import { ErrorLine, Field, Form, SureButton, T } from './parts';

export function QuestionCard({ q, onDone }: { q: TeacherQuestion; onDone: () => void }) {
  const t = useAskT();
  const at = useT();
  const [open, setOpen] = useState(q.status === 'waiting');
  const [declining, setDeclining] = useState(false);
  const [text, setText] = useState(q.publicText ?? q.text);
  const [answer, setAnswer] = useState(q.answer ?? '');
  const { busy, error, run } = useCall();
  const act = (path: string, extra: object = {}) =>
    void run(() => api(`question/${path}`, { id: q.id, ...extra })).then((ok) => ok && onDone());
  const e = experimentById(q.exp);
  const contact = findContact(text) ?? findContact(answer);
  return (
    <li className="card ask-item" data-testid="ask-queue-item">
      {q.urgent && (
        <p className="ask-help urgent">
          <strong>❗ {t('t.urgent', { n: HELPLINE })}</strong>
        </p>
      )}
      {q.reports.length > 0 && (
        <p>
          <strong>⚑ {q.reports.map((r) => t(`report.${r}`)).join(' · ')}</strong>
        </p>
      )}
      <p className="ask-q">{q.text}</p>
      <p className="muted">
        {t('t.from', { name: q.student ?? t('t.gone') })}
        {e && <> · {at(e.numberKey)}</>}
        {q.step !== null && <> · {t('board.step', { n: q.step })}</>}
        {q.votes > 0 && <> · {t('board.votes', { n: q.votes })}</>}
      </p>
      {!open && q.answer && (
        <div className="ask-a">
          <p>{q.answer}</p>
        </div>
      )}
      {open ? (
        <Form
          onSubmit={() => act('publish', { text, answer })}
          submit="t.publish"
          busy={busy}
          error={error}
          disabled={contact !== null}
        >
          <Field
            k="t.public"
            help="t.public.help"
            testId="ask-public"
            rows={2}
            max={ASK_LIMITS.question}
            value={text}
            onChange={setText}
          />
          <Field
            k="t.answer"
            help="t.answer.help"
            testId="ask-answer"
            rows={4}
            max={ASK_LIMITS.answer}
            value={answer}
            onChange={setAnswer}
          />
          <ErrorLine code={contact} />
        </Form>
      ) : (
        <ErrorLine code={error} />
      )}
      <div className="row">
        {!open && (
          <button className="btn" data-testid="ask-edit" onClick={() => setOpen(true)}>
            <T k="t.edit" />
          </button>
        )}
        {q.reports.length > 0 && (
          <button
            className="btn"
            data-testid="ask-keep"
            disabled={busy}
            onClick={() => act('keep')}
          >
            <T k="t.keep" />
          </button>
        )}
        {q.status === 'waiting' ? (
          !declining && (
            <button className="btn" data-testid="ask-decline" onClick={() => setDeclining(true)}>
              <T k="t.decline" />
            </button>
          )
        ) : (
          <SureButton
            label="t.take"
            sure={t('t.take.sure')}
            testId="ask-take"
            disabled={busy}
            onYes={() => act('remove')}
          />
        )}
      </div>
      {declining && (
        <div className="ask-sure" role="group" aria-label={t('t.decline.why')}>
          <p>{t('t.decline.why')}</p>
          <div className="row">
            {DECLINE_REASONS.map((reason) => (
              <button
                key={reason}
                className="btn"
                disabled={busy}
                data-testid={`ask-decline-${reason}`}
                onClick={() => act('decline', { reason })}
              >
                {t(`t.decline.${reason}`)}
              </button>
            ))}
            <button className="btn primary" onClick={() => setDeclining(false)}>
              <T k="close" />
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
