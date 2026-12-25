/**
 * The account: its type, sign out, change the PIN or password; a student can also delete it. On the
 * "Ask a teacher" screen and in the settings (D91).
 */
import { useCallback, useEffect, useState } from 'react';
import { useNav } from '../app/nav';
import { ASK_LIMITS, type Me } from './shared';
import { api, apiMe, codeOf, useAsk } from './store';
import { rememberedRole } from './flag';
import { enLang, useAskT } from './i18n';
import { useCall } from './calls';
import { ErrorLine, Field, Form, Loading, SureButton, T } from './parts';
import './ask.css';

/** In the settings. The server is asked only on a device where somebody was signed in. */
export default function AccountSettings() {
  const t = useAskT();
  const go = useNav((s) => s.go);
  const me = useAsk((s) => s.me);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    if ((rememberedRole() ?? 'guest') === 'guest') return;
    apiMe('me').then(
      () => setError(null),
      (e: unknown) => setError(codeOf(e)),
    );
  }, []);
  useEffect(load, [load]);
  if (me) return <Account me={me} inSettings />;
  const type = me === null ? 'guest' : (rememberedRole() ?? 'guest');
  return (
    <section className="card" data-testid="account-settings">
      <h3 {...enLang(t('me.account'))}>{t('me.account')}</h3>
      <AccountType type={type} />
      {type === 'guest' ? (
        <button className="btn" data-testid="account-sign-in" onClick={() => go({ name: 'ask' })}>
          <T k="me.signin" /> →
        </button>
      ) : (
        <Loading error={error} again={load} />
      )}
    </section>
  );
}

function AccountType({ type, waiting }: { type: Me['role'] | 'guest'; waiting?: boolean }) {
  const t = useAskT();
  return (
    <>
      <p>
        <T k="me.type" />:{' '}
        <strong data-testid="account-type" data-type={type}>
          <T k={`role.${type}`} />
        </strong>
      </p>
      <p className="muted">{t(waiting ? 'teacher.wait' : `role.${type}.what`)}</p>
    </>
  );
}

export function Account({ me, inSettings }: { me: Me; inSettings?: boolean }) {
  const t = useAskT();
  const go = useNav((s) => s.go);
  const { busy, error, run } = useCall();
  const [changing, setChanging] = useState(false);
  return (
    <section className="card" data-testid={inSettings && 'account-settings'}>
      {inSettings ? (
        <h3 {...enLang(t('me.account'))}>{t('me.account')}</h3>
      ) : (
        <h2 {...enLang(t('me.account'))}>{t('me.account')}</h2>
      )}
      <p>
        <strong data-testid="ask-me">{me.username}</strong>
      </p>
      <AccountType type={me.role} waiting={me.status === 'pending'} />
      {me.canAccept && <p data-testid="account-can-accept">✓ {t('me.canAccept')}</p>}
      <div className="row">
        {inSettings && (
          <button
            className="btn primary"
            data-testid="account-open"
            onClick={() => go({ name: 'ask' })}
          >
            <T k={`role.${me.role}.open`} /> →
          </button>
        )}
        <button
          className="btn"
          data-testid="ask-logout"
          disabled={busy}
          onClick={() => void run(() => apiMe('logout', {}))}
        >
          <T k="me.logout" />
        </button>
        {!changing && (
          <button className="btn" onClick={() => setChanging(true)}>
            <T k="me.password" />
          </button>
        )}
        {me.role === 'student' && (
          <SureButton
            label="me.delete"
            sure={t('me.delete.sure')}
            testId="ask-delete"
            disabled={busy}
            onYes={() => void run(() => apiMe('delete', {}))}
          />
        )}
      </div>
      <ErrorLine code={error} />
      {changing && <ChangeSecret pin={me.role === 'student'} onDone={() => setChanging(false)} />}
    </section>
  );
}

function ChangeSecret({ pin, onDone }: { pin: boolean; onDone: () => void }) {
  const [old, setOld] = useState('');
  const [secret, setSecret] = useState('');
  const { busy, error, run } = useCall();
  return (
    <Form
      onSubmit={() => void run(() => api('password', { old, secret })).then((ok) => ok && onDone())}
      submit="save"
      busy={busy}
      error={error}
    >
      <Field
        k="f.old"
        testId="ask-old"
        type="password"
        auto="current-password"
        max={ASK_LIMITS.password}
        value={old}
        onChange={setOld}
      />
      <Field
        k="f.new"
        help={pin ? 'f.pin.help' : undefined}
        testId="ask-new"
        type="password"
        pin={pin}
        auto="new-password"
        max={pin ? ASK_LIMITS.pin : ASK_LIMITS.password}
        value={secret}
        onChange={setSecret}
      />
    </Form>
  );
}
