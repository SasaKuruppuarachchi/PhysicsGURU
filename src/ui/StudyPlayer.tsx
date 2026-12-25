/**
 * Plays a detailed theory animation (src/engine/study.ts, D78): the scene above (or beside) a
 * panel with one caption at a time, the relation as it grows, and the student's own pace: back,
 * play or pause, next, and a list of the parts. It stops after every part. With reduced motion
 * nothing runs by itself: every step is a still.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { advance, Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { useSettings } from '../app/settings';
import { presetPose } from '../apparatus/cameraPresets';
import {
  planStudy,
  stepAt,
  storyTime,
  studyLabels,
  type PlannedStep,
  type Study,
  type StudyClock,
} from '../engine/study';
import type { Shot } from '../engine/theory';
import { curiousKey } from '../engine/curious';
import { Eq, eqText, Say } from './Eq';
import { placeLabels, type LabelEls } from './theoryLabels';
import { play as sound } from './sound';
import { background, passed } from '../sound/film';
import { hit, quiet } from '../sound/player';
import { PAIR_VIEW } from '../apparatus/FilmHeat';
import { SoundButton } from '../sound/SoundButton';
import './theory.css';
import './study.css';

interface View {
  gl: { info: { render: { calls: number } } };
  camera: THREE.Camera;
  size: { width: number; height: number };
}

/** For tests and the author's film strips. */
export interface StudyHandle {
  duration: number;
  /** end of every step, s */
  ends: number[];
  seek: (T: number) => void;
  /** the part of this moment is over: its question, if it has one (true) */
  finish: (T: number) => boolean;
  calls: () => number;
  ready: () => boolean;
}
declare global {
  interface Window {
    __study?: StudyHandle;
  }
}

/** the flight from one step's view to the next, s */
const FLY = 1.6;
/** half of the dip to black at a jump of the scene, s */
const DIP = 0.35;
/** a relation with a line that would not fit a small phone at full size */
const isLong = (eq: string) =>
  eq.split('\n').some((l) => eqText(l.replace(/\{([^{}|]*)\|[^{}]*\}/g, '$1')).length > 30);
const isLand = (w: number, h: number) => w > h * 1.15;

/** How a step is seen: its own view, or the intro's at that moment, clear of the caption panel. */
function shotOf(
  study: Study,
  p: PlannedStep,
  t: number,
  w: number,
  h: number,
  below: number,
): Shot {
  const land = isLand(w, h);
  const bottom = land ? 0 : below;
  if (p.cam) {
    const inset = { bottom, right: land ? 0.4 : 0 };
    const pose = { position: new THREE.Vector3(), target: new THREE.Vector3() };
    presetPose({ ...p.cam, ...(land ? p.cam.l : {}) }, w / h, pose, inset, study.fov);
    const dist = pose.position.distanceTo(pose.target);
    return { ...pose, dist, offX: (inset.right * w) / 2, offY: (bottom * h) / 2 };
  }
  const s = study.film.shotAt(t, w, h);
  // the intro fills the whole portrait screen: step back a little and move up over the panel
  const k = 1 + 0.55 * bottom;
  s.position.sub(s.target).multiplyScalar(k).add(s.target);
  return { ...s, dist: s.dist * k, offY: s.offY + (bottom * h) / 2 };
}

/** After the scene has set the intro's camera: the lesson's own. */
function LessonCamera({ shot }: { shot: (w: number, h: number) => Shot }) {
  useFrame(({ camera, size, scene }) => {
    const cam = camera as THREE.PerspectiveCamera;
    const s = shot(size.width, size.height);
    const fog = scene.fog as THREE.Fog | null;
    // the dark starts behind the subject, wherever it is seen from
    const was = cam.userData.introDist as number | undefined;
    if (fog && was !== undefined) {
      fog.near += s.dist - was;
      fog.far += s.dist - was;
    }
    cam.setViewOffset(size.width, size.height, s.offX, s.offY, size.width, size.height);
    cam.position.copy(s.position);
    cam.lookAt(s.target);
    cam.updateMatrixWorld();
  }, -0.5);
  return null;
}

