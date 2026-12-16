import { lazy, Suspense, useEffect, useState } from 'react';
import { Canvas, events } from '@react-three/fiber';
import { useNav } from '../../app/nav';
import { useSettings } from '../../app/settings';
import { DEBUG } from '../../app/debug';
import { useT } from '../../i18n';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useRun } from './run';
import { useExpT } from './i18n';
import { ReadingOverlay } from './ReadingOverlay';
import { CutButtons } from './ui/CutButtons';
import { StagePanel } from './ui/StagePanel';
import { startAttempt } from './flow';
import { askConfirm, useGame } from './game';
import { formatClock } from '../../ui/controls';
import { STAGES } from './stages';
import { play } from '../../ui/sound';
import { resetUserView } from '../../apparatus/viewControls';
import { onlyRendered } from '../../apparatus/pickFilter';
import { STAGE_IDS } from './content';
import './exp26.css';

const DebugPanel = DEBUG ? lazy(() => import('../../debug/ScenePanel')) : null;

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Lazily loaded experiment entry point: the 3D lab with HTML overlays. */
export default function Exp26() {
  const t = useT();
  const et = useExpT();
  const go = useNav((s) => s.go);
  const lite = useSettings((s) => s.liteMode);
  const liteSuggested = useSettings((s) => s.liteSuggested);
  const setSettings = useSettings((s) => s.set);
  const suggestLite = useRun((s) => s.suggestLite);
  const stage = useGame((s) => s.stage);
  const mode = useGame((s) => s.mode);
  const viewChanged = useRun((s) => s.viewChanged);
  // One short hint about looking around, until the first gesture (or 8 s).
  const [viewHint, setViewHint] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setViewHint(false), 8000);
    return () => window.clearTimeout(id);
  }, []);
  const mod = STAGES[stage];
  // The graph, notebook and results cover the 3D view: stop rendering (and the sim) meanwhile.
  const paused = !!mod.Overlay || !!mod.fullScreen;

  // Optional sound cues (off by default): feedback, new stage.
  useEffect(
    () =>
      useGame.subscribe((g, prev) => {
        if (g.feedback && g.feedback !== prev.feedback)
          play(g.feedback.tone === 'ok' ? 'ok' : 'warn');
        if (g.stage !== prev.stage && g.stage !== 'setup' && g.stage !== 'results') play('stage');
      }),
    [],
  );

  useEffect(() => {
    startAttempt(
      DEBUG ? Number(new URLSearchParams(location.search).get('seed')) || undefined : undefined,
    );
  }, []);

  const leave = async () => {
    const g = useGame.getState();
    if (g.stage === 'setup' || g.stage === 'results' || (await askConfirm('leave.confirm')))
      go({ name: 'home' });
  };

  const dpr = lite ? 1 : Math.min(1.5, window.devicePixelRatio || 1);

  return (
    <div className="exp" data-testid="exp26-screen">
      {webglAvailable() ? (
        <Canvas
          className="exp-canvas"
          dpr={dpr}
          frameloop={paused ? 'never' : 'always'}
          shadows={!lite}
          gl={{ antialias: !lite, powerPreference: 'high-performance', alpha: false }}
          events={(store) => ({ ...events(store), filter: onlyRendered })}
          camera={{ fov: FOV, near: 0.005, far: 6, position: [0, 0.5, 1] }}
          // key: remount the renderer when lite mode changes (antialias is fixed at creation)
          key={lite ? 'lite' : 'full'}
        >
          <Scene lite={lite} />
        </Canvas>
      ) : (
        <p className="card">{et('webgl.missing')}</p>
      )}

      <header className="exp-top">
        <button
          className="btn icon"
          data-testid="leave"
          onClick={() => void leave()}
          aria-label={t('nav.back')}
        >
          ←
        </button>
        <h1>{et('title')}</h1>
        {mode === 'exam' && <span className="mode-chip">{t('history.mode.exam')}</span>}
        {viewChanged && !paused && (
          <button
            className="btn icon view-reset"
            data-testid="view-reset"
            aria-label={et('view.reset')}
            title={et('view.reset')}
            onClick={() => {
              resetUserView();
              useRun.setState({ viewChanged: false });
            }}
          >
            ⟲
          </button>
        )}
      </header>
      {STAGE_IDS.indexOf(stage) < STAGE_IDS.indexOf('graph') && <StopwatchHud />}

      {mod.fullScreen ? (
        <div className="results-screen">
          <mod.Panel />
        </div>
      ) : (
        <>
          <ReadingOverlay />
          <CutButtons />
          {mod.Overlay && (
            <div className="stage-overlay">
              <mod.Overlay />
            </div>
          )}
          <StagePanel />
        </>
      )}

      {viewHint && !viewChanged && !paused && (
        <p className="view-hint" role="status">
          {et('view.hint')}
        </p>
      )}

      {suggestLite && !lite && !liteSuggested && (
        <div className="toast" role="status">
          <span>{et('lite.suggest')}</span>
          <button
            className="btn primary"
            onClick={() => setSettings({ liteMode: true, liteSuggested: true })}
          >
            {et('lite.enable')}
          </button>
          <button className="btn" onClick={() => setSettings({ liteSuggested: true })}>
            {et('lite.dismiss')}
          </button>
        </div>
      )}

      {DebugPanel && (
        <Suspense fallback={null}>
          <DebugPanel />
        </Suspense>
      )}
    </div>
  );
}

function StopwatchHud() {
  const et = useExpT();
  const start = useRun((s) => s.stopwatchStart);
  const t = useRun((s) => s.hudTick);
  if (start === null) return null;
  const elapsed = Math.max(0, t - start);
  // one turn of the hand per minute, as on the bench stopwatch
  const a = ((elapsed % 60) / 60) * 2 * Math.PI;
  return (
    <output className="hud-stopwatch" aria-label={et('stopwatch')} data-testid="hud-stopwatch">
      <svg viewBox="-50 -50 100 100" width="72" height="72" aria-hidden="true">
        <circle r="47" className="sw-rim" />
        <circle r="42" className="sw-face" />
        {Array.from({ length: 60 }, (_, i) => {
          const q = (i / 60) * 2 * Math.PI;
          const r0 = i % 5 === 0 ? 33 : 37;
          return (
            <line
              key={i}
              x1={Math.sin(q) * r0}
              y1={-Math.cos(q) * r0}
              x2={Math.sin(q) * 41}
              y2={-Math.cos(q) * 41}
              className={i % 5 === 0 ? 'sw-tick major' : 'sw-tick'}
            />
          );
        })}
        <line x1="0" y1="6" x2={Math.sin(a) * 36} y2={-Math.cos(a) * 36} className="sw-hand" />
        <circle r="3.5" className="sw-hub" />
      </svg>
      <span className="sw-digits">{formatClock(elapsed)}</span>
    </output>
  );
}
