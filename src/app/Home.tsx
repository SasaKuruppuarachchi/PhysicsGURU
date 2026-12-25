/**
 * Home: the door to the virtual lab (a picture of the real 3D bench, no three.js here), and after
 * the first result the next practical and the XP. Other kinds of material get a door of their own
 * beside it (see D70).
 */
import { useState } from 'react';
import { useNav } from './nav';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { InstallCard } from './InstallCard';
import { StudyDoor } from './StudyScreens';
import { PracticalCard, SectionIcon } from './PracticalCard';
import { suggestNext, useProgress } from './progress';
import { EXPERIMENTS, SECTIONS } from '../engine/registry';
import { ASK_ON } from '../ask/flag';
import { useAskT } from '../ask/i18n';
import { useAsk, useRole } from '../ask/store';
import './home.css';

const OPEN_MS = 280;

export function Home() {
  const go = useNav((s) => s.go);
  const t = useT();
  const ask = useAskT();
  const newFeedback = useAsk((s) => s.me?.newFeedback ?? 0);
  const role = useRole();
  const door = role === 'admin' ? 'a.title' : 'title';
  const progress = useProgress();
  const [opening, setOpening] = useState(false);
  const next = progress ? suggestNext(progress.last, progress.best) : undefined;
  const open = () => {
    if (opening) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go({ name: 'lab' });
    setOpening(true);
    window.setTimeout(() => go({ name: 'lab' }), OPEN_MS);
  };
  return (
    <main className="screen home">
      <header className="home-header">
        <img src="/icons/logo-128.webp" alt="" width={52} height={52} />
        <div className="home-name">
          <h1>
            <span lang="en">Physics</span>
            <span {...enLang(t('app.guru'))}>{t('app.guru')}</span>
          </h1>
          <p className="tagline">{t('app.subject')}</p>
        </div>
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

      <button className={'door' + (opening ? ' open' : '')} data-testid="open-lab" onClick={open}>
        <img className="door-pic" src="/thumbs/hero.webp" alt="" />
        <span className="door-plate">
          <span className="door-title" role="heading" aria-level={2} {...enLang(t('home.lab'))}>
            {t('home.lab')}
          </span>
          <span className="door-sections">
            {SECTIONS.map((s) => (
              <span key={s} className={`sec-tile ${s}`}>
                <b>
                  <SectionIcon s={s} /> {EXPERIMENTS.filter((e) => e.section === s).length}
                </b>
                {t(`home.section.${s}`)}
              </span>
            ))}
          </span>
          <span className="btn primary big door-cta" {...enLang(t('home.open'))}>
            {t('home.open')} →
          </span>
        </span>
      </button>

      {ASK_ON && (
        <button className="door-ask" data-testid="open-ask" onClick={() => go({ name: 'ask' })}>
          <span className="door-ask-icon" aria-hidden="true">
            {role === 'admin' ? '📋' : '💬'}
          </span>
          <span>
            <strong {...enLang(ask(door))}>{ask(door)}</strong>
            {newFeedback > 0
              ? `★ ${ask('fb.title')} (${newFeedback})`
              : ask(role === 'admin' ? 'role.admin.what' : 'door')}
          </span>
          <span aria-hidden="true">→</span>
        </button>
      )}

      {progress && (
        <section className="home-next" aria-label={t('home.next')}>
          <div className="home-next-head">
            <h2 {...enLang(t('home.next'))}>{next ? t('home.next') : ''}</h2>
            <button
              className="xp-chip"
              data-testid="home-xp"
              onClick={() => go({ name: 'history' })}
              aria-label={`${t('history.totalXp', { xp: progress.xp })}, ${
                progress.streak > 1 ? `${t('reward.streak')} ${progress.streak}, ` : ''
              }${t('home.done', {
                n: progress.done,
                total: EXPERIMENTS.length,
              })}`}
            >
              ⭐ {progress.xp} XP{progress.streak > 1 && ` · 🔥 ${progress.streak}`} ·{' '}
              {progress.done}/{EXPERIMENTS.length}
            </button>
          </div>
          {next && <PracticalCard e={next} best={progress.best[next.id]} testId="next" />}
        </section>
      )}

      <StudyDoor />

      <InstallCard />

      <nav className="bottom-nav">
        <button className="btn" data-testid="nav-history" onClick={() => go({ name: 'history' })}>
          📊 <span {...enLang(t('nav.history'))}>{t('nav.history')}</span>
        </button>
        <button className="btn" data-testid="nav-settings" onClick={() => go({ name: 'settings' })}>
          ⚙️ <span {...enLang(t('nav.settings'))}>{t('nav.settings')}</span>
        </button>
      </nav>
    </main>
  );
}
