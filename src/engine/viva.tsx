/**
 * The viva stage shared by every experiment: a seeded choice of multiple-choice questions, one
 * at a time; practice mode explains each answer. Question text lives in the experiment's bundle
 * as viva.<id>.q / .o<n> / .why; the stage's instruction and hint as stage.viva.instr / .hint.
 */
import { useState } from 'react';
import { useStore, type StoreApi } from 'zustand';
import type { StageModule } from './stages';
import { useLab } from './lab';
import { enLang } from '../i18n/translator';
import { createRng } from '../sim/rng';
import type { Mode } from '../app/settings';

export interface VivaQuestion {
  id: string;
  options: number;
  /** index of the right option */
  correct: number;
}

export interface VivaState {
  ids: string[];
  answers: number[];
  correct: number;
}

export function emptyViva(): VivaState {
  return { ids: [], answers: [], correct: 0 };
}

/** Deterministic choice of questions for a seed (Fisher–Yates on a forked stream). */
export function vivaIds(questions: readonly VivaQuestion[], seed: number, n: number): string[] {
  const rng = createRng(seed).fork('viva');
  const ids = questions.map((q) => q.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  return ids.slice(0, n);
}

/**
 * The order the options of one question are shown in, for a seed: shuffled so the right answer
 * is not always in the same place (the option index, not the place, is what is recorded).
 */
export function optionOrder(seed: number, id: string, n: number): number[] {
  const rng = createRng(seed).fork('viva-options-' + id);
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}

interface VivaHost {
  viva: VivaState;
  mode: Mode;
}

export interface VivaStage {
  stage: StageModule;
  /** answer the current question (UI and tests) */
  answer: (option: number) => void;
}

export function createVivaStage<T extends VivaHost>(cfg: {
  questions: readonly VivaQuestion[];
  count: number;
  store: StoreApi<T>;
  seed: () => number;
  camera: string;
}): VivaStage {
  const { questions, store } = cfg;
  const question = (id: string) => questions.find((q) => q.id === id)!;
  const setViva = (viva: VivaState) => store.setState({ viva } as Partial<T>);

  const answer = (option: number): void => {
    const v = store.getState().viva;
    const id = v.ids[v.answers.length];
    if (!id) return;
    const right = option === question(id).correct;
    setViva({ ...v, answers: [...v.answers, option], correct: v.correct + (right ? 1 : 0) });
  };

  function Panel() {
    const et = useLab().useExpT();
    const viva = useStore(store, (s) => s.viva);
    const practice = useStore(store, (s) => s.mode === 'practice');
    // practice mode: index of the answered question whose explanation is showing
    const [review, setReview] = useState<number | null>(null);
    const n = viva.answers.length;
    if (practice && review !== null) {
      const q = question(viva.ids[review]!);
      const right = viva.answers[review]! === q.correct;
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
              <strong>{et(`viva.${q.id}.o${q.correct}`)}</strong>
            </p>
          )}
          <p className="hint">{et(`viva.${q.id}.why`)}</p>
          {n < viva.ids.length && (
            <button
              className="btn primary sticky-next"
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
          {practice
            ? et('viva.done', { c: viva.correct, n: viva.ids.length })
            : et('viva.doneExam')}
        </p>
      );
    const q = question(viva.ids[n]!);
    return (
      <div className="stack" data-testid="viva-question" data-qid={q.id}>
        <span className="stage-n" {...enLang(et('viva.qOf'))}>
          {et('viva.qOf', { n: n + 1, total: viva.ids.length })}
        </span>
        <p className="viva-q">
          <strong>{et(`viva.${q.id}.q`)}</strong>
        </p>
        <div className="viva-options" role="group">
          {optionOrder(cfg.seed(), q.id, q.options).map((i, place) => (
            <button
              key={i}
              className="btn viva-option"
              data-testid={`viva-opt-${i}`}
              onClick={() => {
                answer(i);
                if (practice) setReview(n);
              }}
            >
              <span className="opt-letter">{'ABCD'[place]}</span>
              {et(`viva.${q.id}.o${i}`)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const stage: StageModule = {
    id: 'viva',
    camera: cfg.camera,
    titleKey: 'stage.viva.title',
    instrKey: 'stage.viva.instr',
    hintKey: 'stage.viva.hint',
    enter: () => {
      const v = store.getState().viva;
      if (v.ids.length === 0) setViva({ ...v, ids: vivaIds(questions, cfg.seed(), cfg.count) });
    },
    useWaitingFor: () => {
      const total = useStore(store, (s) => s.viva.ids.length);
      const answered = useStore(store, (s) => s.viva.answers.length);
      return total > 0 && answered >= total ? null : { key: 'wait.viva', vars: { total } };
    },
    autoFill: () => {
      const v = store.getState().viva;
      const answers = v.ids.map((id) => question(id).correct);
      setViva({ ...v, answers, correct: answers.length });
    },
    // every reason is given, also for a right answer: the exam showed none of them
    review: (et) => {
      const v = store.getState().viva;
      return v.ids.map((id, i) => {
        const a = v.answers[i];
        const { correct } = question(id);
        return {
          id,
          label: et(`viva.${id}.q`),
          given: a === undefined ? null : et(`viva.${id}.o${a}`),
          right: et(`viva.${id}.o${correct}`),
          ok: a === correct,
          why: et(`viva.${id}.why`),
        };
      });
    },
    Panel,
  };
  return { stage, answer };
}
