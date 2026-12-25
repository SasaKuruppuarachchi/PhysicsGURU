/**
 * The detailed theory animations outside the lab (D78): their door on the home screen, the list by
 * section, and one of them full screen. No three.js until one is opened.
 */
import { lazy, Suspense } from 'react';
import { useNav } from './nav';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { EXPERIMENTS, SECTIONS, type ExperimentEntry } from '../engine/registry';
import { STUDIES } from '../engine/studies';
import { CURIOUS } from '../engine/curious';
import { TopBar } from './Settings';
import './study-list.css';

const StudyView = lazy(() => import('../ui/StudyView'));

export function StudyDoor() {
  const t = useT();
  const go = useNav((s) => s.go);
  return (
    <button
      className="study-door"
      data-testid="open-studies"
      onClick={() => go({ name: 'studies' })}
    >
      <span className="study-door-icon" aria-hidden="true">
        ▶
      </span>
      <span>
        <strong {...enLang(t('study.list'))}>{t('study.list')}</strong>
        {t('study.list.sub')}
      </span>
      <span aria-hidden="true">→</span>
    </button>
  );
}

export function StudyList() {
  const t = useT();
  const up = useNav((s) => s.up);
  return (
    <main className="screen lab-list" data-testid="study-list">
      <TopBar title={t('study.list')} onBack={up} backLabel={t('nav.back')} />
      <p>{t('study.list.intro')}</p>
      {SECTIONS.map((s) => {
        const list = EXPERIMENTS.filter((e) => e.section === s && STUDIES[e.id]);
        if (!list.length) return null;
        return (
          <section key={s} className="lab-group">
            <h2 className={s}>{t(`home.section.${s}`)}</h2>
            <ul>
              {list.map((e) => (
                <li key={e.id}>
                  <StudyCard e={e} />
                  {CURIOUS[e.id] && <CuriousDoor id={e.id} />}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}

function CuriousDoor({ id }: { id: string }) {
  const t = useT();
  const go = useNav((s) => s.go);
  return (
    <button
      className="btn curious-door"
      data-testid={`curious-${id}`}
      onClick={() => go({ name: 'curious', id })}
    >
      🔭 <span {...enLang(t('curious.title'))}>{t('curious.title')}</span>
    </button>
  );
}

function StudyCard({ e }: { e: ExperimentEntry }) {
  const t = useT();
  const go = useNav((s) => s.go);
  const { parts, minutes } = STUDIES[e.id]!;
  return (
    <button
      className={`practical ${e.section}`}
      data-testid={`study-${e.id}`}
      onClick={() => go({ name: 'study', id: e.id })}
    >
      <img src={`/thumbs/${e.id}.webp`} alt="" loading="lazy" />
      <span className="practical-text">
        <strong>{t(e.shortKey)}</strong>
        <br />
        <span className="muted">{t('study.length', { p: parts, m: minutes })}</span>
      </span>
      <span aria-hidden="true">▶</span>
    </button>
  );
}

export function StudyScreen({ id }: { id: string }) {
  const up = useNav((s) => s.up);
  const go = useNav((s) => s.go);
  return (
    <Suspense fallback={null}>
      <StudyView
        id={id}
        onClose={up}
        onPractical={() => go({ name: 'experiment', id })}
        onCurious={() => go({ name: 'curious', id })}
      />
    </Suspense>
  );
}
