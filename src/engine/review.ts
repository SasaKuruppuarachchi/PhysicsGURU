/**
 * "Look at your answers" after an exam (D86): each stage with typed or chosen answers tells what
 * the student gave, what is right and why. Only the results screen of an exam reads it, once the
 * attempt is saved, so nothing is given away while the exam runs.
 */
import { angleText } from '../ui/angle';
import type { CalcStepSpec } from '../ui/CalcSteps';

export interface ReviewLine {
  id: string;
  /** the question, or the step's label (translated, like the other texts) */
  label: string;
  /** null: nothing was answered */
  given: string | null;
  right: string;
  ok: boolean;
  /** a short reason, or null when none is needed */
  why: string | null;
}

/** A step's value as the calculation panel writes it. */
export function stepText(spec: CalcStepSpec, v: number): string {
  const n = spec.angle ? `${angleText(v)}′` : String(v);
  return `${n.replace('-', '−')}${spec.unit ? ` ${spec.unit}` : ''}`;
}

/** The lines of a <CalcSteps> stage. */
export function reviewSteps(
  specs: readonly CalcStepSpec[],
  a: {
    entered: Readonly<Record<string, number | undefined>>;
    ok: Readonly<Record<string, boolean>>;
    /** the right values from the student's own readings, not from their earlier steps */
    right: Readonly<Record<string, number | null | undefined>>;
    round: (id: string, v: number) => number;
    /** what a wrong step should have been; n counts from 1 */
    why: (id: string, n: number) => string;
  },
): ReviewLine[] {
  return specs.flatMap((s, i): ReviewLine[] => {
    const right = a.right[s.id];
    if (right === null || right === undefined) return [];
    const given = a.entered[s.id];
    const ok = a.ok[s.id] === true;
    return [
      {
        id: s.id,
        label: s.label,
        given: given === undefined ? null : stepText(s, given),
        right: stepText(s, a.round(s.id, right)),
        ok,
        why: ok ? null : a.why(s.id, i + 1),
      },
    ];
  });
}
