/**
 * Plays a theory intro (src/engine/theory.ts) full screen: the clock, the floating words, the
 * student's guess, Skip and Replay. When words appear the picture stands still long enough to read
 * them (D82); a tap goes on at once. Hold a finger on the scene to pause, as in phone stories.
 * With reduced motion it shows one still per beat and a Next button.
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { advance, Canvas } from '@react-three/fiber';
import type * as THREE from 'three';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { useLab } from '../engine/lab';
import type { Theory } from '../engine/theory';
import { pausesOf } from '../engine/theoryPauses';
import { placeLabels, type LabelEls } from './theoryLabels';
import { play as sound } from './sound';
import { follow, passed, wordHits } from '../sound/film';
import { hit, quiet } from '../sound/player';
import { SoundButton } from '../sound/SoundButton';
import './theory.css';

interface Gl {
  info: { render: { calls: number } };
}
interface View {
  gl: Gl;
  camera: THREE.Camera;
  size: { width: number; height: number };
}

/** the picture slows down to a pause and speeds up again in this time, s */
const EASE = 0.3;
/** a press shorter than this is a tap, ms */
const TAP = 250;

/** For tests and the author's film strips. */
export interface TheoryHandle {
  duration: number;
  seek: (t: number) => void;
  play: () => void;
  pause: () => void;
  calls: () => number;
  /** story time now, s */
  at: () => number;
  /** drawn and running */
  ready: () => boolean;
}
declare global {
  interface Window {
    __theory?: TheoryHandle;
  }
}

