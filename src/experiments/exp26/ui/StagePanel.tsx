import { useRef, useState } from 'react';
import { STAGES } from '../stages';
import { STAGE_IDS } from '../content';
import { useGame } from '../game';
import { nextStage, restartStage, useHint } from '../flow';
import { useExpT, type Exp26Key } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { ReadingPad } from './ReadingPad';
import type { Waiting } from '../../../engine/stages';

/** Bottom sheet (portrait) / side panel (landscape) for the current stage. */
export function StagePanel() {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  const mode = useGame((s) => s.mode);
  const hintOpen = useGame((s) => s.hintOpen);
  const reading = useGame((s) => s.reading);
  const feedback = useGame((s) => s.feedback);
  const confirm = useGame((s) => s.confirm);
  const mod = STAGES[stage];
  const total = STAGE_IDS.length - 1;
  const n = STAGE_IDS.indexOf(stage) + 1;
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
        label={expanded ? et('panel.collapse') : et('panel.expand')}
      />
      <header className="stage-head stage-anim" key={stage}>
        <div className="stage-head-text">
          <span className="stage-n" {...enLang(et('panel.stageOf'))}>
            {et('panel.stageOf', { n: Math.min(n, total), total })}
          </span>
          <h2 id="stage-title" {...enLang(et(mod.titleKey as Exp26Key))}>
            {et(mod.titleKey as Exp26Key)}
          </h2>
        </div>
        <button
          className="btn small icon"
          data-testid="instr-toggle"
          aria-expanded={instrOpen}
          aria-controls="stage-instr"
          aria-label={instrOpen ? et('panel.hideInstr') : et('panel.showInstr')}
          title={instrOpen ? et('panel.hideInstr') : et('panel.showInstr')}
          onClick={() => setFoldedFor(instrOpen ? stage : null)}
        >
          {instrOpen ? '▾' : 'ⓘ'}
        </button>
      </header>

      {confirm ? (
        <div className="confirm" role="alertdialog" aria-live="assertive" data-testid="confirm">
          <p>⚠ {et(confirm.key as Exp26Key)}</p>
          <div className="row two">
            <button
              className="btn"
              data-testid="confirm-no"
              {...enLang(et('confirm.no'))}
              onClick={() => {
                confirm.resolve(false);
                useGame.setState({ confirm: null });
              }}
            >
              {et('confirm.no')}
            </button>
            <button
              className="btn primary"
              data-testid="confirm-yes"
              {...enLang(et('confirm.yes'))}
              onClick={() => {
                confirm.resolve(true);
                useGame.setState({ confirm: null });
              }}
            >
              {et('confirm.yes')}
            </button>
          </div>
        </div>
      ) : reading ? (
        <ReadingPad task={reading} key={JSON.stringify(reading)} />
      ) : (
        <>
          {instrOpen && (
            // collapsed sheet: clamped to 3 lines; a tap pulls the sheet up to show all of it
            <p className="instr" id="stage-instr" onClick={() => setExpanded(true)}>
              {et(mod.instrKey as Exp26Key)}
            </p>
          )}
          {hintOpen && (
            <p className="hint" role="note" data-testid="hint">
              💡 {et(mod.hintKey as Exp26Key)}
            </p>
          )}
          {feedback && (
            <p className={'feedback ' + feedback.tone} role="status">
              {feedback.tone === 'ok' ? '✓ ' : '⚠ '}
              {et(feedback.key as Exp26Key, feedback.vars)}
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
                  {...enLang(et('panel.hint'))}
                  onClick={useHint}
                  aria-expanded={hintOpen}
                  aria-label={hintOpen ? et('panel.hideHint') : et('panel.hint')}
                >
                  <span aria-hidden="true">💡</span>
                  <span className="foot-label">
                    {' '}
                    {hintOpen ? et('panel.hideHint') : et('panel.hint')}
                  </span>
                </button>
                <button
                  className="btn small"
                  data-testid="restart-stage"
                  {...enLang(et('panel.undo'))}
                  onClick={restartStage}
                  aria-label={et('panel.undo')}
                >
                  <span aria-hidden="true">↺</span>
                  <span className="foot-label"> {et('panel.undo')}</span>
                </button>
              </>
            ) : (
              <span className="muted" {...enLang(et('panel.examNoHints'))}>
                {et('panel.examNoHints')}
              </span>
            )}
            <NextButton key={stage} useWaitingFor={mod.useWaitingFor} label={et('panel.next')} />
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
function NextButton({ useWaitingFor, label }: { useWaitingFor: () => Waiting; label: string }) {
  const et = useExpT();
  const waiting = useWaitingFor();
  const why =
    waiting === null
      ? null
      : typeof waiting === 'string'
        ? et(waiting as Exp26Key)
        : et(waiting.key as Exp26Key, waiting.vars);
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
        onClick={() => void nextStage()}
      >
        {label}
      </button>
    </>
  );
}
