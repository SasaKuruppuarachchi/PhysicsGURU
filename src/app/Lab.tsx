/** The practicals, behind the "Virtual lab" door: one list by section, with tabs that jump in it. */
import { useEffect, useState } from 'react';
import { useNav } from './nav';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { PracticalCard, SectionIcon } from './PracticalCard';
import { useProgress } from './progress';
import { EXPERIMENTS, PLANNED, SECTIONS, type Section } from '../engine/registry';
import './home.css';

const group = (s: Section) => document.getElementById(`lab-${s}`);

/** The section at the top of the screen (the last one once the list is scrolled to its end). */
function current(): Section {
  const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  if (end && window.scrollY > 0) return SECTIONS[SECTIONS.length - 1]!;
  let at: Section = SECTIONS[0];
  for (const s of SECTIONS) if ((group(s)?.getBoundingClientRect().top ?? 1e9) < 200) at = s;
  return at;
}

export function LabList() {
  const up = useNav((s) => s.up);
  const go = useNav((s) => s.go);
  const t = useT();
  const progress = useProgress();
  const best = progress?.best ?? {};
  const [at, setAt] = useState<Section>(SECTIONS[0]);
  useEffect(() => {
    const on = () => setAt(current());
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <main className="screen lab-list" data-testid="lab-list">
      <div className="lab-bar">
        <header className="lab-head">
          <button
            className="btn icon"
            data-testid="lab-back"
            aria-label={t('nav.back')}
            onClick={up}
          >
            ←
          </button>
          <h1 {...enLang(t('home.lab'))}>{t('home.lab')}</h1>
          {progress && (
            <button
              className="xp-chip"
              onClick={() => go({ name: 'history' })}
              aria-label={t('history.totalXp', { xp: progress.xp })}
            >
              ⭐ {progress.xp} XP
            </button>
          )}
        </header>
        <div className="lab-tabs">
          {SECTIONS.map((s) => (
            <button
              key={s}
              className={`sec-tab ${s}`}
              data-testid={`tab-${s}`}
              aria-current={at === s}
              onClick={() => group(s)?.scrollIntoView({ behavior: 'smooth' })}
            >
              <SectionIcon s={s} /> {t(`home.section.${s}`)}
            </button>
          ))}
        </div>
      </div>
      {SECTIONS.map((s) => {
        const built = EXPERIMENTS.filter((e) => e.section === s);
        if (!built.length) return null;
        return (
          <section key={s} id={`lab-${s}`} className="lab-group" data-testid={`section-${s}`}>
            <h2 className={s}>
              {t(`home.section.${s}`)}
              <span>
                {built.filter((e) => best[e.id] !== undefined).length}/{built.length}
              </span>
            </h2>
            <ul>
              {built.map((e) => (
                <li key={e.id} data-testid={`${e.id}-card`}>
                  <PracticalCard e={e} best={best[e.id]} />
                </li>
              ))}
              {PLANNED.filter((p) => p.section === s).map((p) => (
                <li key={p.number} className="planned" data-testid={`planned-${p.number}`}>
                  <span className="planned-n">{p.number}</span>
                  <span className="planned-title">
                    {t(p.titleKey)} ({t('home.planned')})
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
