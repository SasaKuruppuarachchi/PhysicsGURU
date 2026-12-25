import { lazy, Suspense } from 'react';
import { useNav } from './nav';
import { FONT_SIZES, useSettings } from './settings';
import { usePwa } from './pwa';
import { useT } from '../i18n';
import { play } from '../ui/sound';
import { LANGS, enLang } from '../i18n/translator';
import { steamTemperature } from '../sim/environment';
import { ASK_ON } from '../ask/flag';

const AccountSettings = ASK_ON ? lazy(() => import('../ask/Account')) : null;

export function Settings() {
  const t = useT();
  const up = useNav((s) => s.up);
  const s = useSettings();
  const persisted = usePwa((p) => p.persisted);

  return (
    <main className="screen">
      <TopBar title={t('settings.title')} onBack={() => up()} backLabel={t('nav.back')} />

      {AccountSettings && (
        <Suspense fallback={null}>
          <AccountSettings />
        </Suspense>
      )}
      <section className="card">
        <h3 id="lang-label" {...enLang(t('settings.language'))}>
          {t('settings.language')}
        </h3>
        <div className="segmented" role="radiogroup" aria-labelledby="lang-label">
          {LANGS.map((l) => (
            <button
              key={l}
              role="radio"
              aria-checked={s.lang === l}
              disabled={l === 'ta'}
              className={'btn' + (s.lang === l ? ' selected' : '')}
              onClick={() => s.set({ lang: l })}
            >
              {t(`settings.lang.${l}`)}
              {l === 'ta' && <small> ({t('settings.comingSoon')})</small>}
            </button>
          ))}
        </div>
        {s.lang === 'sien' && <p className="muted">{t('settings.lang.sienHelp')}</p>}
      </section>

      <section className="card">
        <h3 id="mode-label" {...enLang(t('settings.mode'))}>
          {t('settings.mode')}
        </h3>
        <div className="segmented vertical" role="radiogroup" aria-labelledby="mode-label">
          {(['practice', 'exam'] as const).map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={s.mode === m}
              className={'btn' + (s.mode === m ? ' selected' : '')}
              {...enLang(t(`settings.mode.${m}`))}
              onClick={() => s.set({ mode: m })}
            >
              {t(`settings.mode.${m}`)}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h3 id="font-label" {...enLang(t('settings.font'))}>
          {t('settings.font')}
        </h3>
        <div className="segmented font-sizes" role="radiogroup" aria-labelledby="font-label">
          {FONT_SIZES.map((px) => (
            <button
              key={px}
              role="radio"
              aria-checked={s.fontPx === px}
              aria-label={`${px} px`}
              data-testid={`font-${px}`}
              className={'btn' + (s.fontPx === px ? ' selected' : '')}
              onClick={() => s.set({ fontPx: px })}
            >
              <span style={{ fontSize: `${px}px` }} aria-hidden="true">
                අ A
              </span>
            </button>
          ))}
        </div>
        <p className="muted">{t('settings.font.help')}</p>
      </section>
      <section className="card">
        <Toggle
          label={t('settings.lite')}
          on={s.liteMode}
          onChange={(v) => s.set({ liteMode: v })}
          t={t}
        />
        <p className="muted">{t('settings.lite.help')}</p>
        <Toggle
          label={t('settings.sound')}
          on={s.sound}
          onChange={(v) => {
            s.set({ sound: v });
            if (v) play('ok'); // a short sample of what the cues sound like
          }}
          t={t}
        />
      </section>

      <section className="card">
        <label className="field">
          <span>{t('settings.altitude')}</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={2500}
            step={50}
            value={s.altitudeM}
            onChange={(e) =>
              s.set({ altitudeM: Math.max(0, Math.min(2500, Number(e.target.value) || 0)) })
            }
          />
        </label>
        <p className="muted">{t('settings.altitude.help')}</p>
        <p>{t('settings.boilingPoint', { t: steamTemperature(s.altitudeM).toFixed(1) })}</p>
      </section>

      <section className="card">
        <h3>{t('settings.storage')}</h3>
        <p>{persisted ? t('settings.storage.persisted') : t('settings.storage.notPersisted')}</p>
        <p className="muted">
          {t('settings.version')}: {__APP_VERSION__}
        </p>
      </section>
    </main>
  );
}

export function TopBar(props: { title: string; onBack: () => void; backLabel: string }) {
  return (
    <header className="topbar">
      <button className="btn icon" onClick={props.onBack} aria-label={props.backLabel}>
        ←
      </button>
      <h1 {...enLang(props.title)}>{props.title}</h1>
    </header>
  );
}

function Toggle(props: {
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
  t: ReturnType<typeof useT>;
}) {
  return (
    <button
      className="toggle"
      role="switch"
      aria-checked={props.on}
      onClick={() => props.onChange(!props.on)}
    >
      <span {...enLang(props.label)}>{props.label}</span>
      <span className={'switch' + (props.on ? ' on' : '')} aria-hidden="true" />
      <span className="switch-text">{props.on ? props.t('on.on') : props.t('on.off')}</span>
    </button>
  );
}
