import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { submitReading } from '../readings';
import { diameterTruth, spacingTruth } from '../truth';
import { CONFIG } from '../content';

const SUB = '₁₂₃₄';

/** Callipers on the rod at place i, and the pad for Dᵢ. */
export function measureD(i: number): void {
  useRun.setState({ calliperAt: i });
  useGame.setState({ reading: { kind: 'D', i } });
}

function DPanel() {
  const et = useExpT();
  const D = useGame((s) => s.readings.D);
  const busy = useGame((s) => s.reading !== null);
  return (
    <div className="stack">
      <ul className="item-list">
        {CONFIG.diameterAt.map((_, i) => (
          <li key={i}>
            <span>{et('D.place', { n: i + 1 })}</span>
            {D[i] ? (
              <span data-testid={`D${i + 1}-done`}>
                <span className="done-tag" aria-hidden>
                  ✓
                </span>{' '}
                D{SUB[i]} = {D[i]!.value.toFixed(2)} mm
              </span>
            ) : (
              <button
                className="btn small primary"
                data-testid={`measure-D${i + 1}`}
                disabled={busy}
                onClick={() => measureD(i)}
              >
                📏 {et('D.measure', { n: `D${SUB[i]}` })}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export const DStage: StageModule = {
  id: 'D',
  camera: 'callipers',
  titleKey: 'stage.D.title',
  instrKey: 'stage.D.instr',
  hintKey: 'stage.D.hint',
  enter: () => useRun.setState({ calliperAt: -1 }),
  useWaitingFor: () => {
    const left = useGame((s) => s.readings.D.filter((x) => x === null).length);
    return left === 0 ? null : { key: 'wait.D', vars: { n: left } };
  },
  beforeNext: async () => {
    useRun.setState({ calliperAt: -1 });
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    CONFIG.diameterAt.forEach((_, i) => {
      if (useGame.getState().readings.D[i] === null)
        submitReading({ kind: 'D', i }, diameterTruth(lab, i));
    });
  },
  Panel: DPanel,
};

/** Choose the tool for d, then read it. */
export function measureSpacing(by: 'vernier' | 'rule'): void {
  useRun.setState({ dTool: by });
  useGame.setState({ reading: { kind: 'd', by } });
}

function SpacingPanel() {
  const et = useExpT();
  const d = useGame((s) => s.readings.d);
  const busy = useGame((s) => s.reading !== null);
  if (d)
    return (
      <p data-testid="d-done">
        <span className="done-tag" aria-hidden>
          ✓
        </span>{' '}
        d = {d.by === 'rule' ? d.value.toFixed(0) : d.value.toFixed(2)} mm ·{' '}
        {et(d.by === 'rule' ? 'd.byRule' : 'd.byVernier')}
      </p>
    );
  return (
    <div className="stack">
      <p>{et('d.ask')}</p>
      <div className="row gap-buttons">
        <button
          className="btn"
          data-testid="d-vernier"
          disabled={busy}
          onClick={() => measureSpacing('vernier')}
        >
          🔧 {et('d.vernier')}
        </button>
        <button
          className="btn"
          data-testid="d-rule"
          disabled={busy}
          onClick={() => measureSpacing('rule')}
        >
          📏 {et('d.rule')}
        </button>
      </div>
    </div>
  );
}

export const dStage: StageModule = {
  id: 'd',
  camera: 'rod',
  titleKey: 'stage.d.title',
  instrKey: 'stage.d.instr',
  hintKey: 'stage.d.hint',
  useWaitingFor: () => {
    const done = useGame((s) => s.readings.d !== null);
    return done ? null : 'wait.d';
  },
  autoFill: () => {
    if (useGame.getState().readings.d) return;
    const lab = useRun.getState().lab;
    useRun.setState({ dTool: 'vernier' });
    submitReading({ kind: 'd', by: 'vernier' }, spacingTruth(lab, 'vernier'));
  },
  Panel: SpacingPanel,
};
