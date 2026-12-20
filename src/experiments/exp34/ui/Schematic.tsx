/**
 * Sheet 34's circuit board as a diagram (as in figure 34.1): the bridge with the coil Rθ and the box R in its gaps,
 * the cell, k₂, the galvanometer, the protective resistor with k₁, and the jockey. Symbols only;
 * the terminal names come from the locale.
 */
import { WiringBoard, type BoardTerminal } from '../../../ui/circuit';
import { useRun } from '../run';
import { useExpT, type Exp34Key } from '../i18n';
import { TERMINALS, type TerminalId } from '../wiring';
import { tapTerminal } from '../stages/sWire';

const POS: Record<TerminalId, [number, number, string?]> = {
  'cell.+': [60, 48, '+'],
  'cell.-': [124, 48, '−'],
  'k2.a': [228, 48],
  'k2.b': [292, 48],
  'bridge.A': [30, 150, 'A'],
  'bridge.B': [330, 150, 'B'],
  'bridge.O': [180, 124, 'O'],
  'galvo.a': [122, 284],
  'galvo.b': [176, 284],
  'prot.a': [222, 284],
  'prot.b': [272, 284],
  jockey: [318, 240],
};

const COPPER = '#c97a3e';
const INK = '#33414f';

function Drawing() {
  return (
    <g aria-hidden>
      {/* cell: long plate +, short plate − */}
      <line x1="60" y1="48" x2="84" y2="48" stroke={INK} strokeWidth="2" />
      <line x1="84" y1="32" x2="84" y2="64" stroke={INK} strokeWidth="3" />
      <line x1="96" y1="40" x2="96" y2="56" stroke={INK} strokeWidth="5" />
      <line x1="96" y1="48" x2="124" y2="48" stroke={INK} strokeWidth="2" />
      <text x="90" y="24" textAnchor="middle" className="sch-label">
        E
      </text>
      {/* k₂: two blocks with a gap */}
      <rect x="236" y="40" width="20" height="16" fill="#d1aa4a" stroke={INK} />
      <rect x="264" y="40" width="20" height="16" fill="#d1aa4a" stroke={INK} />
      <text x="260" y="28" textAnchor="middle" className="sch-label">
        k₂
      </text>
      {/* the bridge: strips with two gaps, end strips down to the wire */}
      <path d="M 30 150 L 30 124 L 108 124" fill="none" stroke={COPPER} strokeWidth="7" />
      <path d="M 148 124 L 212 124" fill="none" stroke={COPPER} strokeWidth="7" />
      <path d="M 252 124 L 330 124 L 330 150" fill="none" stroke={COPPER} strokeWidth="7" />
      <path d="M 30 150 L 30 214" stroke={COPPER} strokeWidth="7" />
      <path d="M 330 150 L 330 214" stroke={COPPER} strokeWidth="7" />
      {/* the coil Rθ in the left gap, R (box, with the variable arrow) in the right gap */}
      <path
        d="M 108 124 l 5 -8 l 6 16 l 6 -16 l 6 16 l 6 -16 l 6 16 l 5 -8"
        fill="none"
        stroke={INK}
        strokeWidth="2"
      />
      <text x="128" y="100" textAnchor="middle" className="sch-label">
        Rθ
      </text>
      <path
        d="M 212 124 l 5 -8 l 6 16 l 6 -16 l 6 16 l 6 -16 l 6 16 l 5 -8"
        fill="none"
        stroke={INK}
        strokeWidth="2"
      />
      <path d="M 216 140 L 250 106 m -8 0 l 8 0 l 0 8" fill="none" stroke={INK} strokeWidth="1.6" />
      <text x="232" y="100" textAnchor="middle" className="sch-label">
        R
      </text>
      {/* the wire and its scale */}
      <line x1="30" y1="214" x2="330" y2="214" stroke="#6c7884" strokeWidth="2" />
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1={30 + i * 30} x2={30 + i * 30} y1="218" y2="226" stroke={INK} />
      ))}
      {/* galvanometer */}
      <line x1="122" y1="284" x2="134" y2="284" stroke={INK} strokeWidth="2" />
      <circle cx="149" cy="284" r="15" fill="#fff" stroke={INK} strokeWidth="2" />
      <text x="149" y="290" textAnchor="middle" className="sch-label">
        G
      </text>
      <line x1="164" y1="284" x2="176" y2="284" stroke={INK} strokeWidth="2" />
      {/* protective resistor with k₁ across it */}
      <path
        d="M 222 284 l 6 0 l 4 -7 l 6 14 l 6 -14 l 6 14 l 6 -14 l 6 14 l 4 -7 l 6 0"
        fill="none"
        stroke={INK}
        strokeWidth="2"
      />
      <path
        d="M 228 284 L 228 262 L 266 262 L 266 284"
        fill="none"
        stroke={INK}
        strokeWidth="1.6"
      />
      <rect x="239" y="256" width="7" height="12" fill="#d1aa4a" stroke={INK} />
      <rect x="248" y="256" width="7" height="12" fill="#d1aa4a" stroke={INK} />
      <text x="247" y="250" textAnchor="middle" className="sch-label">
        k₁
      </text>
      {/* jockey: a pen touching the wire */}
      <path d="M 300 214 l -6 -10 l 14 -26 l 10 6 l -14 26 z" fill="#2b3440" stroke={INK} />
      <text x="282" y="200" textAnchor="middle" className="sch-label">
        J
      </text>
    </g>
  );
}

export function Schematic() {
  const et = useExpT();
  const wires = useRun((s) => s.wires);
  const from = useRun((s) => s.wireFrom);
  const terminals: BoardTerminal[] = TERMINALS.map((id) => {
    const [x, y, mark] = POS[id];
    return { id, x, y, mark, name: et(`term.${id}` as Exp34Key) };
  });
  return (
    <div className="schematic-wrap">
      <WiringBoard
        width={360}
        height={320}
        terminals={terminals}
        wires={wires}
        selected={from}
        onTap={(id) => tapTerminal(id as TerminalId)}
        label={et('wire.boardLabel')}
      >
        <Drawing />
      </WiringBoard>
    </div>
  );
}
