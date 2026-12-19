import { useRef, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { useLab } from '../engine/lab';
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
  const n = lab.ids.indexOf(stage) + 1;
  const practice = mode === 'practice';
  // The instruction can be folded away (short landscape screens); it opens again on each new stage.
  const [foldedFor, setFoldedFor] = useState<string | null>(null);
  const instrOpen = foldedFor !== stage;
  // Portrait: the sheet can be pulled up to see all its content; it drops back on each new stage.
  const [expandedFor, setExpandedFor] = useState<string | null>(null);
  const expanded = expandedFor === stage;
  const setExpanded = (v: boolean) => setExpandedFor(v ? stage : null);

  return (
    <section
      className={'stage-panel' + (expanded ? ' expanded' : '')}
      aria-labelledby="stage-title"
      data-testid="stage-panel"
      data-stage={stage}
    >
      <SheetHandle
        expanded={expanded}
        onChange={setExpanded}
        label={expanded ? t('panel.collapse') : t('panel.expand')}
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
        <button
          className="btn small icon"
          data-testid="instr-toggle"
          aria-expanded={instrOpen}
          aria-controls="stage-instr"
          aria-label={instrOpen ? t('panel.hideInstr') : t('panel.showInstr')}
          title={instrOpen ? t('panel.hideInstr') : t('panel.showInstr')}
          onClick={() => setFoldedFor(instrOpen ? stage : null)}
        >
          {instrOpen ? '▾' : 'ⓘ'}
        </button>
      </header>

      {confirm ? (
        <div className="confirm" role="alertdialog" aria-live="assertive" data-testid="confirm">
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
          {instrOpen && (
            // collapsed sheet: clamped to 3 lines; a tap pulls the sheet up to show all of it
            <p className="instr" id="stage-instr" onClick={() => setExpanded(true)}>
              {et(mod.instrKey)}
            </p>
          )}
          {hintOpen && (
            <p className="hint" role="note" data-testid="hint">
              💡 {et(mod.hintKey)}
            </p>
          )}
          {feedback && (
            <p className={'feedback ' + feedback.tone} role="status">
              {feedback.tone === 'ok' ? '✓ ' : '⚠ '}
              {et(feedback.key, feedback.vars)}
            </p>
          )}
          <div className="stage-body stage-anim" key={stage}>
            <mod.Panel />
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
function SheetHandle({
  expanded,
  onChange,
  label,
}: {
  expanded: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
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
        if (dy < -24) onChange(true);
        else if (dy > 24) onChange(false);
        else onChange(!expanded);
      }}
      onPointerCancel={() => (start.current = null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onChange(!expanded);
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
  const why =
    waiting === null
      ? null
      : typeof waiting === 'string'
        ? et(waiting)
        : et(waiting.key, waiting.vars);
  return (
    <>
      {why && (
        <p className="next-why" data-testid="next-why" id="next-why" role="status">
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
