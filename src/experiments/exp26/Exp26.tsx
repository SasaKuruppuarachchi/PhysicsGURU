import { lazy, Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { useNav } from '../../app/nav';
import { useSettings } from '../../app/settings';
import { DEBUG } from '../../app/debug';
import { useT } from '../../i18n';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useRun } from './run';
import { useExpT } from './i18n';
import { ReadingOverlay } from './ReadingOverlay';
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
  const altitude = useSettings((s) => s.altitudeM);
  const suggestLite = useRun((s) => s.suggestLite);
  const reset = useRun((s) => s.reset);

  useEffect(() => {
    reset(undefined, altitude);
  }, [reset, altitude]);

  const dpr = lite ? 1 : Math.min(1.5, window.devicePixelRatio || 1);

  return (
    <div className="exp" data-testid="exp26-screen">
      {webglAvailable() ? (
        <Canvas
          className="exp-canvas"
          dpr={dpr}
          shadows={!lite}
          gl={{ antialias: !lite, powerPreference: 'high-performance', alpha: false }}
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
          onClick={() => go({ name: 'home' })}
          aria-label={t('nav.back')}
        >
          ←
        </button>
        <h1>{et('title')}</h1>
      </header>

      <ReadingOverlay />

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
