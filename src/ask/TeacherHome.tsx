/** The teacher: the class code, who wants to join, and the class's questions. */
import { useState } from 'react';
import type { StudentRow, TeacherHome, TeacherQuestion } from './shared';
import { api } from './store';
import { enLang, useAskT, type AskKey } from './i18n';
import { useCall, useLoad } from './calls';
import { ErrorLine, Loading, SureButton, T } from './parts';
import { QuestionCard } from './QuestionCard';
import { StudentProgress } from './StudentProgress';

const GROUPS: { k: AskKey; has: (q: TeacherQuestion) => boolean }[] = [
  { k: 't.hidden', has: (q) => q.status === 'hidden' },
  { k: 't.waiting', has: (q) => q.status === 'waiting' },
  { k: 't.unanswered', has: (q) => q.status === 'published' && !q.answer },
  { k: 't.answered', has: (q) => q.status === 'published' && !!q.answer },
];

const loadHome = () => api<TeacherHome>('teacher');

export function TeacherView() {
  const t = useAskT();
  const { data, error, again } = useLoad(loadHome);
  if (!data) return <Loading error={error} again={again} />;
  return (
    <>
      <ErrorLine code={error} />
      <section>
        <h2 {...enLang(t('t.queue'))}>{t('t.queue')}</h2>
        {!data.questions.length && <p className="muted">{t('t.queue.none')}</p>}
        {GROUPS.map(({ k, has }) => {
          const qs = data.questions.filter(has);
          if (!qs.length) return null;
          return (
            <div key={k}>
              <h3 {...enLang(t(k))}>
                {t(k)} ({qs.length})
              </h3>
              <ul className="ask-list">
                {qs.map((q) => (
                  <QuestionCard key={`${q.id} ${q.status}`} q={q} onDone={again} />
                ))}
              </ul>
            </div>
          );
        })}
      </section>
      <Students data={data} again={again} />
    </>
  );
}

function Students({ data, again }: { data: TeacherHome; again: () => void }) {
  const t = useAskT();
  const { busy, error, run } = useCall();
  const waiting = data.students.some((s) => s.classStatus === 'pending');
  return (
    <section>
      <h2 {...enLang(t('t.students'))}>{t('t.students')}</h2>
      <div className="card">
        <strong {...enLang(t('t.code'))}>{t('t.code')}</strong>
        <p className="ask-code" data-testid="ask-class-code">
          {data.code.slice(0, 3)}-{data.code.slice(3)}
        </p>
        <p className="muted">{t('t.code.help')}</p>
        <SureButton
          label="t.code.new"
          sure={t('t.code.sure')}
          disabled={busy}
          onYes={() => void run(() => api('class/code', {})).then((ok) => ok && again())}
        />
        <ErrorLine code={error} />
      </div>
      {waiting && <p>{t('t.accept.help')}</p>}
      {!data.students.length && <p className="muted">{t('t.students.none')}</p>}
      <ul className="ask-list">
        {data.students.map((s) => (
          <Student key={s.id} s={s} again={again} />
        ))}
      </ul>
    </section>
  );
}

function Student({ s, again }: { s: StudentRow; again: () => void }) {
  const t = useAskT();
  const { busy, error, run } = useCall();
  const [consent, setConsent] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const pending = s.classStatus === 'pending';
  const act = (path: string, extra: object = {}) =>
    void run(() => api(`student/${path}`, { id: s.id, ...extra })).then((ok) => ok && again());
  return (
    <li className="card ask-item" data-testid="ask-student">
      <p>
        <strong>{s.username}</strong>
        {pending && <> · {t('t.new')}</>}
        {s.under16 && <> · {t('t.under16')}</>}
      </p>
      {!pending && (
        <p className="muted">
          {s.results === null ? t('t.noShare') : t('t.shares', { n: s.results })}
          {s.last && <> · {t('t.last', { d: new Date(s.last).toLocaleDateString('en-GB') })}</>}
        </p>
      )}
      {pending && s.under16 && (
        <label className="ask-check">
          <input
            type="checkbox"
            data-testid="ask-consent"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span>{t('t.consent')}</span>
        </label>
      )}
      {secret && (
        <p role="status" data-testid="ask-new-secret">
          {t('t.reset.done', { name: s.username, secret })}
        </p>
      )}
      <ErrorLine code={error} />
      <div className="row">
        {pending ? (
          <button
            className="btn primary"
            data-testid="ask-accept"
            disabled={busy || (s.under16 && !consent)}
            onClick={() => act('accept', { consent })}
          >
            <T k="t.accept" />
          </button>
        ) : (
          <>
            <button
              className={'btn' + (open ? ' selected' : '')}
              aria-expanded={open}
              data-testid="ask-see"
              onClick={() => setOpen(!open)}
            >
              <T k="t.see" />
            </button>
            <SureButton
              label="t.reset"
              sure={t('t.reset.sure', { name: s.username })}
              testId="ask-reset"
              disabled={busy}
              onYes={() =>
                void run(async () => {
                  setSecret((await api<{ secret: string }>('student/reset', { id: s.id })).secret);
                })
              }
            />
          </>
        )}
        <SureButton
          label="t.remove"
          sure={t('t.remove.sure', { name: s.username })}
          testId="ask-remove"
          disabled={busy}
          onYes={() => act('remove')}
        />
      </div>
      {open && <StudentProgress id={s.id} shares={s.results !== null} />}
    </li>
  );
}
