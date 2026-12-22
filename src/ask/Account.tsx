/** The signed-in account: sign out, change the PIN or password; a student can also delete it. */
import { useState } from 'react';
import { ASK_LIMITS, type Me } from './shared';
import { api, apiMe } from './store';
import { enLang, useAskT } from './i18n';
import { useCall } from './calls';
import { ErrorLine, Field, Form, SureButton, T } from './parts';

export function Account({ me }: { me: Me }) {
  const t = useAskT();
  const { busy, error, run } = useCall();
  const [changing, setChanging] = useState(false);
  return (
    <section className="card">
      <h2 {...enLang(t('me.account'))}>{t('me.account')}</h2>
      <p>
        <strong data-testid="ask-me">{me.username}</strong>
      </p>
      <div className="row">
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
