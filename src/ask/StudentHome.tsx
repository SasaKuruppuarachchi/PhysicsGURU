/** The signed-in student: the class, and what became of the questions they asked. */
import { useT } from '../i18n';
import { experimentById } from '../engine/registry';
import type { Me, MyQuestion } from './shared';
import { api, apiMe } from './store';
import { enLang, useAskT } from './i18n';
import { useCall, useLoad } from './calls';
import { ErrorLine, Loading, SureButton } from './parts';
import { JoinClass } from './SignIn';
import MyFeedback from './Feedback';
import { Sharing } from './Sharing';

export function StudentHome({ me }: { me: Me }) {
  const t = useAskT();
  const { busy, error, run } = useCall();
  return (
    <>
      <section className="card" data-testid="ask-my-class">
        <h2 {...enLang(t('me.class'))}>{t('me.class')}</h2>
        {me.classStatus ? (
          <>
            <p>
              {me.classStatus === 'active' ? '✓ ' : '⏳ '}
              <strong>{me.teacherName}</strong>
              {me.classStatus === 'pending' && <> · {t('me.class.wait')}</>}
            </p>
            <SureButton
              label="me.leave"
              sure={t('me.leave.sure')}
              testId="ask-leave"
              disabled={busy}
              onYes={() => void run(() => apiMe('leave', {}))}
            />
            <ErrorLine code={error} />
          </>
        ) : (
          <>
            <p>{t('me.class.none')}</p>
            <JoinClass />
          </>
        )}
      </section>
      <MyFeedback />
      {me.canAsk && <Sharing me={me} />}
      {/* leaving the class deletes its unanswered questions: load the list again */}
      <Mine key={me.classStatus ?? 'none'} />
    </>
  );
}

const loadMine = () => api<{ questions: MyQuestion[] }>('mine');

function Mine() {
  const t = useAskT();
  const at = useT();
  const { data, error, again } = useLoad(loadMine);
  return (
    <section>
      <h2 {...enLang(t('me.questions'))}>{t('me.questions')}</h2>
      {!data ? (
        <Loading error={error} again={again} />
      ) : !data.questions.length ? (
        <p className="muted">{t('me.questions.none')}</p>
      ) : (
        <ul className="ask-list">
          {data.questions.map((q) => {
            const e = experimentById(q.exp);
            const status = q.status === 'published' && q.answer ? 'answered' : q.status;
            return (
              <li key={q.id} className="card ask-item" data-testid="ask-mine">
                <p className="ask-q">{q.publicText ?? q.text}</p>
                <p className="muted">
                  {e && at(e.numberKey)}
                  {q.step !== null && <> · {t('board.step', { n: q.step })}</>}
                </p>
                <p>
                  <strong>
                    {status === 'answered' ? '✓ ' : status === 'declined' ? '✗ ' : '⏳ '}
                    {t(`me.status.${status}`)}
                  </strong>
                </p>
                {q.reason && <p>{t(`reason.${q.reason}`)}</p>}
                {status === 'answered' && (
                  <div className="ask-a">
                    <p>{q.answer}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
