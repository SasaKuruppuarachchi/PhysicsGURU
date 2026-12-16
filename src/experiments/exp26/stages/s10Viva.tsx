import { useState } from 'react';
import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useRun } from '../run';
import { useExpT, type Exp26Key } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { CONFIG, VIVA } from '../content';
import { createRng } from '../../../sim/rng';

/** Deterministic choice of questions for a seed (Fisher–Yates on a forked stream). */
export function vivaIds(seed: number, n = CONFIG.vivaCount): string[] {
  const rng = createRng(seed).fork('viva');
  const ids = VIVA.map((q) => q.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  return ids.slice(0, n);
}

const question = (id: string) => VIVA.find((q) => q.id === id)!;

export function answer(option: number): void {
  const g = useGame.getState();
  const id = g.viva.ids[g.viva.answers.length];
  if (!id) return;
  const right = option === question(id).correct;
  useGame.setState({
    viva: {
      ...g.viva,
      answers: [...g.viva.answers, option],
      correct: g.viva.correct + (right ? 1 : 0),
    },
  });
}

function Panel() {
  const et = useExpT();
  const viva = useGame((s) => s.viva);
  const practice = useGame((s) => s.mode === 'practice');
  // practice mode: index of the answered question whose explanation is showing
  const [review, setReview] = useState<number | null>(null);
  const n = viva.answers.length;

  if (practice && review !== null) {
    const q = question(viva.ids[review]!);
    const chosen = viva.answers[review]!;
    const right = chosen === q.correct;
    return (
      <div className="stack" data-testid="viva-review">
        <p
          className={'feedback ' + (right ? 'ok' : 'warn')}
          role="status"
          {...enLang(right ? et('viva.right') : et('viva.wrong'))}
        >
          {right ? '✓ ' + et('viva.right') : '✗ ' + et('viva.wrong')}
        </p>
        {!right && (
          <p>
            <strong>{et(`viva.${q.id}.o${q.correct}` as Exp26Key)}</strong>
          </p>
        )}
        <p className="hint">{et(`viva.${q.id}.why` as Exp26Key)}</p>
        {n < viva.ids.length && (
          <button
            className="btn primary"
            data-testid="viva-next"
            onClick={() => setReview(null)}
            {...enLang(et('viva.next'))}
          >
            {et('viva.next')}
          </button>
        )}
      </div>
    );
  }

  if (n >= viva.ids.length)
    return (
      <p className="step-prompt" data-testid="viva-done" {...enLang(et('viva.doneExam'))}>
        {practice ? et('viva.done', { c: viva.correct, n: viva.ids.length }) : et('viva.doneExam')}
      </p>
    );

  const q = question(viva.ids[n]!);
  return (
    <div className="stack" data-testid="viva-question" data-qid={q.id}>
      <span className="stage-n" {...enLang(et('viva.qOf'))}>
        {et('viva.qOf', { n: n + 1, total: viva.ids.length })}
      </span>
      <p className="viva-q">
        <strong>{et(`viva.${q.id}.q` as Exp26Key)}</strong>
      </p>
      <div className="viva-options" role="group">
        {Array.from({ length: q.options }, (_, i) => (
          <button
            key={i}
            className="btn viva-option"
            data-testid={`viva-opt-${i}`}
            onClick={() => {
              answer(i);
              if (practice) setReview(n);
            }}
          >
            <span className="opt-letter">{'ABCD'[i]}</span>
            {et(`viva.${q.id}.o${i}` as Exp26Key)}
          </button>
        ))}
      </div>
    </div>
  );
}

export const vivaStage: StageModule = {
  id: 'viva',
  camera: 'calorimeter',
  titleKey: 'stage.viva.title',
  instrKey: 'stage.viva.instr',
  hintKey: 'stage.viva.hint',
  enter: () => {
    const g = useGame.getState();
    if (g.viva.ids.length === 0)
      useGame.setState({ viva: { ...g.viva, ids: vivaIds(useRun.getState().seed) } });
  },
  useWaitingFor: () => {
    const total = useGame((s) => s.viva.ids.length);
    const answered = useGame((s) => s.viva.answers.length);
    return total > 0 && answered >= total ? null : { key: 'wait.viva', vars: { total } };
  },
  autoFill: () => {
    const g = useGame.getState();
    const answers = g.viva.ids.map((id) => question(id).correct);
    useGame.setState({ viva: { ...g.viva, answers, correct: answers.length } });
  },
  Panel,
};
