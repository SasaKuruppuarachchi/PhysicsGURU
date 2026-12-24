import { roundedTooFar } from '../../../engine/rounding';
import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT } from '../i18n';
import { CalcSteps } from '../../../ui/CalcSteps';
import { checkTable, tableExpected } from '../analysis';

const STEPS = ['invRp', 'invL'] as const;

/** Practice mode may move on after this many checks even if the row is still wrong. */
const GIVE_AFTER = 2;

export function setTableEntry(step: string, v: number): void {
  const t = useGame.getState().table;
  useGame.setState({ table: { ...t, entered: { ...t.entered, [step]: v } }, feedback: null });
}

export function checkTableNow(): void {
  const g = useGame.getState();
  const ok = checkTable(g.table.entered);
  const all = ok.invRp && ok.invL;
  const first = g.table.checks === 0;
  if (first && !all) addMistake('calc_error');
  const exp = tableExpected(g);
  const wrong = ok.invRp ? 'invL' : 'invRp';
  const v = g.table.entered[wrong];
  const want = exp?.[wrong];
  const rounded = roundedTooFar(v, want);
  useGame.setState({
    table: { ...g.table, checks: g.table.checks + 1, firstOk: first ? all : g.table.firstOk },
    feedback: all
      ? { key: g.table.firstOk === false ? 'table.rightLate' : 'table.right', tone: 'ok' }
      : rounded
        ? { key: 'table.moreFigures', tone: 'warn', vars: { v: v! } }
        : { key: ok.invRp ? 'table.wrongL' : 'table.wrongRp', tone: 'warn' },
  });
}

/** The table is filled (and Next opens) once the row is right, or after GIVE_AFTER tries. */
export function tableFilled(g = useGame.getState()): boolean {
  const ok = checkTable(g.table.entered, g);
  return (
    (ok.invRp && ok.invL) ||
    g.table.checks >= GIVE_AFTER ||
    (g.mode === 'exam' && g.table.checks > 0)
  );
}

function specs(et: ReturnType<typeof useExpT>) {
  return STEPS.map((id) => ({
    id,
    label: et(`table.${id}`),
    unit: id === 'invRp' ? 'Ω⁻¹' : 'cm⁻¹',
  }));
}

function Panel() {
  const et = useExpT();
  const table = useGame((s) => s.table);
  const mode = useGame((s) => s.mode);
  const res = table.checks > 0 ? checkTable(table.entered) : null;
  return (
    <CalcSteps
      steps={specs(et)}
      entered={table.entered}
      marks={res && mode === 'practice' ? res : null}
      locked={tableFilled() && table.checks > 0}
      onEnter={setTableEntry}
      onCheck={checkTableNow}
    />
  );
}

const f = (v: number) => v.toPrecision(3);

export function Notebook() {
  const et = useExpT();
  const g = useGame();
  const trials = g.readings.trials.filter((t) => t.l);
  const filled = tableFilled(g);
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('table.title')}</h3>
      <table className="nb-table">
        <thead>
          <tr>
            <th scope="col">R′ (Ω)</th>
            <th scope="col">l (cm)</th>
            <th scope="col">1/R′ (Ω⁻¹)</th>
            <th scope="col">1/l (cm⁻¹)</th>
          </tr>
        </thead>
        <tbody>
          {trials.map((t, i) => {
            const show = i > 0 ? filled : true;
            const mine = i === 0 && !filled;
            return (
              <tr key={i} className={i > 0 && filled ? 'pop-in' : undefined}>
                <td>{t.Rp.toFixed(1)}</td>
                <td>{t.l!.value.toFixed(1)}</td>
                <td>
                  {mine ? (g.table.entered.invRp?.toString() ?? '?') : show ? f(1 / t.Rp) : '…'}
                </td>
                <td>
                  {mine
                    ? (g.table.entered.invL?.toString() ?? '?')
                    : show
                      ? f(1 / t.l!.value)
                      : '…'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="muted small">{filled ? et('table.filled') : et('table.firstRow')}</p>
    </div>
  );
}

export const tableStage: StageModule = {
  id: 'table',
  camera: 'overview',
  titleKey: 'stage.table.title',
  instrKey: 'stage.table.instr',
  hintKey: 'stage.table.hint',
  useWaitingFor: () => {
    const et = useExpT();
    const filled = useGame((s) => tableFilled(s));
    return filled ? null : { key: 'wait.table', vars: { check: et('calc.check') } };
  },
  autoFill: () => {
    const exp = tableExpected();
    if (!exp) return;
    setTableEntry('invRp', Number(exp.invRp.toPrecision(4)));
    setTableEntry('invL', Number(exp.invL.toPrecision(4)));
    checkTableNow();
  },
  review: (et) => {
    const g = useGame.getState();
    const right = tableExpected(g);
    if (!right) return [];
    return reviewSteps(specs(et), {
      entered: g.table.entered,
      ok: checkTable(g.table.entered, g),
      right,
      round: (_, v) => Number(v.toPrecision(4)),
      why: (id) => et(id === 'invL' ? 'table.wrongL' : 'table.wrongRp'),
    });
  },
  Panel,
  Overlay: Notebook,
};
