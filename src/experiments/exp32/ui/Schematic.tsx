/**
 * Sheet 32's wiring step: the finished circuit (figure 32.1), and the board with its parts not yet
 * joined: the cell, the tap key k, the ammeter, R₁, the rheostat (two ends and the slider) and the
 * voltmeter. Symbols only; the terminal names come from the locale.
 */
import { WiringBoard, type BoardTerminal } from '../../../ui/circuit';
import { CircuitDiagram } from '../../../ui/CircuitDiagram';
import {
  CellSym,
  MeterSym,
  ResistorSym,
  RheostatSym,
  SymLabel,
  TapKeySym,
} from '../../../ui/circuitSymbols';
import { useRun } from '../run';
import { useExpT, type Exp32Key } from '../i18n';
import { TERMINALS, type TerminalId } from '../wiring';
import { tapTerminal } from '../stages/sWire';
import { FIGURE_32 } from './figure';

const POS: Record<TerminalId, [number, number, string?]> = {
  'cell.+': [40, 42, '+'],
  'cell.-': [140, 42, '−'],
  'key.a': [220, 42],
  'key.b': [320, 42],
  'amm.+': [40, 116, '+'],
  'amm.-': [140, 116, '−'],
  'r1.a': [220, 116],
  'r1.b': [320, 116],
  'rh.A': [40, 206, 'A'],
  'rh.B': [260, 206, 'B'],
  'rh.C': [320, 166, 'C'],
  'volt.+': [100, 254, '+'],
  'volt.-': [200, 254, '−'],
};

function Board() {
  return (
    <g aria-hidden>
      <CellSym x0={40} x1={140} y={42} plus="left" />
      <SymLabel x={90} y={18}>
        E, r
      </SymLabel>
      <TapKeySym x0={220} x1={320} y={42} />
      <SymLabel x={270} y={18}>
        k
      </SymLabel>
      <MeterSym x0={40} y0={116} x1={140} y1={116} letter="A" />
      <ResistorSym x0={220} x1={320} y={116} lead={18} teeth={8} />
      <SymLabel x={270} y={98}>
        R₁ = 10 Ω
      </SymLabel>
      <RheostatSym x0={40} x1={260} y={206} slider={150} cx={320} cy={166} />
      <SymLabel x={110} y={176}>
        R
      </SymLabel>
      <MeterSym x0={100} y0={254} x1={200} y1={254} letter="V" />
    </g>
  );
}

function Diagram() {
  return (
    <g aria-hidden>
      <TapKeySym x0={70} x1={142} y={40} />
      <SymLabel x={106} y={18}>
        k
      </SymLabel>
      <CellSym x0={196} x1={264} y={40} plus="right" />
      <SymLabel x={230} y={16}>
        E, r
      </SymLabel>
      <MeterSym x0={326} y0={68} x1={326} y1={124} letter="A" />
      <ResistorSym x0={232} x1={302} y={152} lead={6} />
      <SymLabel x={267} y={180}>
        R₁ = 10 Ω
      </SymLabel>
      <RheostatSym x0={84} x1={202} y={152} slider={138} cx={60} cy={116} />
      <SymLabel x={160} y={132}>
        R
      </SymLabel>
      <MeterSym x0={104} y0={212} x1={164} y1={212} letter="V" />
    </g>
  );
}

export function Schematic() {
  const et = useExpT();
  const wires = useRun((s) => s.wires);
  const from = useRun((s) => s.wireFrom);
  const diagram = useRun((s) => s.diagram);
  if (diagram)
    return (
      <CircuitDiagram
        figure={FIGURE_32}
        label={`${et('wire.diagram')}: ${et('stage.wire.hint')}`}
        close={et('wire.start')}
        onClose={() => useRun.setState({ diagram: false })}
      >
        <Diagram />
      </CircuitDiagram>
    );
  const terminals: BoardTerminal[] = TERMINALS.map((id) => {
    const [x, y, mark] = POS[id];
    return { id, x, y, mark, name: et(`term.${id}` as Exp32Key) };
  });
  return (
    <div className="schematic-wrap">
      <WiringBoard
        width={360}
        height={278}
        terminals={terminals}
        wires={wires}
        selected={from}
        onTap={(id) => tapTerminal(id as TerminalId)}
        label={et('wire.boardLabel')}
      >
        <Board />
      </WiringBoard>
    </div>
  );
}
