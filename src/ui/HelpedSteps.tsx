/**
 * The steps of a table or a calculation with the hints of practice under them (D87, D88): the
 * relation is not in a step's name until its second hint. In an exam it is the plain step list.
 */
import { useStore } from 'zustand';
import { useLab } from '../engine/lab';
import { passesField, type HelpPart } from '../engine/ladder';
import { bareLabel } from '../engine/relation';
import type { Help } from '../engine/stepHelp';
import { CalcSteps, type CalcStepSpec } from './CalcSteps';
import { StepHelp } from './StepHelp';

export function HelpedSteps({
  help,
  part,
  steps,
  relation,
  lockRight,
  onEnter,
  onCheck,
}: {
  help: Help;
  part: HelpPart;
  steps: readonly CalcStepSpec[];
  /** the second hint of a step (translated); n counts from 1 */
  relation: (id: string, n: number) => string;
  /** practice: the steps are closed once all are right (the table fills in the rest then) */
  lockRight?: boolean;
  onEnter: (id: string, v: number) => void;
  onCheck: () => void;
}) {
  const et = useLab().useExpT();
  const g = useStore(help.session);
  const { entered, checks, help: map = {} } = help.state(part, g);
  if (!help.on(g))
    return (
      <CalcSteps
        steps={steps}
        entered={entered}
        marks={null}
        locked={checks > 0}
        onEnter={onEnter}
        onCheck={onCheck}
      />
    );
  const spec = help.spec(part);
  const right = (id: string) => !!map[id]?.ok && map[id].last === entered[id];
  // an unlocked answer rests on the steps before it, so those stay as they are
  const lastUnlocked = steps.findLastIndex((s) => map[s.id]?.unlocked && right(s.id));
  return (
    <CalcSteps
      steps={steps.map((s) => (help.open(part, s.id) ? s : { ...s, label: bareLabel(s.label) }))}
      entered={entered}
      marks={checks > 0 ? help.marks(part) : null}
      locked={!!lockRight && help.filled(part, g)}
      onEnter={onEnter}
      onCheck={onCheck}
      fixed={Object.fromEntries(steps.map((s, i) => [s.id, i <= lastUnlocked]))}
      below={(id) => {
        const h = map[id];
        if (!h) return null;
        const i = steps.findIndex((s) => s.id === id);
        return (
          <StepHelp
            id={id}
            help={h}
            hints={[
              et(spec.nudge?.(id) ?? `hint.${id}.1`),
              relation(id, i + 1),
              et('help.numbers', { x: spec.numbers(id) }),
            ]}
            ready={steps.slice(0, i).every((s) => right(s.id))}
            passesUsed={passesField(g).passesUsed ?? 0}
            onUnlock={(how) => void help.unlock(part, id, how)}
          />
        );
      }}
    />
  );
}
