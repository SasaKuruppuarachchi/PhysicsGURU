/**
 * 21(i): before any reading, the scale's own numbers: one main division, the vernier's divisions
 * and the main divisions they cover, and the least count (sheet: 0.5°, 30, 29, 1′).
 */
import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { CalcSteps } from '../../../ui/CalcSteps';
import { addMistake, askConfirm, useGame } from '../game';
import { useExpT, type Exp21Key } from '../i18n';
import { helpAfter, ladderOn, marksOf, unchecked } from '../help';
import { useHelpProps } from '../ui/useHelpProps';
import { CONFIG, COUNT_STEPS, type CountStep } from '../content';

const UNIT: Record<CountStep, string> = { mainDiv: '°', divs: '', span: '', lc: '′' };

export function countOk(entered: Record<string, number>): Record<CountStep, boolean> {
  const want = CONFIG.count;
  const near = (v: number | undefined, w: number) => v !== undefined && Math.abs(v - w) < 1e-6;
  return {
    mainDiv: near(entered.mainDiv, want.mainDiv),
    divs: near(entered.divs, want.divs),
    span: near(entered.span, want.span),
    // the least count from the student's own numbers (or the right one)
    lc:
      near(entered.lc, want.lc) ||
      (entered.mainDiv !== undefined &&
        entered.divs !== undefined &&
        entered.span !== undefined &&
        entered.divs > 0 &&
        near(
          entered.lc,
          entered.mainDiv * 60 - (entered.span * entered.mainDiv * 60) / entered.divs,
        )),
  };
}

export function setCount(step: string, v: number): void {
  const g = useGame.getState();
  useGame.setState({
    count: { ...g.count, entered: { ...g.count.entered, [step]: v } },
    feedback: null,
  });
}

export function checkCount(): void {
  const g = useGame.getState();
  const ok = countOk(g.count.entered);
  const right = COUNT_STEPS.filter((s) => ok[s]).length;
  const first = g.count.checks === 0;
  const wrong = COUNT_STEPS.find((s) => !ok[s]);
  const ladder = ladderOn(g);
  if (first && wrong) addMistake('calc_error');
  useGame.setState({
    count: {
      ...g.count,
      checks: g.count.checks + 1,
      firstCorrect: first ? right : g.count.firstCorrect,
      help: helpAfter('count', COUNT_STEPS, ok),
    },
    feedback: wrong
      ? { key: ladder ? 'help.look' : `count.wrong.${wrong}`, tone: 'warn' }
      : { key: 'count.allRight', tone: 'ok' },
  });
}

function specs(et: ReturnType<typeof useExpT>) {
  return COUNT_STEPS.map((id) => ({
    id,
    label: et(`count.${id}` as Exp21Key),
    unit: UNIT[id],
  }));
}

function Panel() {
  const et = useExpT();
  const count = useGame((s) => s.count);
  const mode = useGame((s) => s.mode);
  const ladder = ladderOn();
  const helpProps = useHelpProps();
  const marks =
    count.checks === 0 || mode !== 'practice'
      ? null
      : ladder
        ? marksOf(count.help, count.entered)
        : countOk(count.entered);
  return (
    <CalcSteps
      steps={specs(et)}
      entered={count.entered}
      marks={marks}
      locked={mode === 'exam' && count.checks > 0}
      onEnter={setCount}
      onCheck={checkCount}
      {...(ladder && helpProps('count', COUNT_STEPS, (s) => CONFIG.count[s as CountStep]))}
    />
  );
}

export const countStage: StageModule = {
  id: 'count',
  camera: 'overview',
  sheet: 'mid',
  titleKey: 'stage.count.title',
  instrKey: 'stage.count.instr',
  hintKey: 'stage.count.hint',
  useWaitingFor: () => {
    const et = useExpT();
    const checked = useGame((s) => s.count.checks > 0);
    return checked ? null : { key: 'wait.calc', vars: { check: et('calc.check') } };
  },
  // practice: a step still marked wrong asks before moving on (the stage note: tester round 13)
  beforeNext: async () => {
    if (unchecked('count')) checkCount();
    const g = useGame.getState();
    const wrong = COUNT_STEPS.some((s) => !countOk(g.count.entered)[s]);
    return !wrong || g.mode !== 'practice' || askConfirm('calc.stillWrong');
  },
  autoFill: () => {
    const w = CONFIG.count;
    setCount('mainDiv', w.mainDiv);
    setCount('divs', w.divs);
    setCount('span', w.span);
    setCount('lc', w.lc);
    checkCount();
  },
  review: (et) => {
    const { entered } = useGame.getState().count;
    return reviewSteps(specs(et), {
      entered,
      ok: countOk(entered),
      right: CONFIG.count,
      round: (_, v) => v,
      why: (id) => et(`count.wrong.${id}`),
    });
  },
  Panel,
};
