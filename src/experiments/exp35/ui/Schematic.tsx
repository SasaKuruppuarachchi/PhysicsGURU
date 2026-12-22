/**
 * Sheet 35's wiring steps: the finished circuit (figure 35.1 for (a), 35.2 for (b)), and the board:
 * the accumulator and k₁ across the potentiometer wire AB, the Leclanché cell E₁ and the Daniell
 * cell E₂, the two-way key Q, the galvanometer, the protective resistor with k₂, and the jockey.
 * Symbols only; the terminal names come from the locale.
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
  TwoWaySym,
  SymLabel,
} from '../../../ui/circuitSymbols';
import { useRun } from '../run';
import { useExpT, type Exp35Key } from '../i18n';
import { TERMINALS, type TerminalId, type Circuit } from '../wiring';
import { circuitNow, tapTerminal } from '../stages/sWire';
import { useGame } from '../game';
import { FIGURE_35 } from './figures';

const POS: Record<TerminalId, [number, number, string?]> = {
  'acc.+': [50, 38, '+'],
  'acc.-': [114, 38, '−'],
  'k1.a': [214, 38],
  'k1.b': [278, 38],
  'pot.A': [30, 101, 'A'],
  'pot.B': [330, 101, 'B'],
  'L.+': [36, 170, '+'],
  'L.-': [100, 170, '−'],
  'D.+': [150, 170, '+'],
  'D.-': [214, 170, '−'],
  'q.C': [262, 160, 'C'],
  'q.D': [330, 160, 'D'],
  'q.com': [296, 206],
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
        k₁
      </SymLabel>
      <PotWireSym y={101} />
      <SymLabel x={180} y={128}>
        400 cm
      </SymLabel>
      <CellSym x0={36} x1={100} y={170} plus="left" />
      <SymLabel x={68} y={148}>
        E₁
      </SymLabel>
      <CellSym x0={150} x1={214} y={170} plus="left" />
      <SymLabel x={182} y={148}>
        E₂
      </SymLabel>
      <TwoWaySym com={[296, 206]} c={[262, 160]} d={[330, 160]} />
      <SymLabel x={296} y={230}>
        Q
      </SymLabel>
      <MeterSym x0={110} y0={254} x1={164} y1={254} letter="G" />
      <ProtectSym x0={210} x1={260} y={254} k="k₂" />
      <PenSym x={300} y={101} />
    </g>
  );
}

function Diagram({ circuit }: { circuit: Circuit }) {
  return (
    <g aria-hidden>
      <PlugKeySym x0={70} x1={134} y={34} />
      <SymLabel x={102} y={16}>
        k₁
      </SymLabel>
      <CellSym x0={206} x1={270} y={34} plus="left" />
      <SymLabel x={238} y={13}>
        2 V
      </SymLabel>
      <PotWireSym y={88} />
      {circuit === 'a' ? (
        <>
          <CellSym x0={62} x1={126} y={146} plus="left" />
          <SymLabel x={94} y={124}>
            E₁
          </SymLabel>
          <CellSym x0={62} x1={126} y={206} plus="left" />
          <SymLabel x={94} y={184}>
            E₂
          </SymLabel>
        </>
      ) : (
        <>
          <CellSym x0={46} x1={90} y={206} plus="left" />
          <SymLabel x={68} y={184}>
            E₁
          </SymLabel>
          <CellSym x0={108} x1={152} y={206} plus="right" />
          <SymLabel x={130} y={184}>
            E₂
          </SymLabel>
        </>
      )}
      <TwoWaySym com={[200, 176]} c={[170, 146]} d={[170, 206]} />
      <SymLabel x={202} y={200}>
        Q
      </SymLabel>
      <MeterSym x0={216} y0={176} x1={264} y1={176} letter="G" />
      <ProtectSym x0={282} x1={330} y={176} k="k₂" />
      <PenUprightSym x={296} y={88} h={34} />
    </g>
  );
}

export function Schematic() {
  const et = useExpT();
  const wires = useRun((s) => s.wires);
  const from = useRun((s) => s.wireFrom);
  const diagram = useRun((s) => s.diagram);
  useGame((s) => s.stage);
  const circuit = circuitNow();
  if (diagram)
    return (
      <CircuitDiagram
        figure={FIGURE_35[circuit]}
        label={`${et('wire.diagram')}: ${et(circuit === 'a' ? 'stage.wire.hint' : 'stage.rewire.instr')}`}
        close={et('wire.start')}
        onClose={() => useRun.setState({ diagram: false })}
      >
        <Diagram circuit={circuit} />
      </CircuitDiagram>
    );
  const terminals: BoardTerminal[] = TERMINALS.map((id) => {
    const [x, y, mark] = POS[id];
    return { id, x, y, mark, name: et(`term.${id}` as Exp35Key) };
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
