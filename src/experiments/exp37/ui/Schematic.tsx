/**
 * Sheet 37's wiring step: the finished circuit (figure 37.1), and the board: the accumulator and k₃
 * across the potentiometer wire AB, the Leclanché cell (C at A, D its − terminal), the box R and the
 * load key k₁, the galvanometer, the protective resistor with k₂, and the jockey. Symbols only; the
 * terminal names come from the locale.
 */
import { WiringBoard, type BoardTerminal } from '../../../ui/circuit';
import { CircuitDiagram } from '../../../ui/CircuitDiagram';
import {
  CellSym,
  MeterSym,
  PenSym,
  PenUprightSym,
  PlugKeySym,
  PotWireSym,
  ProtectSym,
  ResistorSym,
  SymLabel,
} from '../../../ui/circuitSymbols';
import { useRun } from '../run';
import { useExpT, type Exp37Key } from '../i18n';
import { TERMINALS, type TerminalId } from '../wiring';
import { tapTerminal } from '../stages/sWire';

import { FIGURE_37 } from './figure';

const POS: Record<TerminalId, [number, number, string?]> = {
  'acc.+': [50, 38, '+'],
  'acc.-': [114, 38, '−'],
  'k3.a': [214, 38],
  'k3.b': [278, 38],
  'pot.A': [30, 101, 'A'],
  'pot.B': [330, 101, 'B'],
  'L.+': [36, 170, '+'],
  'L.-': [100, 170, '−'],
  'box.a': [148, 170],
  'box.b': [212, 170],
  'k1.a': [262, 170],
  'k1.b': [326, 170],
  'galvo.a': [110, 254],
  'galvo.b': [164, 254],
  'prot.a': [210, 254],
  'prot.b': [260, 254],
  jockey: [322, 61],
};

function Board() {
  return (
    <g aria-hidden>
      <CellSym x0={50} x1={114} y={38} plus="left" />
      <SymLabel x={82} y={16}>
        2 V
      </SymLabel>
      <PlugKeySym x0={214} x1={278} y={38} />
      <SymLabel x={246} y={20}>
        k₃
      </SymLabel>
      <PotWireSym y={101} />
      <SymLabel x={180} y={128}>
        400 cm
      </SymLabel>
      <CellSym x0={36} x1={100} y={170} plus="left" />
      <SymLabel x={68} y={148}>
        E, r
      </SymLabel>
      <SymLabel x={26} y={197}>
        C
      </SymLabel>
      <SymLabel x={102} y={197}>
        D
      </SymLabel>
      <ResistorSym x0={148} x1={212} y={170} lead={10} variable />
      <SymLabel x={180} y={206}>
        R
      </SymLabel>
      <PlugKeySym x0={262} x1={326} y={170} />
      <SymLabel x={294} y={152}>
        k₁
      </SymLabel>
      <MeterSym x0={110} y0={254} x1={164} y1={254} letter="G" />
      <ProtectSym x0={210} x1={260} y={254} k="k₂" />
      <PenSym x={300} y={101} />
    </g>
  );
}

function Diagram() {
  return (
    <g aria-hidden>
      <PlugKeySym x0={70} x1={134} y={34} />
      <SymLabel x={102} y={16}>
        k₃
      </SymLabel>
      <CellSym x0={206} x1={270} y={34} plus="left" />
      <SymLabel x={238} y={13}>
        2 V
      </SymLabel>
      <PotWireSym y={88} />
      <CellSym x0={58} x1={178} y={156} plus="left" />
      <SymLabel x={118} y={134}>
        E, r
      </SymLabel>
      <SymLabel x={44} y={176}>
        C
      </SymLabel>
      <SymLabel x={191} y={176}>
        D
      </SymLabel>
      <ResistorSym x0={72} x1={108} y={210} variable />
      <SymLabel x={78} y={192}>
        R
      </SymLabel>
      <PlugKeySym x0={120} x1={178} y={210} />
      <SymLabel x={149} y={192}>
        k₁
      </SymLabel>
      <MeterSym x0={258} y0={156} x1={306} y1={156} letter="G" />
      <ProtectSym x0={198} x1={246} y={156} k="k₂" />
      <PenUprightSym x={306} y={88} h={34} />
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
        figure={FIGURE_37}
        label={`${et('wire.diagram')}: ${et('stage.wire.hint')}`}
        close={et('wire.start')}
        onClose={() => useRun.setState({ diagram: false })}
      >
        <Diagram />
      </CircuitDiagram>
    );
  const terminals: BoardTerminal[] = TERMINALS.map((id) => {
    const [x, y, mark] = POS[id];
    return { id, x, y, mark, name: et(`term.${id}` as Exp37Key) };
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
