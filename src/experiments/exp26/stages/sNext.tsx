import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';

/** Placeholder until milestone 5 (graph, calculation, viva, results). */
function Panel() {
  const r = useGame((s) => s.readings);
  return (
    <pre className="muted" data-testid="summary">
      m₁ {r.m1?.value} g · m₂ {r.m2?.value} g · m₃ {r.m3?.value} g · θs {r.thetaS} · θR{' '}
      {r.thetaR?.value} · {r.table.length} θ
    </pre>
  );
}

export const nextPlaceholder: StageModule = {
  id: 'next',
  camera: 'overview',
  titleKey: 'stage.next.title',
  instrKey: 'stage.next.instr',
  hintKey: 'stage.next.instr',
  useCanAdvance: () => false,
  Panel,
};
