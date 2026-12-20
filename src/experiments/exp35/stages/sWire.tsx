import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { openKeys } from '../actions';
import { addMistake, patchProcedure, useGame } from '../game';
import { useExpT, type Exp35Key } from '../i18n';
import {
  SHEET_WIRES,
  rewireFromA,
  shortsCell,
  wiringFault,
  wiringProblem,
  type Circuit,
  type TerminalId,
} from '../wiring';
import { Schematic } from '../ui/Schematic';
import { exp35Translator } from '../i18n';
import { useSettings } from '../../../app/settings';

/** The circuit passed its last check, and nothing changed since. */
let wiringOk = false;
export function wiringPassed(): boolean {
  return wiringOk;
}

/** The circuit being wired: (a) in the wire stage, (b) in the rewire stage. */
export function circuitNow(): Circuit {
  return useGame.getState().stage === 'rewire' ? 'b' : 'a';
}

/** Tap a terminal: the first starts a wire, the second ends it (tap the first again to cancel). */
export function tapTerminal(id: TerminalId): void {
  const run = useRun.getState();
  const st = useGame.getState().stage;
  if (st !== 'wire' && st !== 'rewire') return;
  if (run.wireFrom === null) {
    useRun.setState({ wireFrom: id });
    return;
  }
  if (run.wireFrom === id) {
    useRun.setState({ wireFrom: null });
    return;
  }
  const a = run.wireFrom;
  const dup = run.wires.some((w) => (w.a === a && w.b === id) || (w.a === id && w.b === a));
  useRun.setState({ wireFrom: null, wires: dup ? run.wires : [...run.wires, { a, b: id }] });
  setChanged();
}

export function removeWire(i: number): void {
  const wires = useRun.getState().wires.slice();
  wires.splice(i, 1);
  useRun.setState({ wires });
  setChanged();
}

function setChanged(): void {
  wiringOk = false;
  useGame.setState({ feedback: null });
  // a short across a cell is said at once
  if (shortsCell(useRun.getState().wires))
    useGame.setState({ feedback: { key: 'wire.short', tone: 'warn' } });
}

/** Check the wires against the sheet's circuit and say the first problem in words. */
export function checkCircuit(): void {
  const wires = useRun.getState().wires;
  const g = useGame.getState();
  const circuit = circuitNow();
  const checks = circuit === 'a' ? g.procedure.wiringChecks + 1 : g.procedure.rewiringChecks + 1;
  patchProcedure(
    circuit === 'a' ? { wiringChecks: checks, wires: wires.length } : { rewiringChecks: checks },
  );
  const p = wiringProblem(wires, circuit);
  if (!p) {
    wiringOk = true;
    useRun.getState().lab.setCircuit(circuit);
    useGame.setState({ feedback: { key: 'wire.ok', tone: 'ok' } });
    return;
  }
  if (checks === 1) addMistake('wiring_error');
  wiringOk = false;
  const tr = exp35Translator(useSettings.getState().lang);
  const name = (t: string) => tr(`term.${t}` as Exp35Key);
  useGame.setState({
    feedback: {
      key: shortsCell(wires)
        ? 'wire.short'
        : (wiringFault(wires, circuit) ?? (p.kind === 'missing' ? 'wire.missing' : 'wire.extra')),
      tone: 'warn',
      vars: { a: name(p.a), b: name(p.b) },
    },
  });
}

function Panel() {
  const et = useExpT();
  const wires = useRun((s) => s.wires);
  const from = useRun((s) => s.wireFrom);
  return (
    <div className="wire-panel">
      <p className="muted small" data-testid="wire-from">
        {from
          ? et('wire.from', { a: et(`term.${from}` as Exp35Key) })
          : et('wire.count', { n: wires.length })}
      </p>
      <ul className="wire-list">
        {wires.map((w, i) => (
          <li key={`${w.a}-${w.b}`}>
            <span>
              {et(`term.${w.a}` as Exp35Key)} — {et(`term.${w.b}` as Exp35Key)}
            </span>
            <button
              className="btn small icon"
              aria-label={et('wire.remove')}
              data-testid={`remove-wire-${i}`}
              onClick={() => removeWire(i)}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <button className="btn primary" data-testid="check-wiring" onClick={checkCircuit}>
        {et('wire.check')}
      </button>
    </div>
  );
}

function makeWireStage(id: 'wire' | 'rewire'): StageModule {
  const circuit: Circuit = id === 'wire' ? 'a' : 'b';
  return {
    id,
    camera: 'overview',
    titleKey: `stage.${id}.title`,
    instrKey: `stage.${id}.instr`,
    hintKey: `stage.${id}.hint`,
    enter: () => {
      openKeys();
      const wires = useRun.getState().wires;
      wiringOk = wires.length > 0 && wiringProblem(wires, circuit) === null;
    },
    useWaitingFor: () => {
      const et = useExpT();
      useGame((s) => s.feedback);
      useRun((s) => s.wires);
      return wiringOk ? null : { key: 'wait.wire', vars: { check: et('wire.check') } };
    },
    autoFill: () => {
      const wires =
        circuit === 'a'
          ? SHEET_WIRES.a.map((w) => ({ ...w }))
          : [
              ...rewireFromA(useRun.getState().wires),
              ...SHEET_WIRES.b.filter((w) => w.a.startsWith('D.') || w.b.startsWith('D.')),
            ];
      useRun.setState({ wires, wireFrom: null });
      checkCircuit();
    },
    Panel,
    Overlay: Schematic,
  };
}

export const wireStage = makeWireStage('wire');
export const rewireStage = makeWireStage('rewire');
