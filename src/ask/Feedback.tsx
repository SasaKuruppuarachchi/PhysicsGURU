/** The teacher's feedback as the student reads it: before any score, both halves in words. */
import { useCallback, useEffect } from 'react';
import type { Feedback } from './shared';
import { api, apiMe, useAsk } from './store';
import { rememberedRole } from './flag';
import { enLang, useAskT } from './i18n';
import { useCall, useLoad } from './calls';
import { ErrorLine, Loading, SureButton } from './parts';
import './ask.css';

export function FeedbackText({ f }: { f: Pick<Feedback, 'good' | 'next'> }) {
  const t = useAskT();
  return (
    <div className="ask-a">
      <strong>👍 {t('fb.good')}</strong>
      <p>{f.good}</p>
      <strong>→ {t('fb.next')}</strong>
      <p>{f.next}</p>
    </div>
  );
}

const load = () => api<{ feedback: Feedback[] }>('feedback');

/** `quiet`: on "My results", which works without the server: says nothing when there is none. */
export default function MyFeedback({ quiet = false }: { quiet?: boolean }) {
  const me = useAsk((s) => s.me);
  useEffect(() => {
    // offline, who is signed in stays unknown: it is not the same as signed out
    if (quiet && useAsk.getState().me === undefined && rememberedRole() !== 'guest')
      apiMe('me').catch(() => undefined);
  }, [quiet]);
  return me?.role === 'student' ? <List quiet={quiet} /> : null;
}

function List({ quiet }: { quiet: boolean }) {
  const t = useAskT();
  const { data, error, again } = useLoad(load);
  const { error: failed, run } = useCall();
  const unread = data?.feedback.some((f) => !f.seen) ?? false;
  useEffect(() => {
    if (!unread) return;
    void api('feedback/seen', {}).then(
      () => useAsk.setState((s) => ({ me: s.me && { ...s.me, newFeedback: 0 } })),
      () => undefined, // stays "new" for the next time
    );
  }, [unread]);
  const report = useCallback(
    (id: string) => void run(() => api('feedback/report', { id })).then((ok) => ok && again()),
    [run, again],
  );
  if (!data) return quiet ? null : <Loading error={error} again={again} />;
  if (!data.feedback.length) return null;
  return (
    <section data-testid="ask-feedback">
      <h2 {...enLang(t('fb.title'))}>{t('fb.title')}</h2>
      <ErrorLine code={failed} />
      <ul className="ask-list">
        {data.feedback.map((f) => (
          <li key={f.id} className="card ask-item">
            <p>
              {!f.seen && <strong {...enLang(t('fb.new'))}>★ {t('fb.new')} · </strong>}
              {f.teacher} · {new Date(f.createdAt).toLocaleDateString('en-GB')}
            </p>
            <FeedbackText f={f} />
            {f.reported ? (
              <p role="status">⚑ {t('fb.reported')}</p>
            ) : (
              <SureButton
                label="fb.report"
                sure={t('fb.report.sure')}
                testId="ask-fb-report"
                onYes={() => report(f.id)}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
