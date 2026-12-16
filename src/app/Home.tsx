import { useNav } from './nav';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { useEffect, useState } from 'react';
import { InstallCard } from './InstallCard';
import { listAttempts } from '../storage/db';

/** Warm the experiment chunk so tapping "Start" is instant (it is precached anyway). */
function prefetchExp26() {
  void import('../experiments/exp26/Exp26');
}

export function Home() {
  const go = useNav((s) => s.go);
  const t = useT();
  const [xp, setXp] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    void listAttempts().then((l) => {
      if (live && l.length) setXp(l.reduce((a, r) => a + r.xp, 0));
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
      <article className="card exp-card" data-testid="exp26-card">
        <p className="exp-number">{t('home.exp26.number')}</p>
        <h3>{t('home.exp26.title')}</h3>
        <button
          className="btn primary big"
          data-testid="start-exp26"
          onPointerEnter={prefetchExp26}
          onFocus={prefetchExp26}
          onClick={() => go({ name: 'experiment', id: 'exp26' })}
        >
          ▶ <span {...enLang(t('home.start'))}>{t('home.start')}</span>
        </button>
      </article>
      <p className="muted" {...enLang(t('home.comingSoon'))}>
        {t('home.comingSoon')}
      </p>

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
