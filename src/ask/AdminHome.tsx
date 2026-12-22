/** The admin: who may teach here, reported and urgent questions of every class, and the log. */
import { useState } from 'react';
import { useSettings } from '../app/settings';
import type { AdminHome, TeacherRow } from './shared';
import { api } from './store';
import { enLang, useAskT } from './i18n';
import { useCall, useLoad } from './calls';
import { ErrorLine, Loading, SureButton } from './parts';
import { QuestionCard } from './QuestionCard';

const loadHome = () => api<AdminHome>('admin');

export function AdminView() {
  const t = useAskT();
  const lang = useSettings((s) => s.lang);
  const { data, error, again } = useLoad(loadHome);
  if (!data) return <Loading error={error} again={again} />;
  return (
    <>
      <ErrorLine code={error} />
      <section>
        <h2>{t('a.watch')}</h2>
        {!data.questions.length && <p className="muted">{t('a.watch.none')}</p>}
        <ul className="ask-list">
          {data.questions.map((q) => (
            <QuestionCard key={`${q.id} ${q.status}`} q={q} onDone={again} />
          ))}
        </ul>
      </section>
      <section>
        <h2 {...enLang(t('a.teachers'))}>{t('a.teachers')}</h2>
        {data.teachers.some((x) => x.status === 'pending') && <p>{t('a.check')}</p>}
        {!data.teachers.length && <p className="muted">{t('a.teachers.none')}</p>}
        <ul className="ask-list">
          {data.teachers.map((x) => (
            <Teacher key={x.id} x={x} again={again} />
          ))}
        </ul>
      </section>
      <details className="card">
        <summary>{t('a.log')}</summary>
        {/* the action names are the server's own words, for the admin only */}
        <ul className="ask-log">
          {data.log.map((l, i) => (
            <li key={i}>
              {new Date(l.at).toLocaleString(lang === 'en' ? 'en-GB' : 'si-LK')} · {l.actor} ·{' '}
              <span lang="en">{l.action}</span> {l.target ?? ''} {l.detail ?? ''}
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

function Teacher({ x, again }: { x: TeacherRow; again: () => void }) {
  const t = useAskT();
  const { busy, error, run } = useCall();
  const [secret, setSecret] = useState<string | null>(null);
  const set = (to: string) =>
    void run(() => api('teacher/set', { id: x.id, to })).then((ok) => ok && again());
  return (
    <li className="card ask-item" data-testid="ask-teacher">
      <p>
        <strong>{x.fullName}</strong> ({x.username})
        <br />
        {x.school} · {x.contact}
        <br />
        {x.status === 'pending' ? (
          <strong>⏳ {t('a.pending')}</strong>
        ) : (
          <>
            {x.status === 'blocked' && <strong>✗ {t('a.blocked')} · </strong>}
            {t('a.count', { n: x.students })}
          </>
        )}
      </p>
      {secret && (
        <p role="status" data-testid="ask-new-secret">
          {t('t.reset.done', { name: x.username, secret })}
        </p>
      )}
      <ErrorLine code={error} />
      <div className="row">
        {x.status !== 'active' && (
          <SureButton
            label="a.accept"
            sure={t('a.accept.sure', { name: x.fullName })}
            testId="ask-teacher-accept"
            disabled={busy}
            onYes={() => set('accept')}
          />
        )}
        {x.status === 'pending' && (
          <SureButton
            label="a.reject"
            sure={t('a.reject.sure')}
            disabled={busy}
            onYes={() => set('reject')}
          />
        )}
        {x.status === 'active' && (
          <>
            <SureButton
              label="a.reset"
              sure={t('t.reset.sure', { name: x.fullName })}
              disabled={busy}
              onYes={() =>
                void run(async () => {
                  const r = await api<{ secret: string }>('teacher/set', { id: x.id, to: 'reset' });
                  setSecret(r.secret);
                })
              }
            />
            <SureButton
              label="a.block"
              sure={t('a.block.sure', { name: x.fullName })}
              testId="ask-teacher-block"
              disabled={busy}
              onYes={() => set('block')}
            />
          </>
        )}
      </div>
    </li>
  );
}
