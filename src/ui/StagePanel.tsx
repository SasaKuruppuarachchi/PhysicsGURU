import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { useLab } from '../engine/lab';
import { useLabView, watchPanel } from '../engine/labView';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import type { Waiting } from '../engine/stages';

const noInterrupt = (): ReactNode => null;
const noNote = (): string | null => null;

/**
 * Bottom sheet (portrait) / side panel (landscape) for the current stage of any experiment:
 * step number and title, instruction, hint, feedback, the stage's own controls, a yes/no
 * question when one is pending, and the footer (hint, restart this step, Next with its reason).
 */
export function StagePanel() {
  const lab = useLab();
  const et = lab.useExpT();
  const t = useT();
  const useInterrupt = lab.useInterrupt ?? noInterrupt;
  const interrupt = useInterrupt();
  const useStageNote = lab.useStageNote ?? noNote;
  const note = useStageNote();
  const stage = useStore(lab.session, (s) => s.stage);
  const mode = useStore(lab.session, (s) => s.mode);
  const hintOpen = useStore(lab.session, (s) => s.hintOpen);
  const feedback = useStore(lab.session, (s) => s.feedback);
  const confirm = useStore(lab.session, (s) => s.confirm);
  const mod = lab.stages[stage];
  if (!mod) throw new Error(`unknown stage ${stage}`);
  // the last stage (results) is not counted as a step
  const total = lab.ids.length - 1;
  // a loop back to an earlier stage does not count the steps down: the furthest step reached is
  // shown (T23); a new attempt starts again at step 1. Inside a trial loop ("Trial 2/4" beside
  // it) the step is the stage's own, so the second trial runs 4/11 … 9/11 again (T48)
  const idx = lab.ids.indexOf(stage) + 1;
  const [furthest, setFurthest] = useState(idx);
  const n = idx === 1 || note !== null ? idx : Math.max(furthest, idx);
  // state adjusted during render (React's pattern for state derived from a changing prop)
  if (n !== furthest) setFurthest(n);
  const practice = mode === 'practice';
  // Portrait: the sheet can be pulled up to half or all of the screen. A new stage opens at its
  // own size (half way for a stage with many controls), so a size chosen for one step never hides
  // the next step's scene or graph (teen tester round 7)
  // (the first stage too: its own size, not the low sheet: teen tester round 12)
  const [sheet, setSheet] = useState<{ size: SheetSize; stage: string }>(() => ({
    size: lab.stages[stage]?.sheet ?? 'low',
    stage,
  }));
  const chosen: SheetSize = sheet.stage !== stage ? (mod.sheet ?? 'low') : sheet.size;
  // an open number pad, or a question with its two buttons, needs the sheet at least half way
  // up (a long question pushed its buttons below the low sheet: teen tester round 12)
  const padOpen = useLabView((s) => s.padOpen);
  const size: SheetSize = (padOpen || confirm !== null) && chosen === 'low' ? 'mid' : chosen;
  const setSize = (v: SheetSize) => setSheet({ size: v, stage });
  const [instrFullFor, setInstrFull] = useState<string | null>(null);
  const instrFull = instrFullFor === stage;
  // the camera frames the bench above the sheet
  useEffect(() => useLabView.setState({ sheet: size }), [size]);
  // and a view through the eye or an eyepiece fills exactly what the sheet leaves free
  const panelRef = useRef<HTMLElement>(null);
  const pressed = useRef<Element | null>(null);
  useEffect(() => (panelRef.current ? watchPanel(panelRef.current) : undefined), []);
  // each new stage starts at the top of its part
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo?.({ top: 0 });
  }, [stage]);
  // new feedback is brought into view: it sits above the controls, out of sight once the
  // student has scrolled down to the button that caused it
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  // an opened hint is brought into view (on a small phone it opened out of sight)
  const hintRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (hintOpen) hintRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [hintOpen]);
  // is the instruction cut off? then "more" shows all of it
  const [instrLong, setInstrLong] = useState(false);
  useEffect(() => {
    const el = scrollRef.current?.querySelector<HTMLElement>('.instr');
    if (el?.classList.contains('clamp')) setInstrLong(el.scrollHeight > el.clientHeight + 2);
  }, [stage, instrFull, feedback, size, confirm, interrupt]);
  const confirmRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (confirm) confirmRef.current?.scrollIntoView?.({ block: 'end' });
  }, [confirm]);
  useEffect(() => {
    if (feedback) feedbackRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [feedback]);

  return (
    <section
      ref={panelRef}
      className={'stage-panel' + (size === 'full' ? ' expanded' : size === 'mid' ? ' mid' : '')}
      aria-labelledby="stage-title"
      data-testid="stage-panel"
      data-stage={stage}
      // a press that began on one button never works another that slid under the finger
      onPointerDownCapture={(e) => {
        pressed.current = (e.target as Element).closest('button');
      }}
      onClickCapture={(e) => {
        const on = (e.target as Element).closest('button');
        if (e.detail > 0 && pressed.current && on && on !== pressed.current) e.stopPropagation();
      }}
    >
      <SheetHandle
        size={size}
        onChange={setSize}
        label={size === 'full' ? t('panel.collapse') : t('panel.expand')}
      />
      <header className="stage-head stage-anim" key={stage}>
        <div className="stage-head-text">
          <span className="stage-n" {...enLang(t('panel.stageOf'))}>
            {t('panel.stageOf', { n: Math.min(n, total), total })}
            {note && <span data-testid="stage-note"> · {note}</span>}
          </span>
          <h2 id="stage-title" {...enLang(et(mod.titleKey))}>
            {et(mod.titleKey)}
          </h2>
        </div>
      </header>

      {confirm ? (
        <div
          className="confirm"
          ref={confirmRef}
          role="alertdialog"
          aria-live="assertive"
          data-testid="confirm"
        >
          <p>
            {confirm.choice ? '' : '⚠ '}
            {confirm.scope === 'common' ? t(confirm.key as never) : et(confirm.key, confirm.vars)}
          </p>
          <div className="row two">
            <button
              className="btn"
              data-testid="confirm-no"
              {...enLang(confirm.choice ? et(confirm.choice.noKey, confirm.vars) : t('confirm.no'))}
              onClick={() => {
                confirm.resolve(false);
                lab.session.setState({ confirm: null });
              }}
            >
              {confirm.choice ? et(confirm.choice.noKey, confirm.vars) : t('confirm.no')}
            </button>
            <button
              className="btn primary"
              data-testid="confirm-yes"
              {...enLang(
                confirm.choice ? et(confirm.choice.yesKey, confirm.vars) : t('confirm.yes'),
              )}
              onClick={() => {
                confirm.resolve(true);
                lab.session.setState({ confirm: null });
              }}
            >
              {confirm.choice ? et(confirm.choice.yesKey, confirm.vars) : t('confirm.yes')}
            </button>
          </div>
        </div>
      ) : interrupt ? (
        interrupt
      ) : (
        <>
          {/* the stage's own part scrolls above the footer, never under it */}
          <div className="stage-scroll" data-testid="stage-scroll" ref={scrollRef}>
            {/* one slot for the instruction and for the answer to the last action: a warning that
                came in above the controls pushed them down under the finger (UI study, D71) */}
            <div className={'instr-slot' + (feedback ? ' answer' : '')}>
              {feedback ? (
                <p
                  className={'feedback ' + feedback.tone}
                  role="status"
                  ref={feedbackRef}
                  key={feedback.key + JSON.stringify(feedback.vars ?? {})}
                >
                  {feedback.tone === 'ok' ? '✓ ' : '⚠ '}
                  {et(feedback.key, feedback.vars)}
                </p>
              ) : (
                <p
                  className={'instr' + (instrFull ? '' : ' clamp')}
                  id="stage-instr"
                  data-testid="instr"
                >
                  {et(mod.instrKey)}
                </p>
              )}
              {(feedback || (instrLong && !instrFull)) && (
                <button
                  className="instr-more"
                  data-testid="instr-more"
                  aria-label={t('panel.showInstr')}
                  onClick={() => {
                    lab.session.setState({ feedback: null });
                    setInstrFull(stage);
                  }}
                >
                  <span aria-hidden="true">{feedback ? 'ⓘ' : `… ${t('panel.more')} ▾`}</span>
                </button>
              )}
            </div>
            {hintOpen && (
              <p className="hint" role="note" data-testid="hint" ref={hintRef}>
                💡 {et(mod.hintKey)} <small>{t('panel.hintCost')}</small>
              </p>
            )}
            <div className="stage-body stage-anim" key={stage}>
              <mod.Panel />
            </div>
          </div>
          <footer className="stage-foot">
            {practice ? (
              <>
                <button
                  className="btn small"
                  data-testid="hint-btn"
                  {...enLang(t('panel.hint'))}
                  onClick={lab.flow.toggleHint}
                  aria-expanded={hintOpen}
                  aria-label={hintOpen ? t('panel.hideHint') : t('panel.hint')}
                >
                  <span aria-hidden="true">💡</span>
                  <span className="foot-label">
                    {' '}
                    {hintOpen ? t('panel.hideHint') : t('panel.hint')}
                  </span>
                </button>
                <button
                  className="btn small"
                  data-testid="restart-stage"
                  {...enLang(t('panel.undo'))}
                  onClick={lab.flow.restartStage}
                  aria-label={t('panel.undo')}
                >
                  <span aria-hidden="true">↺</span>
                  <span className="foot-label"> {t('panel.undo')}</span>
                </button>
              </>
            ) : (
              <span className="muted" {...enLang(t('panel.examNoHints'))}>
                {t('panel.examNoHints')}
              </span>
            )}
            <NextButton
              key={stage}
              useWaitingFor={mod.useWaitingFor}
              label={t('panel.next')}
              onNext={lab.flow.nextStage}
            />
          </footer>
        </>
      )}
    </section>
  );
}

