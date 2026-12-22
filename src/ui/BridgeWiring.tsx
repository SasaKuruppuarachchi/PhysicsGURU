/**
 * The metre bridge's wiring step (sheets 33 and 34): the finished circuit, and the board with the
 * bridge, the cell, k₂, the galvanometer, the protective resistor with k₁ and the jockey not yet
 * joined. Symbols only; names and state come in as props.
 */
import type { Wire } from '../sim/wiring';
import { WiringBoard } from './circuit';
import { CircuitDiagram } from './CircuitDiagram';
import { BOARD, BRIDGE_POS, FIGURE, bridgeFigure } from './bridgeFigure';
import {
  BridgeSym,
  CellSym,
  INK,
  MeterSym,
  PlugKeySym,
  ProtectSym,
  SymLabel,
} from './circuitSymbols';

export interface BridgeGaps {
  left: string;
  right: string;
  /** the gap with the resistance box */
  box: 'left' | 'right';
}

function Board(gaps: BridgeGaps) {
  return (
    <g aria-hidden>
      <CellSym x0={60} x1={124} y={38} plus="left" />
      <SymLabel x={92} y={16}>
        E
      </SymLabel>
      <PlugKeySym x0={228} x1={292} y={38} />
      <SymLabel x={260} y={20}>
        k₂
      </SymLabel>
      <BridgeSym top={BOARD.top} wire={BOARD.wire} {...gaps} />
      <MeterSym x0={122} y0={252} x1={176} y1={252} letter="G" />
      <ProtectSym x0={222} x1={272} y={252} />
      {/* jockey: a pen touching the wire */}
      <path d="M 300 190 l -6 -10 l 14 -26 l 10 6 l -14 26 z" fill="#2b3440" stroke={INK} />
      <SymLabel x={282} y={176}>
        J
      </SymLabel>
    </g>
  );
}

function Diagram(gaps: BridgeGaps) {
  return (
    <g aria-hidden>
      <CellSym x0={84} x1={148} y={36} plus="left" />
      <SymLabel x={116} y={14}>
        E
      </SymLabel>
      <PlugKeySym x0={212} x1={276} y={36} />
      <SymLabel x={244} y={18}>
        k₂
      </SymLabel>
      <BridgeSym top={FIGURE.top} wire={FIGURE.wire} {...gaps} />
      <MeterSym x0={118} y0={164} x1={172} y1={164} letter="G" />
      <ProtectSym x0={202} x1={252} y={164} />
      {/* jockey: its point on the wire */}
      <path d="M 284 214 l -5 -10 l 0 -24 l 10 0 l 0 24 z" fill="#2b3440" stroke={INK} />
    </g>
  );
}

export function BridgeWiring(props: {
  gaps: BridgeGaps;
  sheetWires: readonly Wire[];
  terminals: readonly string[];
  name: (id: string) => string;
  wires: readonly Wire[];
  selected: string | null;
  onTap: (id: string) => void;
  diagram: boolean;
  onStart: () => void;
  words: { board: string; diagram: string; start: string };
}) {
  if (props.diagram)
    return (
      <CircuitDiagram
        figure={bridgeFigure(props.sheetWires)}
        label={props.words.diagram}
        close={props.words.start}
        onClose={props.onStart}
      >
        <Diagram {...props.gaps} />
      </CircuitDiagram>
    );
  return (
    <div className="schematic-wrap">
      <WiringBoard
        width={360}
        height={BOARD.height}
        terminals={props.terminals.map((id) => {
          const [x, y, mark] = BRIDGE_POS[id]!;
          return { id, x, y, mark, name: props.name(id) };
        })}
        wires={props.wires}
        selected={props.selected}
        onTap={props.onTap}
        label={props.words.board}
      >
        <Board {...props.gaps} />
      </WiringBoard>
    </div>
  );
}
