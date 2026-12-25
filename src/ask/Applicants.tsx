/** People who want to teach here: for the admin, and for a teacher the admin lets accept them (D93). */
import type { Applicant } from './shared';
import { api } from './store';
import { enLang, useAskT } from './i18n';
import { useCall } from './calls';
import { ErrorLine, SureButton } from './parts';

/** Who it is, and how to check that. */
export function Who({ x }: { x: Applicant }) {
  return (
    <>
      <strong>{x.fullName}</strong> ({x.username})
      <br />
      {x.school} · {x.contact}
    </>
  );
}

export function DecideButtons(p: {
  x: Applicant;
  busy: boolean;
  set: (to: 'accept' | 'reject') => void;
}) {
  const t = useAskT();
  return (
    <>
      <SureButton
        label="a.accept"
        sure={t('a.accept.sure', { name: p.x.fullName })}
        testId="ask-teacher-accept"
        disabled={p.busy}
        onYes={() => p.set('accept')}
      />
      <SureButton
        label="a.reject"
        sure={t('a.reject.sure')}
        testId="ask-teacher-reject"
        disabled={p.busy}
        onYes={() => p.set('reject')}
      />
    </>
  );
}

/** On the page of a teacher with the right. */
export function Applicants({ list, again }: { list: Applicant[]; again: () => void }) {
  const t = useAskT();
  return (
    <section data-testid="ask-applicants">
      <h2 {...enLang(t('t.applicants'))}>{t('t.applicants')}</h2>
      <p>{t(list.length ? 'a.check' : 't.applicants.none')}</p>
      <ul className="ask-list">
        {list.map((x) => (
          <Item key={x.id} x={x} again={again} />
        ))}
      </ul>
    </section>
  );
}

function Item({ x, again }: { x: Applicant; again: () => void }) {
  const { busy, error, run } = useCall();
  const set = (to: string) =>
    void run(() => api('teacher/set', { id: x.id, to })).then((ok) => ok && again());
  return (
    <li className="card ask-item" data-testid="ask-applicant">
      <p>
        <Who x={x} />
      </p>
      <ErrorLine code={error} />
      <div className="row">
        <DecideButtons x={x} busy={busy} set={set} />
      </div>
    </li>
  );
}
