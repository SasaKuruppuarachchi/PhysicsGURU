/** Sheet 34's wiring step (figure 34.1): the metre bridge with the coil Rθ and the box R in its gaps. */
import { BridgeWiring } from '../../../ui/BridgeWiring';
import { useRun } from '../run';
import { useExpT, type Exp34Key } from '../i18n';
import { SHEET_WIRES, TERMINALS, type TerminalId } from '../wiring';
import { tapTerminal } from '../stages/sWire';

export function Schematic() {
  const et = useExpT();
  const wires = useRun((s) => s.wires);
  const from = useRun((s) => s.wireFrom);
  const diagram = useRun((s) => s.diagram);
  return (
    <BridgeWiring
      gaps={{ left: 'Rθ', right: 'R', box: 'right' }}
      sheetWires={SHEET_WIRES}
      terminals={TERMINALS}
      name={(id) => et(`term.${id}` as Exp34Key)}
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
