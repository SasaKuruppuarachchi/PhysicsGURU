import { roundedTooFar } from '../../../engine/rounding';
import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, doneReadings, hOf, useGame } from '../game';
import { useExpT } from '../i18n';
import { CalcSteps } from '../../../ui/CalcSteps';
import {
  checkTable,
  columns,
  handColumn,
  handTrials,
  tableExpected,
  TABLE_STEPS,
  type TableStep,
} from '../analysis';
import { columnPoint } from '../../../sim/gasCalc';

/** Practice mode may move on after this many checks even if the row is still wrong. */
const GIVE_AFTER = 2;

/** the steps asked: h′ only when this column has a falling reading */
function steps(g = useGame.getState()): TableStep[] {
  const exp = tableExpected(g);
  return TABLE_STEPS.filter((s) => s !== 'hDash' || (exp && exp.hDash !== null));
}

export function setTableEntry(step: string, v: number): void {
  const t = useGame.getState().table;
  useGame.setState({ table: { ...t, entered: { ...t.entered, [step]: v } }, feedback: null });
}

export function checkTableNow(): void {
  const g = useGame.getState();
  const ok = checkTable(g.table.entered);
  const asked = steps(g);
  const all = asked.every((s) => ok[s]);
  const first = g.table.checks === 0;
  if (first && !all) addMistake('calc_error');
  const exp = tableExpected(g);
  const wrong = asked.find((s) => !ok[s]) ?? 'hTheta';
  const v = g.table.entered[wrong];
  const want = exp?.[wrong] ?? undefined;
  const rounded = roundedTooFar(v, want ?? undefined);
  useGame.setState({
    table: { ...g.table, checks: g.table.checks + 1, firstOk: first ? all : g.table.firstOk },
    feedback: all
      ? { key: g.table.firstOk === false ? 'table.rightLate' : 'table.right', tone: 'ok' }
      : rounded
        ? { key: 'table.moreFigures', tone: 'warn', vars: { v: v! } }
        : { key: `table.wrong.${wrong}`, tone: 'warn' },
  });
}

/** The table is filled (and Next opens) once the column is right, or after GIVE_AFTER tries. */
export function tableFilled(g = useGame.getState()): boolean {
  const ok = checkTable(g.table.entered, g);
  return (
    steps(g).every((s) => ok[s]) ||
    g.table.checks >= GIVE_AFTER ||
    (g.mode === 'exam' && g.table.checks > 0)
  );
}

function specs(et: ReturnType<typeof useExpT>) {
  return steps().map((id) => ({ id, label: et(`table.${id}`), unit: 'mm' }));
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

const f1 = (v: number) => v.toFixed(1);
const f0 = (v: number) => v.toFixed(0);

export function Notebook() {
  const et = useExpT();
  const g = useGame();
  const cols = columns(g);
  const hand = handTrials(g);
  const handCol = handColumn(g);
  const filled = tableFilled(g);
  const done = doneReadings(g);
  const atm = g.readings.atmosphere?.value;
  const P = g.readings.pointer?.value;
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('table.title')}</h3>
      <p className="formula">
        {et('table.atm')} h = {atm !== undefined ? f1(atm) : '?'} mm · P ={' '}
        {P !== undefined ? f0(P) : '?'} mm
      </p>
      <div className="nb-scroll">
        <table className="nb-table">
          <thead>
            <tr>
              <th scope="col">θ (°C)</th>
              <th scope="col">M ↑ (mm)</th>
              <th scope="col">h ↑ (mm)</th>
              <th scope="col">M′ ↓ (mm)</th>
              <th scope="col">h′ ↓ (mm)</th>
              <th scope="col">hθ (mm)</th>
            </tr>
          </thead>
          <tbody>
            {cols.map((c, i) => {
              const up = done.filter((t) => t.dir === 'up')[i];
              const down = up
                ? (done.find((t) => t.dir === 'down' && t.target === up.target) ?? null)
                : null;
              const isHand = !!hand && up === hand.up;
              const mine = isHand && !filled;
              const show = isHand || filled;
              const p = columnPoint(c);
              const e = g.table.entered;
              const cell = (step: TableStep, v: number | null | undefined, digits = 0) =>
                mine
                  ? (e[step]?.toString() ?? '?')
                  : show && v !== null && v !== undefined
                    ? v.toFixed(digits)
                    : v === null
                      ? '—'
                      : '…';
              return (
                <tr key={i} className={!isHand && filled ? 'pop-in' : undefined}>
                  <td>{f1(p.x)}</td>
                  <td>{up?.m ? f0(up.m.value) : '—'}</td>
                  <td>{cell('h', up ? hOf(up, g) : undefined)}</td>
                  <td>{down?.m ? f0(down.m.value) : '—'}</td>
                  <td>{down ? cell('hDash', hOf(down, g)) : '—'}</td>
                  <td>{cell('hTheta', p.y, 1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small" data-testid="table-theta-note">
        {et('table.thetaNote')}
      </p>
      <p className="muted small">
        {filled
          ? et('table.filled')
          : et('table.firstRow', { t: handCol ? f1(columnPoint(handCol).x) : '' })}
      </p>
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
    setTableEntry('h', exp.h);
    if (exp.hDash !== null) setTableEntry('hDash', exp.hDash);
    setTableEntry('hTheta', Number(exp.hTheta.toFixed(1)));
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
      round: (_, v) => Number(v.toFixed(1)),
      why: (id) => et(`table.wrong.${id}`),
    });
  },
  Panel,
  Overlay: Notebook,
};
