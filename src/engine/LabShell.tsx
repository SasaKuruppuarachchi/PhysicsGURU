/**
 * The lab screen every experiment uses: 3D canvas, top bar (back, title, exam chip, view reset),
 * stage overlay or full-screen stage, the stage panel, the "look around" hint, the lite-mode
 * suggestion and the ?debug=1 panel. The experiment passes its scene and its own HTML overlays.
 */
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { Canvas, events } from '@react-three/fiber';
import { useStore } from 'zustand';
import { setLeaveGuard, useNav } from '../app/nav';
import { useSettings } from '../app/settings';
import { DEBUG } from '../app/debug';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { play } from '../ui/sound';
import { StagePanel } from '../ui/StagePanel';
import { resetUserView } from '../apparatus/viewControls';
import { onlyRendered } from '../apparatus/pickFilter';
import { useFeedback } from '../feedback/store';
import { askConfirmIn } from './session';
import type { Theory } from './theory';
import { TheoryPlayer } from '../ui/TheoryPlayer';
import { STUDIES } from './studies';
import { LabContext, type LabBinding } from './lab';
import { webglAvailable } from './webgl';
import { resetLabView, useLabView } from './labView';
import { askOn } from '../ask/flag';
import { useAsk } from '../ask/store';
import { useAskT } from '../ask/i18n';
import { quiet } from '../sound/player';
import { SoundButton } from '../sound/SoundButton';
import '../ui/lab.css';

const DebugPanel = DEBUG ? lazy(() => import('../debug/ScenePanel')) : null;

const AskSheet = lazy(() => import('../ask/AskSheet'));
/** the detailed theory animation (D78), opened from step 1 or from the results */
const StudyView = lazy(() => import('../ui/StudyView'));
/** "Still curious?" (D94), opened from the end of that animation or from the results */
const CuriousView = lazy(() => import('../ui/CuriousView'));

export interface LabShellProps {
  binding: LabBinding;
  /** the experiment's scene (inside the Canvas); receives lite mode */
  Scene: ComponentType<{ lite: boolean }>;
  fov: number;
  /** HTML over the 3D view while a stage with a 3D view is current (reading view, eye buttons, HUD) */
  overlays?: ReactNode;
  /** experiment rows in the ?debug=1 panel (lazy, loaded only with the flag) */
  DebugExtra?: ComponentType;
  /** starts the practical's effect sounds and returns the stop (D83); shows the loudspeaker */
  listen?: () => () => void;
  /** the theory intro (lazy): plays by itself the first time, later from its button in step 1 */
  theory?: () => Promise<{ default: Theory }>;
}

/** Plays by itself on the first visit; never with ?debug=1, unless ?theory=1 asks for it. */
function autoTheory(id: string): boolean {
  if (new URLSearchParams(location.search).get('theory') === '1') return true;
  return !DEBUG && webglAvailable() && !useSettings.getState().theorySeen.includes(id);
}

export function LabShell(props: LabShellProps) {
  return (
    <LabContext.Provider value={props.binding}>
      <Shell {...props} />
    </LabContext.Provider>
  );
}

