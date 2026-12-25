/**
 * The admin's dashboard (D81): what needs a person first, then the numbers (counts, no student
 * names), the switch that closes asking, and tabs for students (D91), teachers, questions, feedback
 * and the log.
 */
import { useState } from 'react';
import { useSettings } from '../app/settings';
import { useT } from '../i18n';
import { experimentById } from '../engine/registry';
import type { AdminFeedback, AdminHome, TeacherRow } from './shared';
import { api } from './store';
import { enLang, useAskT } from './i18n';
import { useCall, useLoad } from './calls';
import { ErrorLine, Loading, SureButton, T } from './parts';
import { DecideButtons, Who } from './Applicants';
import { QuestionCard } from './QuestionCard';
import { FeedbackText } from './Feedback';
import { StudentsTab } from './AdminStudents';

const loadHome = () => api<AdminHome>('admin');

const TABS = ['overview', 'students', 'teachers', 'questions', 'feedback', 'log'] as const;
type Tab = (typeof TABS)[number];
const DAY = 86_400_000;
/** a question should not wait longer than this for its teacher */
const SLOW_DAYS = 2;

export function AdminView() {
  const t = useAskT();
  const lang = useSettings((s) => s.lang);
  const { data, error, again } = useLoad(loadHome);
  const [tab, setTab] = useState<Tab>('overview');
  if (!data) return <Loading error={error} again={again} />;
  const count: Partial<Record<Tab, number>> = {
    teachers: data.teachers.filter((x) => x.status === 'pending').length,
    questions: data.questions.length,
    feedback: data.feedback.filter((f) => f.reported).length,
  };
  return (
    <div className="ask-admin">
      <h2 {...enLang(t('a.title'))}>{t('a.title')}</h2>
      <ErrorLine code={error} />
      <div className="ask-tabs" role="tablist" aria-label={t('a.tabs')}>
        {TABS.map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={k === tab}
            className={'btn' + (k === tab ? ' selected' : '')}
            data-testid={`ask-tab-${k}`}
            onClick={() => setTab(k)}
          >
            <T k={`a.tab.${k}`} />
            {!!count[k] && <b className="ask-count">{count[k]}</b>}
          </button>
        ))}
      </div>
      {tab === 'overview' && <Overview data={data} again={again} open={setTab} />}
      {tab === 'students' && <StudentsTab />}
      {tab === 'questions' && (
        <section>
          <h2>{t('a.watch')}</h2>
          {!data.questions.length && <p className="muted">{t('a.watch.none')}</p>}
          <ul className="ask-list">
            {data.questions.map((q) => (
              <QuestionCard key={`${q.id} ${q.status}`} q={q} onDone={again} />
            ))}
          </ul>
        </section>
      )}
      {tab === 'teachers' && (
        <section>
          <h2 {...enLang(t('a.teachers'))}>{t('a.teachers')}</h2>
          {!!count.teachers && <p>{t('a.check')}</p>}
          {!data.teachers.length && <p className="muted">{t('a.teachers.none')}</p>}
          <ul className="ask-list">
            {data.teachers.map((x) => (
              <Teacher key={x.id} x={x} again={again} />
            ))}
          </ul>
        </section>
      )}
      {tab === 'feedback' && (
        <section>
          <h2 {...enLang(t('a.feedback'))}>{t('a.feedback')}</h2>
          {!data.feedback.length && <p className="muted">{t('a.feedback.none')}</p>}
          <ul className="ask-list">
            {data.feedback.map((f) => (
              <FeedbackItem key={f.id} f={f} again={again} />
            ))}
          </ul>
        </section>
      )}
      {tab === 'log' && (
        <section>
          <h2>{t('a.log')}</h2>
          {/* the action names are the server's own words, for the admin only */}
          <ul className="ask-log card">
            {data.log.map((l, i) => (
              <li key={i}>
                {new Date(l.at).toLocaleString(lang === 'si' ? 'si-LK' : 'en-GB')} · {l.actor} ·{' '}
                <span lang="en">{l.action}</span> {l.target ?? ''} {l.detail ?? ''}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** What needs the admin first, then the numbers, the switch, and where students get stuck. */
function Overview(p: { data: AdminHome; again: () => void; open: (tab: Tab) => void }) {
  const t = useAskT();
  const at = useT();
  const { data } = p;
  const { busy, error, run } = useCall();
  // when the page was opened: a render must not depend on the clock
  const [now] = useState(() => Date.now());
  const pause = (on: boolean) => void run(() => api('pause', { on })).then((ok) => ok && p.again());

  const urgent = data.questions.filter((q) => q.urgent).length;
  const reported = data.questions.filter((q) => !q.urgent).length;
  const flagged = data.feedback.filter((f) => f.reported).length;
  const pending = data.teachers.filter((x) => x.status === 'pending').length;
  const todo: { mark: string; text: string; tab: Tab }[] = [
    ...(urgent
      ? [{ mark: '❗', text: t('a.todo.urgent', { n: urgent }), tab: 'questions' as const }]
      : []),
    ...(reported
      ? [{ mark: '⚑', text: t('a.todo.reported', { n: reported }), tab: 'questions' as const }]
      : []),
    ...(flagged
      ? [{ mark: '⚑', text: t('a.todo.feedback', { n: flagged }), tab: 'feedback' as const }]
      : []),
    ...(pending
      ? [{ mark: '👤', text: t('a.todo.teachers', { n: pending }), tab: 'teachers' as const }]
      : []),
    ...data.teachers.flatMap((x) => {
      const d = x.oldest ? Math.floor((now - Date.parse(x.oldest)) / DAY) : 0;
      return d >= SLOW_DAYS
        ? [
            {
              mark: '⏳',
              text: t('a.todo.slow', { name: x.fullName, d }),
              tab: 'teachers' as const,
            },
          ]
        : [];
    }),
  ];
  return (
    <>
      <section data-testid="ask-todo">
        <h2 {...enLang(t('a.todo'))}>{t('a.todo')}</h2>
        {!todo.length && <p className="card">✓ {t('a.todo.none')}</p>}
        {todo.map((x) => (
          <button key={x.text} className="btn ask-todo" onClick={() => p.open(x.tab)}>
            <span aria-hidden="true">{x.mark}</span>
            <span>{x.text}</span>
            <span aria-hidden="true">→</span>
          </button>
        ))}
      </section>
      <dl className="ask-totals">
        {(['students', 'asked', 'answered', 'sharing'] as const).map((k) => (
          <div key={k} className="card" data-testid={`ask-total-${k}`}>
            <dt>
              <T k={`a.total.${k}`} />
            </dt>
            <dd>{data.totals[k]}</dd>
          </div>
        ))}
      </dl>
      <section className="card">
        <h2 {...enLang(t('a.pause.title'))}>{t('a.pause.title')}</h2>
        <p data-testid="ask-pause-state">
          <strong>
            {data.paused ? '⏸ ' : '✓ '}
            {t(data.paused ? 'a.pause.closed' : 'a.pause.open')}
          </strong>
        </p>
        <p className="muted">{t('a.pause.help')}</p>
        {data.paused ? (
          <button
            className="btn primary"
            data-testid="ask-reopen"
            disabled={busy}
            onClick={() => pause(false)}
          >
            <T k="a.pause.reopen" />
          </button>
        ) : (
          <SureButton
            label="a.pause.close"
            sure={t('a.pause.sure')}
            testId="ask-pause"
            disabled={busy}
            onYes={() => pause(true)}
          />
        )}
        <ErrorLine code={error} />
      </section>
      <section className="card">
        <h2>{t('a.stuck')}</h2>
        {!data.stuck.length && <p className="muted">{t('a.stuck.none')}</p>}
        <ol className="ask-stuck">
          {data.stuck.map((s) => {
            const e = experimentById(s.exp);
            return (
              <li key={`${s.exp} ${s.step}`}>
                <strong>
                  {e ? at(e.numberKey) : s.exp}
                  {s.step !== null && <> · {t('board.step', { n: s.step })}</>}
                </strong>
                <br />
                {t('a.stuck.n', { q: s.questions, v: s.votes })}
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}

function FeedbackItem({ f, again }: { f: AdminFeedback; again: () => void }) {
  const t = useAskT();
  const { busy, error, run } = useCall();
  const settle = (remove: boolean) =>
    void run(() => api('feedback/settle', { id: f.id, remove })).then((ok) => ok && again());
  return (
    <li className="card ask-item" data-testid="ask-admin-feedback">
      {f.reported && (
        <p>
          <strong>⚑ {t('a.feedback.reported')}</strong>
        </p>
      )}
      <p>{t('a.feedback.to', { teacher: f.teacher, student: f.student })}</p>
      <FeedbackText f={f} />
      <ErrorLine code={error} />
      <div className="row">
        {f.reported && (
          <button className="btn" disabled={busy} onClick={() => settle(false)}>
            <T k="t.keep" />
          </button>
        )}
        <SureButton
          label="t.remove"
          sure={t('t.fb.remove.sure')}
          testId="ask-fb-remove"
          disabled={busy}
          onYes={() => settle(true)}
        />
      </div>
    </li>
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
        <Who x={x} />
        <br />
        {x.status === 'pending' ? (
          <strong>⏳ {t('a.pending')}</strong>
        ) : (
          <>
            {x.status === 'blocked' && <strong>✗ {t('a.blocked')} · </strong>}
            {t('a.count', { n: x.students })}
          </>
        )}
        {x.canAccept && (
          <>
            <br />
            <strong data-testid="ask-can-accept">✓ {t('a.canAccept')}</strong>
          </>
        )}
      </p>
      {x.status !== 'pending' && (
        <dl className="ask-facts">
          {(
            [
              ['a.t.waiting', x.waiting],
              ['a.t.answered', x.answered],
              ['a.t.feedback', x.feedback],
              ['a.t.last', x.lastDay?.split('-').reverse().join('/') ?? t('a.t.never')],
            ] as const
          ).map(([k, v]) => (
            <div key={k}>
              <dt>
                <T k={k} />
              </dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {secret && (
        <p role="status" data-testid="ask-new-secret">
          {t('t.reset.done', { name: x.username, secret })}
        </p>
      )}
      <ErrorLine code={error} />
      <div className="row">
        {x.status === 'pending' && <DecideButtons x={x} busy={busy} set={set} />}
        {x.status === 'blocked' && (
          <SureButton
            label="a.accept"
            sure={t('a.accept.sure', { name: x.fullName })}
            testId="ask-teacher-accept"
            disabled={busy}
            onYes={() => set('accept')}
          />
        )}
        {x.status === 'active' && (
          <>
            {x.canAccept ? (
              <button
                className="btn"
                data-testid="ask-teacher-disallow"
                disabled={busy}
                onClick={() => set('disallow')}
              >
                <T k="a.disallow" />
              </button>
            ) : (
              <SureButton
                label="a.allow"
                sure={t('a.allow.sure', { name: x.fullName })}
                testId="ask-teacher-allow"
                disabled={busy}
                onYes={() => set('allow')}
              />
            )}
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
