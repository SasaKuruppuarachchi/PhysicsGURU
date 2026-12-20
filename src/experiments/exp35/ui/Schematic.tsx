/**
 * Sheet 35's circuit board as a diagram (as in figures 35.1 and 35.2): the accumulator and k₁
 * across the potentiometer wire AB, the Leclanché cell E₁ and the Daniell cell E₂, the two-way
 * key Q, the galvanometer, the protective resistor with k₂, and the jockey. Symbols only; the
 * terminal names come from the locale.
 */
import { WiringBoard, type BoardTerminal } from '../../../ui/circuit';
import { useRun } from '../run';
import { useExpT, type Exp35Key } from '../i18n';
import { TERMINALS, type TerminalId } from '../wiring';
import { tapTerminal } from '../stages/sWire';

const POS: Record<TerminalId, [number, number, string?]> = {
  'acc.+': [50, 40, '+'],
  'acc.-': [114, 40, '−'],
  'k1.a': [214, 40],
  'k1.b': [278, 40],
  'pot.A': [30, 112, 'A'],
  'pot.B': [330, 112, 'B'],
  'L.+': [36, 196, '+'],
  'L.-': [100, 196, '−'],
  'D.+': [150, 196, '+'],
  'D.-': [214, 196, '−'],
  'q.C': [262, 186, 'C'],
  'q.D': [330, 186, 'D'],
  'q.com': [296, 238],
  'galvo.a': [110, 290],
  'galvo.b': [164, 290],
  'prot.a': [210, 290],
  'prot.b': [260, 290],
  jockey: [322, 72],
};

const INK = '#33414f';

/** A cell symbol between two terminals at y: long plate +, short plate −. */
function Cell({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  const m = (x1 + x2) / 2;
  return (
    <g>
      <line x1={x1} y1={y} x2={m - 6} y2={y} stroke={INK} strokeWidth="2" />
      <line x1={m - 6} y1={y - 16} x2={m - 6} y2={y + 16} stroke={INK} strokeWidth="3" />
      <line x1={m + 6} y1={y - 8} x2={m + 6} y2={y + 8} stroke={INK} strokeWidth="5" />
      <line x1={m + 6} y1={y} x2={x2} y2={y} stroke={INK} strokeWidth="2" />
      <text x={m} y={y - 22} textAnchor="middle" className="sch-label">
        {label}
      </text>
    </g>
  );
}

function Drawing() {
  return (
    <g aria-hidden>
      <Cell x1={50} x2={114} y={40} label="2 V" />
      {/* k₁: two blocks with a gap */}
      <rect x="222" y="32" width="20" height="16" fill="#d1aa4a" stroke={INK} />
      <rect x="250" y="32" width="20" height="16" fill="#d1aa4a" stroke={INK} />
      <text x="246" y="20" textAnchor="middle" className="sch-label">
        k₁
      </text>
      {/* the potentiometer wire AB with its scale */}
      <line x1="30" y1="112" x2="330" y2="112" stroke="#6c7884" strokeWidth="2.5" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={30 + i * 37.5} x2={30 + i * 37.5} y1="116" y2="124" stroke={INK} />
      ))}
      <text x="180" y="140" textAnchor="middle" className="sch-label">
        400 cm
      </text>
      <Cell x1={36} x2={100} y={196} label="E₁" />
      <Cell x1={150} x2={214} y={196} label="E₂" />
      {/* two-way key Q: the common terminal and its lever towards C or D */}
      <line
        x1="296"
        y1="238"
        x2="270"
        y2="194"
        stroke={INK}
        strokeWidth="2"
        strokeDasharray="4 3"
      />
      <line
        x1="296"
        y1="238"
        x2="322"
        y2="194"
        stroke={INK}
        strokeWidth="2"
        strokeDasharray="4 3"
      />
      <text x="296" y="262" textAnchor="middle" className="sch-label">
        Q
      </text>
      {/* galvanometer */}
      <line x1="110" y1="290" x2="122" y2="290" stroke={INK} strokeWidth="2" />
      <circle cx="137" cy="290" r="15" fill="#fff" stroke={INK} strokeWidth="2" />
      <text x="137" y="296" textAnchor="middle" className="sch-label">
        G
      </text>
      <line x1="152" y1="290" x2="164" y2="290" stroke={INK} strokeWidth="2" />
      {/* protective resistor with k₂ across it */}
      <path
        d="M 210 290 l 6 0 l 4 -7 l 6 14 l 6 -14 l 6 14 l 6 -14 l 6 14 l 4 -7 l 6 0"
        fill="none"
        stroke={INK}
        strokeWidth="2"
      />
      <path
        d="M 216 290 L 216 268 L 254 268 L 254 290"
        fill="none"
        stroke={INK}
        strokeWidth="1.6"
      />
      <rect x="227" y="262" width="7" height="12" fill="#d1aa4a" stroke={INK} />
      <rect x="236" y="262" width="7" height="12" fill="#d1aa4a" stroke={INK} />
      <text x="235" y="256" textAnchor="middle" className="sch-label">
        k₂
      </text>
      {/* jockey: a pen touching the wire */}
      <path d="M 300 112 l -6 -10 l 14 -26 l 10 6 l -14 26 z" fill="#2b3440" stroke={INK} />
      <text x="282" y="96" textAnchor="middle" className="sch-label">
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
    return { id, x, y, mark, name: et(`term.${id}` as Exp35Key) };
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