function Shell({ binding, Scene, fov, overlays, DebugExtra, theory, listen }: LabShellProps) {
  const t = useT();
  const et = binding.useExpT();
  const up = useNav((s) => s.up);
  const lite = useSettings((s) => s.liteMode);
  const liteSuggested = useSettings((s) => s.liteSuggested);
  const setSettings = useSettings((s) => s.set);
  const suggestLite = useLabView((s) => s.suggestLite);
  // never over an open number pad: the offer waits until the reading is entered (round 11)
  const padOpen = useLabView((s) => s.padOpen);
  const viewChanged = useLabView((s) => s.viewChanged);
  const sheet = useLabView((s) => s.sheet);
  const stage = useStore(binding.session, (s) => s.stage);
  const mode = useStore(binding.session, (s) => s.mode);
  const first = binding.ids[0];
  // One short hint about looking around, until the first gesture (or 8 s).
  const [viewHint, setViewHint] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setViewHint(false), 8000);
    return () => window.clearTimeout(id);
  }, []);
  // The theory intro: 'film' (only the film is drawn), 'over' (its last frame stands over the lab
  // while the lab draws its first ones), 'leaving' (it fades), then the lab alone.
  const [film, setFilm] = useState<Theory | null>(null);
  const [phase, setPhase] = useState<'film' | 'over' | 'leaving' | 'lab'>(() =>
    theory && autoTheory(binding.id) ? 'film' : 'lab',
  );
  useEffect(() => {
    if (phase !== 'film' || film) return;
    let live = true;
    void theory?.().then((m) => live && setFilm(m.default));
    return () => {
      live = false;
    };
  }, [phase, film, theory]);
  const filmDone = useCallback(() => {
    const { theorySeen, set } = useSettings.getState();
    if (!theorySeen.includes(binding.id)) set({ theorySeen: [...theorySeen, binding.id] });
    setPhase('over');
  }, [binding.id]);
  useEffect(() => {
    if (phase !== 'over' && phase !== 'leaving') return;
    const id = window.setTimeout(
      () => setPhase(phase === 'over' ? 'leaving' : 'lab'),
      phase === 'over' ? 900 : 450,
    );
    return () => window.clearTimeout(id);
  }, [phase]);
  const showLab = phase !== 'film';
  const studying = useLabView((s) => s.studying);
  const curious = useLabView((s) => s.curious);
  const study = STUDIES[binding.id] && (
    <button
      type="button"
      className="btn study-open"
      data-testid="study-open"
      onClick={() => useLabView.setState({ studying: true })}
    >
      🎓 <span {...enLang(t('study.open'))}>{t('study.open')}</span>
    </button>
  );
  const mod = binding.stages[stage];
  if (!mod) throw new Error(`unknown stage ${stage}`);
  // The graph, notebook and results cover the 3D view: stop rendering (and the sim) meanwhile.
  // An open report panel pauses too, so nothing runs on while the tester writes.
  const fbOpen = useFeedback((s) => s.open);
  const askT = useAskT();
  const askOpen = useAsk((s) => s.sheet);
  useEffect(() => () => useAsk.setState({ sheet: false }), []);
  const paused = !!mod.Overlay || !!mod.fullScreen || fbOpen || askOpen || studying || curious;

  // the practical is heard once its film is over, and not under a graph, a sheet or a lesson
  // (a "What if?" on the curious page listens for itself)
  useEffect(() => (showLab && !curious ? listen?.() : undefined), [listen, showLab, curious]);
  useEffect(() => {
    if (listen && paused) quiet();
  }, [listen, paused]);

  // Where the tester is, for the 🐞 report (taken when the panel opens).
  const title = et('title');
  useEffect(() => {
    useFeedback.setState({
      probe: {
        title,
        where: () => {
          const g = binding.session.getState();
          const run = binding.run?.getState() as { seed?: unknown } | undefined;
          return {
            exp: binding.id,
            stage: g.stage,
            step: binding.ids.indexOf(g.stage) + 1,
            steps: binding.ids.length,
            mode: g.mode,
            ...(typeof run?.seed === 'number' ? { seed: run.seed } : {}),
            hintsUsed: g.hintsUsed,
            restarts: g.restarts,
            ...(g.feedback ? { feedback: g.feedback.key } : {}),
            ...(g.notice ? { notice: g.notice.lines[0]?.key } : {}),
            ...(g.confirm ? { confirm: g.confirm.key } : {}),
          };
        },
        state: () => {
          // the per-stage snapshots repeat the state many times over: leave them out
          const game: Record<string, unknown> = { ...binding.session.getState() };
          delete game.snapshot;
          delete game.snapshots;
          return { game, run: binding.run?.getState() };
        },
      },
    });
    return () => useFeedback.setState({ probe: null });
  }, [binding, title]);

  // Optional sound cues (off by default): feedback, new stage (not the first or a full-screen one).
  useEffect(
    () =>
      binding.session.subscribe((g, prev) => {
        if (g.feedback && g.feedback !== prev.feedback)
          play(g.feedback.tone === 'ok' ? 'ok' : 'warn');
        // finished and saved: a student who shares results sends it now (D79)
        if (
          askOn() &&
          (g as { saved?: boolean | null }).saved &&
          !(prev as typeof g & { saved?: boolean | null }).saved
        )
          void import('../ask/sync').then((m) => m.syncIfSharing());
        if (g.stage !== prev.stage && g.stage !== first && !binding.stages[g.stage]?.fullScreen)
          play('stage');
      }),
    [binding, first],
  );

  useEffect(() => {
    resetLabView();
    binding.flow.startAttempt(
      DEBUG ? Number(new URLSearchParams(location.search).get('seed')) || undefined : undefined,
    );
  }, [binding]);

  // leaving an unfinished practical is asked about, by the button and by the phone's Back
  const mayLeave = useCallback(async () => {
    if (studying || curious) {
      useLabView.setState({ studying: false, curious: false });
      return false;
    }
    const s = binding.session.getState().stage;
    const free = s === binding.ids[0] || !!binding.stages[s]?.fullScreen;
    return free || askConfirmIn(binding.session, 'leave.confirm', 'common');
  }, [binding, studying, curious]);
  useEffect(() => {
    setLeaveGuard(mayLeave);
    return () => setLeaveGuard(null);
  }, [mayLeave]);
  const leave = async () => {
    if (await mayLeave()) up();
  };

  const dpr = lite ? 1 : Math.min(1.5, window.devicePixelRatio || 1);

  return (
    <div className="exp" data-testid={`${binding.id}-screen`}>
      {/* one 3D view at a time: the panels under the lesson stay as they are */}
      {!showLab || studying || curious ? null : webglAvailable() ? (
        <Canvas
          className="exp-canvas"
          dpr={dpr}
          frameloop={paused ? 'never' : 'always'}
          shadows={!lite}
          gl={{
            antialias: !lite,
            powerPreference: 'high-performance',
            alpha: false,
            // the lens and mirror cut out what is seen through them (sheet 22)
            stencil: true,
          }}
          events={(store) => ({ ...events(store), filter: onlyRendered })}
          camera={{ fov, near: 0.005, far: 6, position: [0, 0.5, 1] }}
          // key: remount the renderer when lite mode changes (antialias is fixed at creation)
          key={lite ? 'lite' : 'full'}
        >
          <Scene lite={lite} />
        </Canvas>
      ) : (
        <p className="card">{t('webgl.missing')}</p>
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
            aria-label={t('view.reset')}
            title={t('view.reset')}
            onClick={() => {
              resetUserView();
              useLabView.setState({ viewChanged: false });
            }}
          >
            ⟲
          </button>
        )}
        {listen && showLab && <SoundButton className="btn icon" />}
        {askOn() && (
          <button
            className="btn icon ask-open"
            data-testid="ask-open"
            aria-label={askT('open.lab')}
            title={askT('open.lab')}
            onClick={() => useAsk.setState({ sheet: true })}
          >
            <span aria-hidden="true">💬</span>
          </button>
        )}
      </header>

      {!showLab ? null : mod.fullScreen ? (
        <div className="results-screen">
          <mod.Panel />
          {study && <p className="study-after">{study}</p>}
        </div>
      ) : (
        <>
          {overlays}
          {mod.Overlay && (
            <div className={'stage-overlay' + (sheet === 'mid' ? ' over-mid' : '')}>
              <mod.Overlay />
            </div>
          )}
          <StagePanel />
        </>
      )}

      {theory && phase === 'lab' && stage === first && (
        <div className="theory-again">
          <button
            type="button"
            className="btn"
            data-testid="theory-replay"
            onClick={() => setPhase('film')}
          >
            ▶ <span {...enLang(t('theory.replay'))}>{t('theory.replay')}</span>
          </button>
          {study}
        </div>
      )}
      {studying && (
        <Suspense fallback={<div className="theory" />}>
          <StudyView
            id={binding.id}
            onClose={() => useLabView.setState({ studying: false })}
            onCurious={() => useLabView.setState({ studying: false, curious: true })}
          />
        </Suspense>
      )}
      {curious && (
        <Suspense fallback={<div className="curious" />}>
          <CuriousView id={binding.id} onClose={() => useLabView.setState({ curious: false })} />
        </Suspense>
      )}
      {phase !== 'lab' && !film && <div className="theory" />}
      {phase !== 'lab' && film && (
        <TheoryPlayer
          film={film}
          fov={fov}
          lite={lite}
          onDone={filmDone}
          leaving={phase === 'leaving'}
        />
      )}

      {phase === 'lab' && viewHint && !viewChanged && !paused && (
        <p className="view-hint" role="status">
          {t('view.hint')}
        </p>
      )}

      <NoticeToast binding={binding} />

      {askOpen && (
        <Suspense fallback={null}>
          <AskSheet
            place={{ exp: binding.id, title, stage, step: binding.ids.indexOf(stage) + 1 }}
          />
        </Suspense>
      )}

      {suggestLite && !padOpen && !lite && !liteSuggested && stage !== 'results' && (
        <div className="toast" role="status">
          <span>{t('lite.suggest')}</span>
          <button
            className="btn primary"
            onClick={() => setSettings({ liteMode: true, liteSuggested: true })}
          >
            {t('lite.enable')}
          </button>
          <button className="btn" onClick={() => setSettings({ liteSuggested: true })}>
            {t('lite.dismiss')}
          </button>
        </div>
      )}

      {DebugPanel && (
        <Suspense fallback={null}>
          <DebugPanel Extra={DebugExtra} />
        </Suspense>
      )}
    </div>
  );
}

