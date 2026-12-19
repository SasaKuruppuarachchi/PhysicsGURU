import { useNav } from './nav';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { useEffect, useState } from 'react';
import { InstallCard } from './InstallCard';
import { Stars } from '../ui/Stars';
import { stars } from '../sim/scoring';
import { listAttempts } from '../storage/db';
import { EXPERIMENTS, PLANNED, SECTIONS, type ExperimentEntry } from '../engine/registry';

export function Home() {
  const go = useNav((s) => s.go);
  const t = useT();
  const [xp, setXp] = useState<number | null>(null);
  const [best, setBest] = useState<Record<string, number>>({});
  useEffect(() => {
    let live = true;
    void listAttempts().then((l) => {
      if (!live || !l.length) return;
      setXp(l.reduce((a, r) => a + r.xp, 0));
      // the best total (0..1) of each experiment, for its card
      const b: Record<string, number> = {};
      for (const r of l) b[r.experimentId] = Math.max(b[r.experimentId] ?? 0, r.total);
      setBest(b);
    });
    return () => {
      live = false;
    };
  }, []);
  return (
    <main className="screen home">
      <header className="home-header">
        <img src="/icons/logo-128.webp" alt="" width={56} height={56} />
        <div>
          <h1>
            <span lang="en">Physics</span>
            <span {...enLang(t('app.guru'))}>{t('app.guru')}</span>
          </h1>
          <p className="tagline">
            {t('app.subject')} <span {...enLang(t('app.labs'))}>{t('app.labs')}</span>
          </p>
        </div>
        {xp !== null && (
          <button
            className="xp-chip"
            data-testid="home-xp"
            onClick={() => go({ name: 'history' })}
            aria-label={t('history.totalXp', { xp })}
          >
            ⭐ {xp} XP
          </button>
        )}
        <button
          className="btn icon about-btn"
          data-testid="nav-about"
          aria-label={t('nav.about')}
          title={t('nav.about')}
          onClick={() => go({ name: 'about' })}
        >
          <span aria-hidden="true">i</span>
        </button>
      </header>

      <InstallCard />

      <h2>{t('home.experiments')}</h2>
      {SECTIONS.map((sec) => {
        const built = EXPERIMENTS.filter((e) => e.section === sec);
        if (!built.length) return null;
        return (
          <section key={sec} className="home-section" data-testid={`section-${sec}`}>
            <h3 className="home-section-title">{t(`home.section.${sec}`)}</h3>
            {built.map((e) => (
              <ExperimentCard best={best[e.id]} key={e.id} e={e} />
            ))}
          </section>
        );
      })}

      {PLANNED.length > 0 && (
        <details className="planned-box" data-testid="planned">
          <summary {...enLang(t('home.planned'))}>
            {t('home.planned')} ({PLANNED.length})
          </summary>
          {SECTIONS.map((sec) => {
            const planned = PLANNED.filter((p) => p.section === sec);
            if (!planned.length) return null;
            return (
              <section key={sec} aria-label={t(`home.section.${sec}`)}>
                <h4 className="home-section-title">{t(`home.section.${sec}`)}</h4>
                <ul className="planned-list">
                  {planned.map((p) => (
                    <li key={p.number} className="planned" data-testid={`planned-${p.number}`}>
                      <span className="planned-n">{p.number}</span>
                      <span className="planned-title">{t(p.titleKey)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </details>
      )}

      <nav className="bottom-nav">
        <button className="btn" data-testid="nav-history" onClick={() => go({ name: 'history' })}>
          📊 <span {...enLang(t('nav.history'))}>{t('nav.history')}</span>
        </button>
        <button className="btn" onClick={() => go({ name: 'settings' })}>
          ⚙️ <span {...enLang(t('nav.settings'))}>{t('nav.settings')}</span>
        </button>
      </nav>
    </main>
  );
}

function ExperimentCard({ e, best }: { e: ExperimentEntry; best?: number }) {
  const go = useNav((s) => s.go);
  const t = useT();
  // Warm the chunk so tapping "Start" is instant (it is precached anyway).
  const prefetch = () => void e.load();
  return (
    <article className="card exp-card" data-testid={`${e.id}-card`}>
      <p className="exp-number">{t(e.numberKey)}</p>
      <h3>{t(e.titleKey)}</h3>
      {best !== undefined && (
        <p className="exp-best" data-testid={`${e.id}-best`}>
          <Stars n={stars(best)} label={t('home.best', { p: Math.round(best * 100) })} />{' '}
          <span {...enLang(t('home.best'))}>{t('home.best', { p: Math.round(best * 100) })}</span>
        </p>
      )}
      <button
        className="btn primary big"
        data-testid={`start-${e.id}`}
        onPointerEnter={prefetch}
        onFocus={prefetch}
        onClick={() => go({ name: 'experiment', id: e.id })}
      >
        ▶ <span {...enLang(t('home.start'))}>{t('home.start')}</span>
      </button>
    </article>
  );
}
