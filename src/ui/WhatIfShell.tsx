/**
 * "What if…?" (D94), the same for every practical: the student says first what one change will do,
 * then sees it on the practical's own 3D bench, with the usual result beside it, then why. No marks
 * and nothing is saved. It borrows the practical's run store and gives it back as it was.
 *
 * A practical brings a `WhatIfDef` (exp26/curious/WhatIf.tsx is the example): the bench before the
 * test, how it plays, how it stands at the end, and the numbers, which come from src/sim.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { Canvas } from '@react-three/fiber';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { WhatIfProps } from '../engine/curious';
import type { ExpTranslator } from '../engine/lab';
import { watchPanel } from '../engine/labView';
import { webglAvailable } from '../engine/webgl';
import { useSettings } from '../app/settings';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { SoundButton } from '../sound/SoundButton';
import { quiet } from '../sound/player';
import type { Verdict } from '../sim/verdict';
import { CompareBars } from './CompareBars';
import { CompareCurves, type Curve } from './CompareCurves';
import { play as cue } from './sound';
import './whatif.css';

export interface WhatIfOutcome {
  /** what the student is asked about */
  value: number;
  /** what the practical would give in the end (S, r, n …), if that is another quantity */
  found?: number;
  /** the graph; without it the two values are drawn as bars */
  curve?: Curve;
}

export interface Shown {
  unit: string;
  digits: number;
}

export interface WhatIfDef<R extends object> {
  useExpT: () => ExpTranslator['t'];
  /** 'curious', or 'curious.i' / 'curious.ii' where two practicals share a bundle */
  prefix?: string;
  Scene: ComponentType<{ lite: boolean }>;
  fov: number;
  useRun: UseBoundStore<StoreApi<R>>;
  listen?: () => () => void;
  /** the run store before the test: everything on the bench, nothing running */
  bench: (id: string) => Partial<R>;
  /** plays the test and calls `end` when it has been seen; returns the way to stop it early */
  play: (id: string, end: () => void) => () => void;
  /** the bench as the test leaves it, whether it was watched or skipped */
  settle: (id: string) => void;
  usual: WhatIfOutcome;
  outcome: (id: string) => WhatIfOutcome;
  compare: (changed: number, usual: number, id: string) => Verdict;
  /** numbers for `if.usual`, the sentence before the question */
  vars: Record<string, string | number>;
  value: Shown;
  /** with the text `if.found` */
  found?: Shown;
  /** axis names, and how far along x the changed curve has come */
  graph?: { x: string; y: string; now: (run: R) => number };
}

const GUESSES = ['higher', 'same', 'lower'] as const;
const SIGN: Record<Verdict, string> = { higher: '↑', same: '=', lower: '↓' };

const num = (v: number, s: Shown) => v.toFixed(s.digits).replace('-', '−');
/** 40.9 °C, but 120.0° */
const show = (v: number, s: Shown) => num(v, s) + (s.unit === '°' || !s.unit ? '' : ' ') + s.unit;