export function TheoryPlayer({
  film,
  fov,
  lite,
  onDone,
  leaving,
}: {
  film: Theory;
  fov: number;
  lite: boolean;
  /** the film is over (or skipped): the lab takes over beneath the last frame */
  onDone: () => void;
  /** the lab is drawn: fade away */
  leaving: boolean;
}) {
  const t = useT();
  const et = useLab().useExpT();
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const labels = useMemo(() => film.labels(et), [film, et]);
  const guess = useMemo(() => film.guess?.(et), [film, et]);
  const clock = useMemo(() => ({ t: 0 }), []);
  const pauses = useMemo(() => pausesOf(labels, film.duration, guess?.at), [labels, film, guess]);
  const words = useMemo(() => wordHits(labels, guess?.show[0]), [labels, guess]);
  const run = useRef({
    t: 0,
    playing: false,
    dirty: true,
    held: false,
    waited: 0,
    asked: false,
    /** how fast the story runs now, 0 … 1 */
    rate: 1,
    /** still to stand, s; and the first pause that has not been taken */
    rest: 0,
    pause: 0,
    /** story time up to which the sounds have been played */
    heard: 0,
  });
  const pressed = useRef(0);
  const view = useRef<View | null>(null);
  const els = useMemo<LabelEls>(() => ({ labels: new Map(), lines: new Map() }), []);
  const segs = useRef<(HTMLElement | null)[]>([]);
  const vignette = useRef<HTMLDivElement>(null);
  const yours = useRef<HTMLParagraphElement>(null);
  const [asking, setAsking] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [beat, setBeat] = useState(0);
  const [held, setHeld] = useState(false);
  const done = useRef(false);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    quiet();
    run.current.playing = false;
    run.current.t = film.duration;
    run.current.dirty = true;
    setAsking(false);
    onDone();
  }, [film, onDone]);

  useEffect(() => {
    let raf = 0;
    let before = 0;
    const redraw = () => (run.current.dirty = true);
    window.addEventListener('resize', redraw);
    const step = (ms: number) => {
      raf = requestAnimationFrame(step);
      const c = run.current;
      const vw = view.current;
      if (!vw) return;
      // a slow phone drops frames, it does not get a longer film; a hidden tab does not run on
      const dt = Math.min(0.25, (ms - before) / 1000);
      before = ms;
      if (c.playing && !c.held) {
        const stop = guess && !c.asked && c.t < guess.at ? guess.at : film.duration;
        const p = pauses[c.pause];
        if (p && c.t >= p.at) {
          c.rest = p.hold;
          c.pause++;
        }
        c.rate = Math.min(1, Math.max(0, c.rate + (c.rest > 0 ? -dt : dt) / EASE));
        if (c.rest > 0 && c.rate === 0) c.rest -= dt;
        c.t = Math.min(stop, c.t + dt * c.rate);
        c.dirty = c.rate > 0 || c.t >= stop;
        if (guess && !c.asked && c.t >= guess.at) {
          c.asked = true;
          c.playing = false;
          c.waited = 0;
          setAsking(true);
        }
      } else if (guess && c.asked && c.waited >= 0 && !c.held) {
        c.waited += dt;
        if (c.waited > guess.wait) {
          c.waited = -1;
          c.playing = true;
          setAsking(false);
        }
      }
      if (film.sounds && !done.current) {
        // the picture stands still to be read, for the guess, or under a finger
        follow(film.sounds, c.heard, c.t, c.playing && !c.held && c.rest <= 0);
        for (const h of passed({ hits: words }, c.heard, c.t)) hit(h.hit);
        c.heard = c.t;
      }
      if (!c.dirty) return;
      c.dirty = false;
      const b = film.beats.reduce((k, x, i) => (c.t >= x.at ? i : k), 0);
      clock.t = reduced && c.t < film.duration ? film.beats[b]!.still : c.t;
      advance(clock.t); // one time value drives every useFrame of the stage
      placeLabels(
        labels,
        els,
        film,
        vw.camera as THREE.PerspectiveCamera,
        vw.size,
        clock.t,
        reduced,
      );
      if (vignette.current) vignette.current.style.opacity = film.dark(clock.t).toFixed(3);
      if (yours.current && guess)
        yours.current.style.visibility =
          clock.t >= guess.show[0] && clock.t < guess.show[1] ? 'visible' : 'hidden';
      film.beats.forEach((x, i) => {
        const end = film.beats[i + 1]?.at ?? film.duration;
        const f = Math.min(1, Math.max(0, (c.t - x.at) / (end - x.at)));
        const s = segs.current[i];
        if (s) s.style.transform = `scaleX(${reduced ? Number(i <= b) : f})`;
      });
      if (c.playing && c.t >= film.duration) finish();
    };
    raf = requestAnimationFrame(step);
    window.__theory = {
      duration: film.duration,
      seek: (x) => {
        const pause = pauses.filter((p) => p.at < x).length;
        Object.assign(run.current, {
          t: x,
          dirty: true,
          asked: true,
          waited: -1,
          rate: 1,
          rest: 0,
          pause,
          heard: x,
        });
        setAsking(false);
      },
      play: () => (run.current.playing = true),
      pause: () => (run.current.playing = false),
      calls: () => view.current?.gl.info.render.calls ?? 0,
      at: () => run.current.t,
      ready: () => view.current !== null,
    };
    return () => {
      cancelAnimationFrame(raf);
      quiet();
      window.removeEventListener('resize', redraw);
      delete window.__theory;
    };
  }, [film, labels, guess, pauses, words, clock, els, reduced, finish]);

  const onCreated = useCallback(
    (s: { gl: unknown; get: () => unknown }) => {
      const g = s.get as () => View;
      // start once the Sinhala font is there and the shaders of the first frames are built
      void document.fonts.load('700 27px "Noto Sans Sinhala"', 'තාපය').then(() => {
        window.setTimeout(() => {
          for (const x of film.warmUp) {
            clock.t = x;
            advance(x);
          }
          view.current = {
            gl: s.gl as Gl,
            get camera() {
              return g().camera;
            },
            get size() {
              return g().size;
            },
          };
          run.current.dirty = true;
          if (!reduced) run.current.playing = true;
        }, 200);
      });
    },
    [film, clock, reduced],
  );

  const pick = (i: number) => {
    setPicked(i);
    sound(guess!.choices[i]!.right ? 'ok' : 'stage');
    window.setTimeout(() => {
      run.current.waited = -1;
      run.current.playing = true;
      setAsking(false);
    }, 350);
  };
  const hold = (on: boolean) => {
    run.current.held = on;
    setHeld(on);
  };
  // reduced motion: one still at a time
  const next = () => {
    if (beat + 1 >= film.beats.length) return finish();
    setBeat(beat + 1);
    run.current.t = film.beats[beat + 1]!.at;
    run.current.dirty = true;
  };
  const mine = picked === null || !guess ? null : guess.choices[picked]!;

  return (
    <div className={'theory' + (leaving ? ' leaving' : '')} data-testid="theory">
      <div
        className="theory-scene"
        onPointerDown={(e) => {
          pressed.current = e.timeStamp;
          hold(true);
        }}
        onPointerUp={(e) => {
          // a tap: read already, go on
          if (e.timeStamp - pressed.current < TAP) run.current.rest = 0;
          hold(false);
        }}
        onPointerCancel={() => hold(false)}
        onPointerLeave={() => hold(false)}
      >
        <Canvas
          dpr={lite ? 1 : Math.min(1.5, devicePixelRatio)}
          frameloop="never"
          shadows={!lite}
          gl={{ antialias: !lite, powerPreference: 'high-performance', alpha: false }}
          camera={{ fov, near: 0.005, far: 6, position: [0, 0.5, 1] }}
          onCreated={onCreated}
        >
          <film.Stage lite={lite} clock={clock} />
        </Canvas>
      </div>
      <div className="theory-dark" ref={vignette} />
      <div className="theory-words">
        <svg aria-hidden="true">
          <defs>
            <marker id="theory-dot" markerWidth="8" markerHeight="8" refX="4" refY="4">
              <circle cx="4" cy="4" r="2.4" fill="#fff" />
            </marker>
          </defs>
          {labels
            .filter((l) => l.leader)
            .map((l) => (
              <line
                key={l.id}
                markerEnd="url(#theory-dot)"
                ref={(e) => {
                  if (e) els.lines.set(l.id, e);
                }}
              />
            ))}
        </svg>
        {labels.map((l) => (
          <div
            key={l.id}
            data-label={l.id}
            className={'fl ' + l.cls}
            ref={(e) => {
              if (e) els.labels.set(l.id, e);
            }}
          >
            {l.words
              ? l.words.split(' ').map((w, i) => (
                  <Fragment key={i}>
                    <span className="w">{w}</span>{' '}
                  </Fragment>
                ))
              : l.node}
          </div>
        ))}
        {mine && guess && (
          <p className={'theory-yours' + (mine.right ? ' right' : '')} ref={yours}>
            {mine.right ? '✓' : '✗'} {guess.yours(mine.label)}
          </p>
        )}
      </div>
      {(asking || (reduced && guess && film.beats[beat]!.at === guess.at && !mine)) && guess && (
        <div className="theory-guess" role="group" aria-label={guess.question}>
          <p>{guess.question}</p>
          <div>
            {guess.choices.map((c, i) => (
              <button
                key={c.label}
                data-testid={`guess-${i}`}
                aria-pressed={picked === i}
                onClick={() => pick(i)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="theory-top">
        <div className="theory-beats" aria-hidden="true">
          {film.beats.map((b, i) => (
            <span key={b.at}>
              <b
                ref={(e) => {
                  segs.current[i] = e;
                }}
              />
            </span>
          ))}
        </div>
        <div className="theory-buttons">
          {held && <span className="theory-paused">⏸</span>}
          {film.sounds && <SoundButton className="theory-sound" />}
          {reduced && (
            <button data-testid="theory-next" onClick={next} {...enLang(t('theory.next'))}>
              {t('theory.next')} ›
            </button>
          )}
          <button data-testid="theory-skip" onClick={finish} {...enLang(t('theory.skip'))}>
            {t('theory.skip')} »
          </button>
        </div>
      </div>
    </div>
  );
}
