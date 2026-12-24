/**
 * The relations in the notebook. In practice the one a step needs is shown from that step's second
 * hint on, or once the step is right (D88); a law or a constant (no steps) is always there.
 * An exam shows them all, and says once (not under the `small` list) that the real one may not (D89).
 */
import { useStore } from 'zustand';
import { useLab } from '../engine/lab';
import type { HelpPart } from '../engine/ladder';
import type { Help } from '../engine/stepHelp';

export type FormulaLine = readonly [text: string, ...steps: string[]];

export function Formulas({
  help,
  part,
  lines,
  small,
}: {
  help: Help;
  part: HelpPart;
  lines: readonly FormulaLine[];
  small?: boolean;
}) {
  const et = useLab().useExpT();
  useStore(help.session);
  const shown = lines.filter(
    ([, ...steps]) => !steps.length || steps.some((s) => help.open(part, s)),
  );
  return (
    <>
      {shown.map(([text]) => (
        <p className={'formula' + (small ? ' small' : '')} key={text}>
          {text}
        </p>
      ))}
      {!help.on() && !small && (
        <p className="muted small" data-testid="formulas-exam">
          📝 {et('help.formulasExam')}
        </p>
      )}
      {shown.length < lines.length && (
        <p className="muted small" data-testid="formulas-hidden">
          🔒 {et('help.formulas')}
        </p>
      )}
    </>
  );
}