export function StudyPlayer({
  study,
  onClose,
  onPractical,
  onCurious,
}: {
  study: Study;
  onClose: () => void;
  /** opened from the list: the practical itself is offered at the end */
  onPractical?: () => void;
  /** the last part ends with a puzzle and the way to the "Still curious?" page (D94) */
  onCurious?: () => void;
}) {
  const t = useT();
  const et = study.useExpT();
  const lite = useSettings((s) => s.liteMode);
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const plan = useMemo(() => planStudy(study, et), [study, et]);
  const labels = useMemo(() => studyLabels(study, plan, et), [study, plan, et]);
  const total = plan[plan.length - 1]!.end;
  const clock = useMemo<StudyClock>(() => ({ t: 0, part: 0, step: 0, u: 0 }), []);
  const run = useRef({ T: 0, playing: false, dirty: true });
  /** what has been heard: the step, and the story up to this time */
  const heard = useRef({ step: -1, t: 0 });
  const view = useRef<View | null>(null);
  const els = useMemo<LabelEls>(() => ({ labels: new Map(), lines: new Map() }), []);
  const panel = useRef<HTMLElement>(null);
  const segs = useRef<(HTMLElement | null)[]>([]);
  const dark = useRef<HTMLDivElement>(null);
  const black = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);
  const [playing, setPlaying] = useState(false);
  /** the step has been shown to its end and the part is over: the question, then Next */
  const [over, setOver] = useState(false);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [menu, setMenu] = useState(false);
  const step = plan[now]!;
  const part = study.parts[step.part]!;
  const key = (k: string) => et(`${study.prefix}.${step.part + 1}.${k}`, study.vars);

  const go = useCallback(
    (i: number, on = true) => {
      const p = plan[i]!;
      run.current = { T: reduced ? p.end - 0.01 : p.at, playing: on && !reduced, dirty: true };
      setNow(i);
      setPlaying(on && !reduced);
      setOver(reduced && p.last);
      setMenu(false);
    },
    [plan, reduced],
  );

  const shot = useCallback(
    (w: number, h: number): Shot => {
      const T = run.current.T;
      const i = stepAt(plan, T);
      const p = plan[i]!;
      const below = (panel.current?.offsetHeight ?? 0) / h;
      const s = shotOf(study, p, storyTime(plan, T), w, h, below);
      const u = (T - p.at) / FLY;
      if (p.cut || reduced || u >= 1) return s;
      const before = plan[i - 1]!;
      const from = shotOf(study, before, before.scene[1], w, h, below);
      const e = THREE.MathUtils.smootherstep(u, 0, 1);
      s.position.lerpVectors(from.position, s.position, e);
      s.target.lerpVectors(from.target, s.target, e);
      s.offX = from.offX + (s.offX - from.offX) * e;
      s.offY = from.offY + (s.offY - from.offY) * e;
      s.dist = s.position.distanceTo(s.target);
      return s;
    },
    [plan, study, reduced],
  );
  /** the set reads the intro's distance; keep it for the fog */
  const introDist = useCallback(
    (w: number, h: number) => study.film.shotAt(storyTime(plan, run.current.T), w, h).dist,
    [plan, study],
  );

  useEffect(() => {
    let raf = 0;
    let before = 0;
    const redraw = () => (run.current.dirty = true);
    window.addEventListener('resize', redraw);
    const tick = (ms: number) => {
      raf = requestAnimationFrame(tick);
      const c = run.current;
      const v = view.current;
      if (!v) return;
      const dt = Math.min(0.25, (ms - before) / 1000);
      before = ms;
      if (c.playing) {
        const i = stepAt(plan, c.T);
        const p = plan[i]!;
        c.T = Math.min(p.last ? p.end - 0.001 : p.end, c.T + dt);
        c.dirty = true;
        const j = stepAt(plan, c.T);
        if (j !== i) setNow(j);
        else if (p.last && c.T >= p.end - 0.002) {
          c.playing = false;
          setPlaying(false);
          setOver(true);
        }
      }
      if (study.film.sounds) {
        const i = stepAt(plan, c.T);
        const p = plan[i]!;
        const s = study.parts[p.part]!.steps[p.step]!;
        const at = storyTime(plan, c.T);
        const h = heard.current;
        if (i !== h.step) {
          heard.current = { step: i, t: at };
          if (c.playing) {
            if (s.cam === PAIR_VIEW) hit('heat');
            else if (s.sound) hit(s.sound);
            else if (s.eq?.includes('[')) hit('part');
          }
        } else if (at > h.t) {
          // the things themselves; the lesson has its own cues for the relation
          for (const x of passed(study.film.sounds, h.t, at))
            hit(x.hit, x.level, study.film.sounds.open?.(at)[x.hit] ?? 1);
          h.t = at;
        }
        // two blocks in the dark: nothing of the bench is heard there
        background(s.cam === PAIR_VIEW ? null : study.film.sounds, at, c.playing);
      }
      if (!c.dirty) return;
      c.dirty = false;
      const { width: w, height: h } = v.size;
      const p = plan[stepAt(plan, c.T)]!;
      Object.assign(clock, {
        t: storyTime(plan, c.T),
        part: p.part,
        step: p.step,
        u: (c.T - p.at) / (p.end - p.at),
      });
      v.camera.userData.introDist = introDist(w, h);
      advance(clock.t);
      const box = panel.current!;
      placeLabels(
        labels,
        els,
        study.film,
        v.camera as THREE.PerspectiveCamera,
        v.size,
        c.T,
        reduced,
        {
          right: isLand(w, h) ? box.offsetWidth : 0,
          bottom: isLand(w, h) ? 0 : box.offsetHeight,
        },
      );
      dark.current!.style.opacity = study.film.dark(clock.t).toFixed(3);
      // the scene jumps behind a short dip to black
      const next = plan[stepAt(plan, c.T) + 1];
      const inn = p.cut ? 1 - (c.T - p.at) / DIP : 0;
      const out = next?.cut && !p.last ? 1 - (p.end - c.T) / DIP : 0;
      black.current!.style.opacity = reduced ? '0' : Math.max(0, inn, out).toFixed(3);
      study.parts.forEach((_, k) => {
        const own = plan.filter((x) => x.part === k);
        const a = own[0]!.at;
        const b = own[own.length - 1]!.end;
        const f = Math.min(1, Math.max(0, (c.T - a) / (b - a)));
        const s = segs.current[k];
        if (s) s.style.transform = `scaleX(${f})`;
      });
    };
    raf = requestAnimationFrame(tick);
    window.__study = {
      duration: total,
      ends: plan.map((p) => p.end),
      seek: (T) => {
        const i = stepAt(plan, T);
        run.current = { T, playing: false, dirty: true };
        setNow(i);
        setPlaying(false);
        setOver(false);
      },
      finish: (T) => {
        const p = plan[stepAt(plan, T)]!;
        setOver(p.last);
        return p.last && !!study.parts[p.part]!.check;
      },
      calls: () => view.current?.gl.info.render.calls ?? 0,
      ready: () => view.current !== null,
    };
    return () => {
      cancelAnimationFrame(raf);
      quiet();
      window.removeEventListener('resize', redraw);
      delete window.__study;
    };
  }, [study, plan, labels, clock, els, reduced, total, introDist]);

  // the panel grows and shrinks with its words: draw the scene clear of it
  useEffect(() => {
    const o = new ResizeObserver(() => (run.current.dirty = true));
    o.observe(panel.current!);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onCreated = useCallback(
    (s: { gl: unknown; get: () => unknown }) => {
      const g = s.get as () => View;
      void document.fonts.load('700 27px "Noto Sans Sinhala"', 'තාපය').then(() => {
        window.setTimeout(() => {
          for (const x of study.film.warmUp) {
            clock.t = x;
            advance(x);
          }
          view.current = {
            gl: s.gl as View['gl'],
            get camera() {
              return g().camera;
            },
            get size() {
              return g().size;
            },
          };
          go(0);
        }, 200);
      });
    },
    [study, clock, go],
  );

  const toggle = () => {
    if (over) return go(plan.findIndex((p) => p.part === step.part));
    run.current.playing = !playing;
    setPlaying(!playing);
  };
  const lastStep = now === plan.length - 1;
  const done = over && lastStep;
  const mine = picked[step.part];
  const check = over ? part.check : undefined;
  const label = (k: string) => {
    const s = t(k as Parameters<typeof t>[0]);
    return <span {...enLang(s)}>{s}</span>;
  };

  return (
    <div className="theory study" role="dialog" aria-modal="true" data-testid="study">
      <div className="theory-scene" onClick={() => !menu && !over && !reduced && toggle()}>
        <Canvas
          dpr={lite ? 1 : Math.min(1.5, devicePixelRatio)}
          frameloop="never"
          shadows={!lite}
          gl={{
            antialias: !lite,
            powerPreference: 'high-performance',
            alpha: false,
            stencil: true,
          }}
          camera={{ fov: study.fov, near: 0.005, far: 6, position: [0, 0.5, 1] }}
          onCreated={onCreated}
        >
          <study.film.Stage lite={lite} clock={clock} />
          {study.Extra && <study.Extra clock={clock} lite={lite} />}
          <LessonCamera shot={shot} />
        </Canvas>
      </div>
      <div className="theory-dark" ref={dark} />
      <div className="theory-words">
        <svg aria-hidden="true">
          {labels
            .filter((l) => l.leader)
            .map((l) => (
              <line
                key={l.id}
                markerEnd="url(#study-dot)"
                ref={(e) => {
                  if (e) els.lines.set(l.id, e);
                }}
              />
            ))}
          <defs>
            <marker id="study-dot" markerWidth="8" markerHeight="8" refX="4" refY="4">
              <circle cx="4" cy="4" r="2.4" fill="#fff" />
            </marker>
          </defs>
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
            {l.node}
          </div>
        ))}
      </div>
      <div className="study-black" ref={black} />

      <div className="study-top">
        <div className="theory-beats" aria-hidden="true">
          {study.parts.map((_, i) => (
            <span key={i}>
              <b
                ref={(e) => {
                  segs.current[i] = e;
                }}
              />
            </span>
          ))}
        </div>
        <div className="study-bar">
          <button
            data-testid="study-parts"
            aria-expanded={menu}
            aria-label={t('study.parts')}
            onClick={() => {
              setMenu(!menu);
              run.current.playing = false;
              setPlaying(false);
            }}
          >
            <span aria-hidden="true">☰</span>
          </button>
          <h2 data-testid="study-title">
            {step.part + 1}/{study.parts.length} · <Say s={key('title')} />
          </h2>
          <button data-testid="study-close" aria-label={t('study.close')} onClick={onClose}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
      </div>

      <section className="study-panel" ref={panel}>
        <div className="study-text" aria-live="polite">
          {step.relation && !check && (
            <p className={'study-eq' + (isLong(step.relation) ? ' long' : '')}>
              <Eq s={step.relation} />
            </p>
          )}
          {check ? (
            <div className="study-check" role="group" aria-label={key('q')}>
              <p>
                <strong>
                  <Say s={key('q')} />
                </strong>
              </p>
              {mine === undefined ? (
                <div className="study-choices">
                  {Array.from({ length: check.of }, (_, i) => (
                    <button
                      key={i}
                      data-testid={`study-answer-${i + 1}`}
                      onClick={() => {
                        setPicked({ ...picked, [step.part]: i + 1 });
                        sound(i + 1 === check.right ? 'ok' : 'stage');
                      }}
                    >
                      <Say s={key(`a${i + 1}`)} />
                    </button>
                  ))}
                </div>
              ) : (
                <p role="status" data-testid="study-why">
                  <strong className={mine === check.right ? 'right' : 'wrong'}>
                    {mine === check.right ? '✓' : '✗'} <Say s={key(`a${mine}`)} />
                  </strong>
                  {mine !== check.right && (
                    <>
                      {' '}
                      →{' '}
                      <strong className="right">
                        ✓ <Say s={key(`a${check.right}`)} />
                      </strong>
                    </>
                  )}
                  <br />
                  <Say s={key('why')} />
                </p>
              )}
            </div>
          ) : (
            <p className="study-say" data-testid="study-say">
              <Say s={step.say} />
            </p>
          )}
          {done && onCurious && (
            <div className="study-curious" data-testid="study-curious">
              <p>
                <strong>🔭 {label('curious.title')}</strong> {et(curiousKey(study.id))}
              </p>
              <button onClick={onCurious} data-testid="study-curious-open">
                {label('curious.open')} →
              </button>
            </div>
          )}
        </div>
        <div className="study-controls">
          <button
            data-testid="study-back"
            aria-label={t('study.back')}
            disabled={now === 0}
            onClick={() => go(over ? now : now - 1)}
          >
            <span aria-hidden="true">‹</span>
          </button>
          {!reduced && (
            <button
              data-testid="study-play"
              aria-label={t(over ? 'study.again' : playing ? 'study.pause' : 'study.play')}
              onClick={toggle}
            >
              <span aria-hidden="true">{over ? '↺' : playing ? '⏸' : '▶'}</span>
            </button>
          )}
          {study.film.sounds && <SoundButton />}
          {done ? (
            <button className="primary" data-testid="study-done" onClick={onPractical ?? onClose}>
              {label(onPractical ? 'study.practical' : 'study.done')} →
            </button>
          ) : (
            <button
              className={over ? 'primary' : ''}
              data-testid="study-next"
              onClick={() => go(now + 1)}
            >
              {label(over || step.last ? 'study.nextPart' : 'study.next')} ›
            </button>
          )}
        </div>
      </section>

      {menu && (
        <ol className="study-menu" data-testid="study-menu">
          {study.parts.map((_, i) => (
            <li key={i}>
              <button
                aria-current={i === step.part}
                data-testid={`study-part-${i + 1}`}
                onClick={() => go(plan.findIndex((p) => p.part === i))}
              >
                {i + 1}. <Say s={et(`${study.prefix}.${i + 1}.title`, study.vars)} />
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
