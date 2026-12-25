/**
 * The admin's students tab (D91): how each practical goes in the results students share, then every
 * student with their levels. A student who does not share has a line without results.
 */
import { useState } from 'react';
import { useT, type CommonKey } from '../i18n';
import { experimentById } from '../engine/registry';
import { SKILLS } from '../progress/levels';
import type { AdminStudent, AdminStudents, PracticalStats } from './shared';
import { api } from './store';
import { enLang, useAskT } from './i18n';
import { useLoad } from './calls';
import { Field, Loading, T } from './parts';
import { StudentProgress } from './StudentProgress';

const load = () => api<AdminStudents>('admin/students');
const date = (s: string) => new Date(s).toLocaleDateString('en-GB');

export function StudentsTab() {
  const t = useAskT();
  const { data, error, again } = useLoad(load);
  const [find, setFind] = useState('');
  if (!data) return <Loading error={error} again={again} />;
  const word = find.trim().toLowerCase();
  const shown = data.students.filter((s) =>
    `${s.username} ${s.teacher ?? ''}`.toLowerCase().includes(word),
  );
  return (
    <>
      <p className="muted">{t('a.s.note')}</p>
      <dl className="ask-totals">
        {(
          [
            ['a.total.students', data.students.length],
            ['a.total.sharing', data.students.filter((s) => s.results !== null).length],
            ['a.s.active', data.active],
          ] as const
        ).map(([k, n]) => (
          <div key={k} className="card" data-testid={k.replace(/\W/g, '-')}>
            <dt>
              <T k={k} />
            </dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      <section className="card">
        <h2 {...enLang(t('a.s.practicals'))}>{t('a.s.practicals')}</h2>
        {!data.practicals.length && <p className="muted">{t('a.s.practicals.none')}</p>}
        <ul className="ask-log">
          {data.practicals.map((p) => (
            <Practical key={p.exp} p={p} />
          ))}
        </ul>
      </section>
      <section>
        <h2 {...enLang(t('a.s.all'))}>{t('a.s.all')}</h2>
        {data.students.length > 5 && (
          <Field k="a.s.find" testId="ask-find" value={find} onChange={setFind} />
        )}
        {!shown.length && (
          <p className="muted">{t(data.students.length ? 'a.s.none' : 't.students.none')}</p>
        )}
        <ul className="ask-list">
          {shown.map((s) => (
            <Student key={s.id} s={s} />
          ))}
        </ul>
      </section>
    </>
  );
}

function Practical({ p }: { p: PracticalStats }) {
  const t = useAskT();
  const at = useT();
  const e = experimentById(p.exp);
  return (
    <li data-testid="ask-practical">
      <strong>{e ? `${at(e.numberKey)}: ${at(e.shortKey)}` : p.exp}</strong>
      <br />
      {t('a.s.row', { n: p.results, s: p.students, e: p.exams })}
      <br />
      <T k="a.s.mean" />:{' '}
      {SKILLS.filter((s) => p.skills[s] !== undefined)
        .map((s) => `${at(`skills.${s}` as CommonKey)} ${Math.round(p.skills[s]! * 100)} %`)
        .join(' · ')}
    </li>
  );
}

function Student({ s }: { s: AdminStudent }) {
  const t = useAskT();
  const [open, setOpen] = useState(false);
  return (
    <li className="card ask-item" data-testid="ask-admin-student">
      <p>
        <strong>{s.username}</strong> · {s.teacher ?? t('a.s.noClass')}
        {s.classStatus === 'pending' && <> · {t('t.new')}</>}
        {s.under16 && <> · {t('t.under16')}</>}
      </p>
      <p className="muted">
        {s.results === null ? t('t.noShare') : t('t.shares', { n: s.results })}
        {s.last && <> · {t('t.last', { d: date(s.last) })}</>}
        {' · '}
        {t('a.s.joined', { d: date(s.joined) })}
      </p>
      {s.results !== null && (
        <button
          className={'btn' + (open ? ' selected' : '')}
          aria-expanded={open}
          data-testid="ask-see"
          onClick={() => setOpen(!open)}
        >
          <T k="t.see" />
        </button>
      )}
      {open && <StudentProgress id={s.id} shares readOnly />}
    </li>
  );
}
