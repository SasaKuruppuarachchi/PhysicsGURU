import { lazy, Suspense, useEffect, type ComponentType, type LazyExoticComponent } from 'react';
import { EXPERIMENTS } from '../engine/registry';
import { useNav } from './nav';
import { useSettings } from './settings';
import { Home } from './Home';
import { LabList } from './Lab';
import { StudyList, StudyScreen } from './StudyScreens';
import { Settings } from './Settings';
import { About } from './About';
import { History } from './History';
import { UpdateToast } from './UpdateToast';
import { FeedbackButton } from '../feedback/FeedbackButton';
import { useT } from '../i18n';
import { htmlLang } from '../i18n/translator';
import { askOn } from '../ask/flag';

// Each experiment (three.js, R3F, scene, stages) is a separate chunk, loaded from the home screen.
const LABS: Record<string, LazyExoticComponent<ComponentType>> = Object.fromEntries(
  EXPERIMENTS.map((e) => [e.id, lazy(e.load)]),
);

// a student who chose to share results (D79): send what is waiting; for anybody else, nothing
if (askOn()) void import('../ask/sync').then((m) => m.syncIfSharing());

const AskScreen = lazy(() => import('../ask/AskScreen'));
const CuriousView = lazy(() => import('../ui/CuriousView'));

function Lab({ id }: { id: string }) {
  const t = useT();
  const Exp = LABS[id];
  if (!Exp) return null;
  return (
    <Suspense fallback={<div className="loading">{t('home.loading')}</div>}>
      <Exp />
    </Suspense>
  );
}

export function App() {
  const screen = useNav((s) => s.screen);
  const lang = useSettings((s) => s.lang);
  const go = useNav((s) => s.go);
  const up = useNav((s) => s.up);
  const t = useT();

  useEffect(() => {
    document.documentElement.lang = htmlLang(lang);
    document.title = 'Physics' + t('app.guru');
  }, [lang, t]);

  return (
    <>
      {screen.name === 'home' && <Home />}
      {screen.name === 'lab' && <LabList />}
      {screen.name === 'studies' && <StudyList />}
      {screen.name === 'study' && <StudyScreen id={screen.id} />}
      {screen.name === 'curious' && (
        <Suspense fallback={<div className="loading">{t('home.loading')}</div>}>
          <CuriousView
            id={screen.id}
            onClose={up}
            onPractical={() => go({ name: 'experiment', id: screen.id })}
          />
        </Suspense>
      )}
      {screen.name === 'settings' && <Settings />}
      {screen.name === 'about' && <About />}
      {screen.name === 'history' && <History />}
      {screen.name === 'ask' && (
        <Suspense fallback={<div className="loading">{t('home.loading')}</div>}>
          <AskScreen />
        </Suspense>
      )}
      {screen.name === 'experiment' && <Lab id={screen.id} key={screen.id} />}
      <UpdateToast />
      <FeedbackButton />
    </>
  );
}
