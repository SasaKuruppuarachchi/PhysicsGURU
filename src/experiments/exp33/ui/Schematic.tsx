/** Sheet 33's wiring step (figure 33.1): the metre bridge with R′ (the box) and the unknown R in its gaps. */
import { BridgeWiring } from '../../../ui/BridgeWiring';
import { useRun } from '../run';
import { useExpT, type Exp33Key } from '../i18n';
import { SHEET_WIRES, TERMINALS, type TerminalId } from '../wiring';
import { tapTerminal } from '../stages/sWire';

export function Schematic() {
  const et = useExpT();
  const wires = useRun((s) => s.wires);
  const from = useRun((s) => s.wireFrom);
  const diagram = useRun((s) => s.diagram);
  return (
    <BridgeWiring
      gaps={{ left: 'R′', right: 'R', box: 'left' }}
      sheetWires={SHEET_WIRES}
      terminals={TERMINALS}
      name={(id) => et(`term.${id}` as Exp33Key)}
      wires={wires}
      selected={from}
      onTap={(id) => tapTerminal(id as TerminalId)}
      diagram={diagram}
      onStart={() => useRun.setState({ diagram: false })}
      words={{
        board: et('wire.boardLabel'),
        diagram: `${et('wire.diagram')}: ${et('stage.wire.hint')}`,
        start: et('wire.start'),
      }}
    />
  );
}
