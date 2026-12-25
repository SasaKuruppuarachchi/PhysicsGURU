/**
 * One student's shared results: levels and results, and for the class teacher the feedback form.
 * The admin reads the same without writing (D91).
 */
import { useCallback, useState } from 'react';
import { useT, type CommonKey } from '../i18n';
import { experimentById } from '../engine/registry';
import { SKILLS } from '../progress/levels';
import { SkillsCard } from '../progress/SkillsCard';
import { ASK_LIMITS, findContact, type StudentView } from './shared';
import { api } from './store';
import { enLang, useAskT } from './i18n';
import { useCall, useLoad } from './calls';
import { ErrorLine, Field, Form, Loading, SureButton } from './parts';
import { FeedbackText } from './Feedback';

export function StudentProgress(props: { id: string; shares: boolean; readOnly?: boolean }) {
  const { id, shares, readOnly } = props;
  const t = useAskT();
  const at = useT();
  const { data, error, again } = useLoad(
    useCallback(() => api<StudentView>(`student?id=${id}`), [id]),
  );
  const { error: failed, run } = useCall();
  if (!data) return <Loading error={error} again={again} />;
  const date = (s: string) => new Date(s).toLocaleDateString('en-GB');
  return (
    <div data-testid="ask-progress">
      {shares &&
        (data.results.length ? (
          <>
            <SkillsCard results={data.results} />
            <details>
              <summary {...enLang(t('t.results'))}>
                {t('t.results')} ({data.results.length})
              </summary>
              <ul className="ask-log">
                {data.results.map((r) => {
                  const e = experimentById(r.exp);
                  return (
                    <li key={r.id}>
                      <strong>{e ? at(e.numberKey) : r.exp}</strong> · {date(r.finishedAt)}
                      {r.mode === 'exam' && <> · {t('t.exam')}</>}
                      <br />
                      {SKILLS.filter((s) => r.scores[s] !== undefined)
                        .map(
                          (s) =>
                            `${at(`skills.${s}` as CommonKey)} ${Math.round(r.scores[s]! * 100)} %`,
                        )
                        .join(' · ')}
                    </li>
                  );
                })}
              </ul>
            </details>
          </>
        ) : (
          <p className="muted">{t('t.noResults')}</p>
        ))}
      {shares && !readOnly && <Write id={id} onSent={again} />}
      {data.feedback.length > 0 && (
        <>
          <h3 {...enLang(t('t.fb.sent'))}>{t('t.fb.sent')}</h3>
          <ErrorLine code={failed} />
          {data.feedback.map((f) => (
            <div key={f.id}>
              <p className="muted">
                {date(f.createdAt)}
                {readOnly && <> · {f.teacher}</>}
              </p>
              <FeedbackText f={f} />
              {!readOnly && (
                <SureButton
                  label="t.remove"
                  sure={t('t.fb.remove.sure')}
                  onYes={() =>
                    void run(() => api('feedback/settle', { id: f.id, remove: true })).then(
                      (ok) => ok && again(),
                    )
                  }
                />
              )}
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function Write({ id, onSent }: { id: string; onSent: () => void }) {
  const t = useAskT();
  const [good, setGood] = useState('');
  const [next, setNext] = useState('');
  const { busy, error, run } = useCall();
  const contact = findContact(good) ?? findContact(next);
  return (
    <>
      <h3 {...enLang(t('t.fb.write'))}>{t('t.fb.write')}</h3>
      <p className="muted">{t('t.fb.help')}</p>
      <Form
        onSubmit={() =>
          void run(() => api('feedback/send', { id, good, next })).then((ok) => {
            if (!ok) return;
            setGood('');
            setNext('');
            onSent();
          })
        }
        submit="t.fb.send"
        busy={busy}
        error={error}
        disabled={contact !== null || good.trim().length < 5 || next.trim().length < 5}
      >
        <Field
          k="fb.good"
          testId="ask-fb-good"
          rows={2}
          max={ASK_LIMITS.feedback}
          value={good}
          onChange={setGood}
        />
        <Field
          k="fb.next"
          testId="ask-fb-next"
          rows={2}
          max={ASK_LIMITS.feedback}
          value={next}
          onChange={setNext}
        />
        <ErrorLine code={contact} />
      </Form>
    </>
  );
}