/** How long a notice stays, ms. */
export const NOTICE_MS = 4500;

/** The experiment's short passive notices (session `notice`), over the scene; fade by themselves. */
function NoticeToast({ binding }: { binding: LabBinding }) {
  const et = binding.useExpT();
  const notice = useStore(binding.session, (s) => s.notice);
  useEffect(() => {
    if (!notice) return;
    if (notice.cue) play(notice.cue);
    const id = notice.id;
    const timer = setTimeout(() => {
      if (binding.session.getState().notice?.id === id) binding.session.setState({ notice: null });
    }, NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice, binding.session]);
  if (!notice) return null;
  return (
    // a tap puts it away at once (it may cover the notebook or the bench)
    <div
      className="toast passive notice"
      role="status"
      data-testid="notice"
      key={notice.id}
      onClick={() => binding.session.setState({ notice: null })}
    >
      {notice.lines.map((l, i) => (
        <span key={i} className={i === 0 ? 'notice-head' : undefined}>
          {i === 0 && notice.icon ? `${notice.icon} ` : ''}
          {et(l.key, l.vars)}
        </span>
      ))}
      {notice.progress && (
        <span className="notice-dots" aria-hidden="true">
          {Array.from({ length: notice.progress.total }, (_, i) =>
            i < notice.progress!.done ? '●' : '○',
          ).join(' ')}
        </span>
      )}
    </div>
  );
}