/** Keyed by stage so each stage's own hooks keep a stable order. */
/**
 * Grab bar on the top edge of the bottom sheet: swipe up to expand, down to collapse, tap to
 * toggle. Hidden in landscape, where the panel already has the full height.
 */
type SheetSize = 'low' | 'mid' | 'full';
const SIZES: readonly SheetSize[] = ['low', 'mid', 'full'];

function SheetHandle({
  size,
  onChange,
  label,
}: {
  size: SheetSize;
  onChange: (v: SheetSize) => void;
  label: string;
}) {
  const expanded = size !== 'low';
  const i = SIZES.indexOf(size);
  const up = SIZES[Math.min(SIZES.length - 1, i + 1)]!;
  const down = SIZES[Math.max(0, i - 1)]!;
  const start = useRef<{ id: number; y: number } | null>(null);
  return (
    <button
      className="sheet-handle"
      data-testid="sheet-handle"
      aria-expanded={expanded}
      aria-label={label}
      title={label}
      onPointerDown={(e) => {
        start.current = { id: e.pointerId, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s || s.id !== e.pointerId) return;
        const dy = e.clientY - s.y;
        // a long swipe goes all the way; a short one, or a tap, one size at a time
        if (dy < -160) onChange('full');
        else if (dy < -24) onChange(up);
        else if (dy > 160) onChange('low');
        else if (dy > 24) onChange(down);
        else onChange(size === 'full' ? 'low' : up);
      }}
      onPointerCancel={() => (start.current = null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onChange(size === 'full' ? 'low' : up);
        }
      }}
    >
      <span aria-hidden="true" />
    </button>
  );
}

/**
 * Next, and while it is disabled, what the stage still waits for (one line above the footer
 * buttons): a disabled Next never appears without a reason.
 */
function NextButton({
  useWaitingFor,
  label,
  onNext,
}: {
  useWaitingFor: () => Waiting;
  label: string;
  onNext: () => Promise<void>;
}) {
  const et = useLab().useExpT();
  const waiting = useWaitingFor();
  const [full, setFull] = useState(false);
  const why =
    waiting === null
      ? null
      : typeof waiting === 'string'
        ? et(waiting)
        : et(waiting.key, waiting.vars);
  return (
    <>
      {why && (
        <p
          className={'next-why' + (full ? ' full' : '')}
          data-testid="next-why"
          id="next-why"
          role="status"
          onClick={() => setFull(!full)}
        >
          <span aria-hidden="true">⏳ </span>
          {why}
        </p>
      )}
      <button
        className="btn primary"
        data-testid="next-stage"
        {...enLang(label)}
        disabled={why !== null}
        aria-describedby={why ? 'next-why' : undefined}
        onClick={() => void onNext()}
      >
        {label}
      </button>
    </>
  );
}
