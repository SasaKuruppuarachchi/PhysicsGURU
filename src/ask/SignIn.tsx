/** Nobody signed in: what is open anyway, and the forms to join a class, sign in or apply. */
import { useState } from 'react';
import { ASK_LIMITS } from './shared';
import { apiMe } from './store';
import { useAskT, type AskKey } from './i18n';
import { useCall } from './calls';
import { Field, Form, T } from './parts';

const FORMS = ['join', 'login', 'teacher'] as const;
type FormName = (typeof FORMS)[number];

/** `inLab`: over a practical, only what a student needs (the practical goes on under it). */
export function SignedOut({ setup, inLab }: { setup?: boolean; inLab?: boolean }) {
  const t = useAskT();
  const [form, setForm] = useState<FormName | null>(null);
  const [skip, setSkip] = useState(false);
  if (setup && !skip)
    return (
      <>
        <Setup />
        <button
          className="btn"
          data-testid="ask-setup-login"
          onClick={() => {
            setSkip(true);
            setForm('login');
          }}
        >
          <T k="out.login" />
        </button>
      </>
    );
  return (
    <>
      <div className="card" data-testid="ask-open-to-all">
        <p>✓ {t('out.open')}</p>
        <p>{t('out.why')}</p>
        <div className="segmented vertical">
          {FORMS.filter((f) => !inLab || f !== 'teacher').map((f) => (
            <button
              key={f}
              className={'btn' + (f === form ? ' selected' : '')}
              aria-pressed={f === form}
              data-testid={`ask-form-${f}`}
              onClick={() => setForm(f)}
            >
              <T k={`out.${f}`} />
            </button>
          ))}
        </div>
      </div>
      {form === 'join' && <Join />}
      {form === 'login' && <Login />}
      {form === 'teacher' && <Apply />}
    </>
  );
}

function Login() {
  const [username, setUsername] = useState('');
  const [secret, setSecret] = useState('');
  const { busy, error, run } = useCall();
  return (
    <div className="card">
      <Form
        onSubmit={() => void run(() => apiMe('login', { username, secret }))}
        submit="out.login"
        busy={busy}
        error={error}
      >
        <Field
          k="f.username"
          testId="ask-username"
          auto="username"
          max={40}
          value={username}
          onChange={setUsername}
        />
        <Field
          k="f.secret"
          testId="ask-secret"
          type="password"
          auto="current-password"
          max={ASK_LIMITS.password}
          value={secret}
          onChange={setSecret}
        />
      </Form>
    </div>
  );
}

function Join() {
  const t = useAskT();
  const [code, setCode] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [under16, setUnder16] = useState<boolean | null>(null);
  const { busy, error, run } = useCall();
  return (
    <div className="card">
      <Form
        onSubmit={() => void run(() => apiMe('signup/student', { code, username, pin, under16 }))}
        submit="out.join"
        busy={busy}
        error={error}
        disabled={under16 === null}
      >
        <div className="field ask-field" role="radiogroup" aria-label={t('f.age')}>
          <strong>{t('f.age')}</strong>
          <span className="muted">{t('f.age.help')}</span>
          <div className="segmented">
            {([false, true] as const).map((u) => (
              <button
                key={String(u)}
                type="button"
                role="radio"
                aria-checked={under16 === u}
                className={'btn' + (under16 === u ? ' selected' : '')}
                data-testid={u ? 'ask-under16' : 'ask-over16'}
                onClick={() => setUnder16(u)}
              >
                {t(u ? 'f.age.under' : 'f.age.over')}
              </button>
            ))}
          </div>
        </div>
        <Field
          k={under16 ? 'f.invite' : 'f.code'}
          help={under16 ? 'f.invite.help' : 'f.code.help'}
          testId="ask-code"
          max={20}
          value={code}
          onChange={setCode}
        />
        <Field
          k="f.username"
          help="f.username.help"
          testId="ask-username"
          auto="username"
          max={ASK_LIMITS.username}
          value={username}
          onChange={setUsername}
        />
        <Field
          k="f.pin"
          help="f.pin.help"
          testId="ask-pin"
          type="password"
          pin
          auto="new-password"
          max={ASK_LIMITS.pin}
          value={pin}
          onChange={setPin}
        />
      </Form>
    </div>
  );
}

function Apply() {
  const [f, setF] = useState({ fullName: '', school: '', contact: '', username: '', password: '' });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const { busy, error, run } = useCall();
  return (
    <div className="card">
      <Form
        onSubmit={() => void run(() => apiMe('signup/teacher', f))}
        submit="teacher.apply"
        busy={busy}
        error={error}
      >
        <Field
          k="f.fullName"
          testId="ask-full-name"
          auto="name"
          value={f.fullName}
          onChange={set('fullName')}
        />
        <Field k="f.school" testId="ask-school" value={f.school} onChange={set('school')} />
        <Field k="f.contact" testId="ask-contact" value={f.contact} onChange={set('contact')} />
        <UserAndPassword f={f} set={set} />
      </Form>
    </div>
  );
}

function UserAndPassword(p: {
  f: { username: string; password: string };
  set: (k: 'username' | 'password') => (v: string) => void;
  label?: AskKey;
}) {
  return (
    <>
      <Field
        k="f.username"
        testId="ask-username"
        auto="username"
        max={ASK_LIMITS.username}
        value={p.f.username}
        onChange={p.set('username')}
      />
      <Field
        k={p.label ?? 'f.password'}
        testId="ask-password"
        type="password"
        auto="new-password"
        max={ASK_LIMITS.password}
        value={p.f.password}
        onChange={p.set('password')}
      />
    </>
  );
}

/** A student without a class: the code of one. */
export function JoinClass() {
  const [code, setCode] = useState('');
  const { busy, error, run } = useCall();
  return (
    <Form
      onSubmit={() => void run(() => apiMe('join', { code }))}
      submit="out.join"
      busy={busy}
      error={error}
    >
      <Field
        k="f.code"
        help="f.code.help"
        testId="ask-code"
        max={20}
        value={code}
        onChange={setCode}
      />
    </Form>
  );
}

/** `?ask=setup`: the owner makes the one admin account, with the server's setup code. */
function Setup() {
  const t = useAskT();
  const [f, setF] = useState({ code: '', username: '', password: '' });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const { busy, error, run } = useCall();
  return (
    <div className="card" data-testid="ask-setup">
      <h2>
        <T k="admin.title" />
      </h2>
      <Form
        onSubmit={() => void run(() => apiMe('setup', f))}
        submit="save"
        busy={busy}
        error={error}
      >
        <p>{t('admin.help')}</p>
        <Field k="f.setup" testId="ask-code" max={100} value={f.code} onChange={set('code')} />
        <UserAndPassword f={f} set={set} label="f.adminPassword" />
      </Form>
    </div>
  );
}
