import { lazy, Suspense, useEffect } from 'react';
import { useNav } from './nav';
import { useSettings } from './settings';
import { Home } from './Home';
import { Settings } from './Settings';
import { About } from './About';
import { History } from './History';
import { UpdateToast } from './UpdateToast';
import { useT } from '../i18n';
import { htmlLang } from '../i18n/translator';

// The experiment (three.js, R3F, scene, stages) is a separate chunk, loaded from the home screen.
const Exp26 = lazy(() => import('../experiments/exp26/Exp26'));

export function App() {
  const screen = useNav((s) => s.screen);
  const lang = useSettings((s) => s.lang);
  const t = useT();

  useEffect(() => {
    document.documentElement.lang = htmlLang(lang);
    document.title = 'Physics' + t('app.guru');
  }, [lang, t]);

  return (
    <>
      {screen.name === 'home' && <Home />}
      {screen.name === 'settings' && <Settings />}
      {screen.name === 'about' && <About />}
      {screen.name === 'history' && <History />}
      {screen.name === 'experiment' && (
        <Suspense fallback={<div className="loading">{t('home.loading')}</div>}>
          <Exp26 />
        </Suspense>
      )}
      <UpdateToast />
    </>
  );
}
