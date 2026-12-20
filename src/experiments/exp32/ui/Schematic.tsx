/**
 * Sheet 32's parts as symbols on a board (as in figure 32.1, not yet joined): the cell, the tap
 * key k, the ammeter, R₁, the rheostat (two ends and the slider) and the voltmeter. Symbols only;
 * the terminal names come from the locale.
 */
import { WiringBoard, type BoardTerminal } from '../../../ui/circuit';
import { useRun } from '../run';
import { useExpT, type Exp32Key } from '../i18n';
import { TERMINALS, type TerminalId } from '../wiring';
import { tapTerminal } from '../stages/sWire';

const POS: Record<TerminalId, [number, number, string?]> = {
  'cell.+': [40, 52, '+'],
  'cell.-': [140, 52, '−'],
  'key.a': [220, 52],
  'key.b': [320, 52],
  'amm.+': [40, 142, '+'],
  'amm.-': [140, 142, '−'],
  'r1.a': [220, 142],
  'r1.b': [320, 142],
  'rh.A': [40, 236, 'A'],
  'rh.B': [260, 236, 'B'],
  'rh.C': [320, 196, 'C'],
  'volt.+': [100, 296, '+'],
  'volt.-': [200, 296, '−'],
};

const INK = '#33414f';

function zigzag(x0: number, x1: number, y: number, n = 8, h = 8): string {
  const w = (x1 - x0) / n;
  let d = `M ${x0} ${y}`;
  for (let i = 0; i < n; i++) d += ` L ${x0 + w * (i + 0.5)} ${y + (i % 2 ? h : -h)}`;
  return d + ` L ${x1} ${y}`;
}

function Drawing() {
  return (
    <g aria-hidden>
      {/* cell: long plate +, short plate − */}
      <line x1="40" y1="52" x2="84" y2="52" stroke={INK} strokeWidth="2" />
      <line x1="84" y1="36" x2="84" y2="68" stroke={INK} strokeWidth="3" />
      <line x1="96" y1="44" x2="96" y2="60" stroke={INK} strokeWidth="5" />
      <line x1="96" y1="52" x2="140" y2="52" stroke={INK} strokeWidth="2" />
      <text x="90" y="26" textAnchor="middle" className="sch-label">
        E, r
      </text>
      {/* tap key k */}
      <line x1="220" y1="52" x2="250" y2="52" stroke={INK} strokeWidth="2" />
      <line x1="250" y1="52" x2="286" y2="36" stroke={INK} strokeWidth="2" />
      <line x1="290" y1="52" x2="320" y2="52" stroke={INK} strokeWidth="2" />
      <text x="270" y="26" textAnchor="middle" className="sch-label">
        k
      </text>
      {/* ammeter */}
      <line x1="40" y1="142" x2="74" y2="142" stroke={INK} strokeWidth="2" />
      <circle cx="90" cy="142" r="16" fill="#fff" stroke={INK} strokeWidth="2" />
      <text x="90" y="148" textAnchor="middle" className="sch-label">
        A
      </text>
      <line x1="106" y1="142" x2="140" y2="142" stroke={INK} strokeWidth="2" />
      {/* R₁ */}
      <line x1="220" y1="142" x2="238" y2="142" stroke={INK} strokeWidth="2" />
      <path d={zigzag(238, 302, 142, 8, 7)} fill="none" stroke={INK} strokeWidth="2" />
      <line x1="302" y1="142" x2="320" y2="142" stroke={INK} strokeWidth="2" />
      <text x="270" y="122" textAnchor="middle" className="sch-label">
        R₁ = 10 Ω
      </text>
      {/* rheostat: the coil from A to B, the slider bar to C with its arrow on the coil */}
      <line x1="40" y1="236" x2="62" y2="236" stroke={INK} strokeWidth="2" />
      <path d={zigzag(62, 238, 236, 14, 8)} fill="none" stroke={INK} strokeWidth="2" />
      <line x1="238" y1="236" x2="260" y2="236" stroke={INK} strokeWidth="2" />
      <path
        d="M 320 196 L 150 196 L 150 222 m -6 -9 l 6 9 l 6 -9"
        fill="none"
        stroke={INK}
        strokeWidth="2"
      />
      <text x="110" y="186" textAnchor="middle" className="sch-label">
        R
      </text>
      {/* voltmeter */}
      <line x1="100" y1="296" x2="134" y2="296" stroke={INK} strokeWidth="2" />
      <circle cx="150" cy="296" r="16" fill="#fff" stroke={INK} strokeWidth="2" />
      <text x="150" y="302" textAnchor="middle" className="sch-label">
        V
      </text>
      <line x1="166" y1="296" x2="200" y2="296" stroke={INK} strokeWidth="2" />
    </g>
  );
}

export function Schematic() {
  const et = useExpT();
  const wires = useRun((s) => s.wires);
  const from = useRun((s) => s.wireFrom);
  const terminals: BoardTerminal[] = TERMINALS.map((id) => {
    const [x, y, mark] = POS[id];
    return { id, x, y, mark, name: et(`term.${id}` as Exp32Key) };
  });
  return (
    <div className="schematic-wrap">
      <WiringBoard
        width={360}
        height={330}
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
