/**
 * 21(i): before any reading, the scale's own numbers: one main division, the vernier's divisions
 * and the main divisions they cover, and the least count (sheet: 0.5°, 30, 29, 1′).
 */
import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { HelpedSteps } from '../../../ui/HelpedSteps';
import { addMistake, useGame } from '../game';
import { useExpT, type Exp21Key } from '../i18n';
import { help } from '../help';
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
  if (first && wrong) addMistake('calc_error');
  useGame.setState({
    count: {
      ...g.count,
      checks: g.count.checks + 1,
      firstCorrect: first ? right : g.count.firstCorrect,
      help: help.after('count', ok),
    },
    feedback: help.feedback(!wrong, 'count.allRight'),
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
  return (
    <HelpedSteps
      help={help}
      part="count"
      steps={specs(et)}
      relation={(id) => et(`hint.${id}.2` as Exp21Key)}
      onEnter={setCount}
      onCheck={checkCount}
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
  beforeNext: () => help.next('count', checkCount),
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
