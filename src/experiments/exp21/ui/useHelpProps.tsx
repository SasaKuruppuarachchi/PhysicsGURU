import type { ReactNode } from 'react';
import { StepHelp } from '../../../ui/StepHelp';
import { useGame } from '../game';
import { useExpT, type Exp21Key } from '../i18n';
import { ownNumbers, passesUsed, unlock } from '../help';

/** What <CalcSteps> needs to show the hints (D87) under the wrong steps of a stage. */
export function useHelpProps() {
  const et = useExpT();
  const g = useGame();
  return (
    part: 'count' | 'calc',
    steps: readonly string[],
    answer: (step: string) => number,
  ): { fixed: Record<string, boolean>; below: (step: string) => ReactNode } => {
    const help = g[part].help ?? {};
    const lastUnlocked = steps.findLastIndex((s) => help[s]?.unlocked);
    return {
      // an unlocked answer rests on the steps before it, so those stay as they are
      fixed: Object.fromEntries(steps.map((s, i) => [s, i <= lastUnlocked])),
      below: (step) => {
        const h = help[step];
        if (!h) return null;
        const i = steps.indexOf(step);
        return (
          <StepHelp
            id={step}
            help={h}
            hints={[
              et(`hint.${step}.1` as Exp21Key),
              et(`hint.${step}.2` as Exp21Key),
              et('help.numbers', { x: ownNumbers(step, g) }),
            ]}
            ready={steps
              .slice(0, i)
              .every((s) => help[s]?.ok && help[s].last === g[part].entered[s])}
            passesUsed={passesUsed(g)}
            onUnlock={(how) => void unlock(part, step, answer(step), how)}
          />
        );
      },
    };
  };
}