export function createWhatIf<R extends object>(def: WhatIfDef<R>): ComponentType<WhatIfProps> {
  const { Scene, useRun } = def;
  const pre = def.prefix ?? 'curious';

  return function WhatIf({ id, onClose, onSeen, onNext }: WhatIfProps) {
    const t = useT();
    const et = def.useExpT();
    const lite = useSettings((s) => s.liteMode);
    const still = useMemo(
      () => !webglAvailable() || matchMedia('(prefers-reduced-motion: reduce)').matches,
      [],
    );
    const { usual } = def;
    const changed = useMemo(() => def.outcome(id), [id]);
    const [guess, setGuess] = useState<Verdict | null>(null);
    const [phase, setPhase] = useState<'guess' | 'run' | 'done'>('guess');
    const now = useRun((s) => def.graph?.now(s) ?? 0);
    const stop = useRef<() => void>(() => {});
    const panel = useRef<HTMLElement>(null);

    // the run store is the practical's: borrow it, and put everything back
    useLayoutEffect(() => {
      const before = useRun.getState();
      useRun.setState(def.bench(id));
      return () => {
        stop.current();
        quiet();
        useRun.setState(before, true);
      };
    }, [id]);
    useEffect(() => def.listen?.(), []);
    useEffect(() => watchPanel(panel.current!), []);
    useEffect(() => {
      const onKey = (e: KeyboardEvent) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        onClose();
      };
      window.addEventListener('keydown', onKey, true);
      return () => window.removeEventListener('keydown', onKey, true);
    }, [onClose]);

    const finish = useCallback(() => {
      stop.current();
      stop.current = () => {};
      def.settle(id);
      quiet();
      setPhase('done');
      cue('done');
      onSeen(id);
    }, [id, onSeen]);
    const start = (g: Verdict) => {
      setGuess(g);
      if (still) return finish();
      setPhase('run');
      stop.current = def.play(id, finish);
    };

    const verdict = def.compare(changed.value, usual.value, id);
    const title = et(`${pre}.if.${id}`);

    return (
      <div
        className="whatif"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid="whatif"
      >
        {webglAvailable() && (
          <Canvas
            className="whatif-canvas"
            dpr={lite ? 1 : Math.min(1.5, window.devicePixelRatio || 1)}
            shadows={!lite}
            gl={{
              antialias: !lite,
              powerPreference: 'high-performance',
              alpha: false,
              stencil: true,
            }}
            camera={{ fov: def.fov, near: 0.005, far: 6, position: [0, 0.5, 1] }}
          >
            <Scene lite={lite} />
          </Canvas>
        )}
        <header className="whatif-top">
          <button
            className="btn icon"
            data-testid="whatif-close"
            aria-label={t('nav.back')}
            onClick={onClose}
          >
            ←
          </button>
          {def.listen && <SoundButton className="btn icon" />}
        </header>
        <section className="whatif-panel" ref={panel}>
          <h2>{title}</h2>
          {phase === 'guess' ? (
            <>
              <p>{et(`${pre}.if.usual`, def.vars)}</p>
              <p>
                <strong>{et(`${pre}.if.ask`)}</strong>
              </p>
              <div className="whatif-guess">
                {GUESSES.map((g) => (
                  <button
                    key={g}
                    className="btn"
                    data-testid={`whatif-${g}`}
                    onClick={() => start(g)}
                  >
                    <span aria-hidden="true">{SIGN[g]}</span> {et(`curious.if.${g}`)}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              {def.graph && usual.curve && changed.curve ? (
                <CompareCurves
                  usual={usual.curve}
                  changed={changed.curve}
                  upTo={phase === 'done' ? Infinity : now}
                  xLabel={def.graph.x}
                  yLabel={def.graph.y}
                  label={et(`${pre}.if.graph`)}
                />
              ) : (
                phase === 'done' && (
                  <CompareBars
                    usual={usual.value}
                    changed={changed.value}
                    text={(v) => show(v, def.value)}
                  />
                )
              )}
              {(def.graph || phase === 'done') && (
                <p className="whatif-key">
                  <span>
                    <i className="key-usual" /> {et('curious.if.keyUsual')}
                  </span>
                  <span>
                    <i className="key-changed" /> {et('curious.if.keyChanged')}
                  </span>
                </p>
              )}
              {phase === 'run' ? (
                <button className="btn" data-testid="whatif-skip" onClick={finish}>
                  <span {...enLang(t('curious.toResult'))}>{t('curious.toResult')}</span> ⏩
                </button>
              ) : (
                <div role="status" data-testid="whatif-result" data-verdict={verdict}>
                  <p>
                    <strong>
                      {SIGN[verdict]} {et(`curious.if.${verdict}`)}:{' '}
                      <span className="whatif-unit">{show(usual.value, def.value)}</span> →{' '}
                      <span className="whatif-unit">{show(changed.value, def.value)}</span>
                    </strong>
                    <br />
                    {guess === verdict
                      ? `✓ ${et('curious.if.asYouSaid')}`
                      : et('curious.if.youSaid', { g: et(`curious.if.${guess!}`) })}
                  </p>
                  {def.found && usual.found !== undefined && changed.found !== undefined && (
                    <p>
                      {et(`${pre}.if.found`)}: <b>{num(usual.found, def.found)}</b> →{' '}
                      <b>{num(changed.found, def.found)}</b>
                      {def.found.unit === '°' ? '' : ' '}
                      <span className="whatif-unit">{def.found.unit}</span>
                    </p>
                  )}
                  <p>{et(`${pre}.if.${id}.why`)}</p>
                  <div className="row">
                    {onNext && (
                      <button className="btn primary" data-testid="whatif-next" onClick={onNext}>
                        <span {...enLang(t('curious.nextIf'))}>{t('curious.nextIf')}</span> →
                      </button>
                    )}
                    <button className="btn" onClick={onClose}>
                      <span {...enLang(t('nav.back'))}>{t('nav.back')}</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    );
  };
}

/** Real time for a `play`: `step` gets 0 … 1 over `ms`, then `end` once. Returns the stop. */
export function overTime(ms: number, step: (k: number) => void, end: () => void): () => void {
  const t0 = performance.now();
  let raf = 0;
  const tick = () => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    step(k);
    if (k < 1) raf = requestAnimationFrame(tick);
    else end();
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
