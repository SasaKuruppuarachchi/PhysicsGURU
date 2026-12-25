/**
 * The "Ask a teacher" screen, from its door on the home screen: the answers of every practical for
 * everybody, and under them what the signed-in student, teacher or admin has to do.
 */
import { useCallback, useEffect, useState } from 'react';
import { useNav } from '../app/nav';
import { TopBar } from '../app/Settings';
import { useT } from '../i18n';
import { inHomeOrder } from '../engine/registry';
import { ASK_SETUP } from './flag';
import { apiMe, codeOf, useAsk } from './store';
import { syncResults } from './sync';
import { enLang, useAskT } from './i18n';
import { Helpline, Loading } from './parts';
import { Board } from './Board';
import { SignedOut } from './SignIn';
import { StudentHome } from './StudentHome';
import { TeacherView } from './TeacherHome';
import { AdminView } from './AdminHome';
import { Account } from './Account';
import './ask.css';

export default function AskScreen() {
  const t = useAskT();
  const at = useT();
  const up = useNav((s) => s.up);
  const me = useAsk((s) => s.me);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    apiMe('me').then(
      () => {
        setError(null);
        void syncResults();
      },
      (e: unknown) => setError(codeOf(e)),
    );
  }, []);
  useEffect(load, [load]);
  // signing in happens far down in a form: show the top of the page that opens instead of it
  const id = me?.id;
  useEffect(() => {
    if (id) window.scrollTo(0, 0);
  }, [id]);
  return (
    <main className="screen ask-screen" data-testid="ask-screen">
      <TopBar title={t('title')} onBack={up} backLabel={at('nav.back')} />
      {me === undefined ? (
        <Loading error={error} again={load} />
      ) : me === null ? (
        <SignedOut setup={ASK_SETUP} />
      ) : me.role === 'student' ? (
        <StudentHome me={me} />
      ) : me.role === 'admin' ? (
        <AdminView />
      ) : me.status === 'pending' ? (
        <p className="card" data-testid="ask-pending">
          ⏳ {t('teacher.wait')}
        </p>
      ) : (
        <TeacherView />
      )}
      <Answers />
      {me && <Account me={me} />}
      <Helpline />
    </main>
  );
}

/** The board of any practical, chosen from a list. */
function Answers() {
  const t = useAskT();
  const at = useT();
  const [exp, setExp] = useState('');
  return (
    <section>
      <h2 {...enLang(t('board.title'))}>{t('board.title')}</h2>
      <label className="field ask-field">
        <strong>{t('board.pick')}</strong>
        <select data-testid="ask-pick" value={exp} onChange={(e) => setExp(e.target.value)}>
          <option value="">–</option>
          {inHomeOrder().map((e) => (
            <option key={e.id} value={e.id}>
              {at(e.numberKey)}: {at(e.shortKey)}
            </option>
          ))}
        </select>
      </label>
      {exp && <Board key={exp} exp={exp} />}
    </section>
  );
}
