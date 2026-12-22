/**
 * Circuit symbols for the wiring boards and the finished circuit diagrams (sheets 32–34): each is
 * drawn between two points, leads included, so a terminal dot can sit at either end.
 */
export const INK = '#33414f';
const COPPER = '#c97a3e';
const BRASS = '#d1aa4a';

const lead = { stroke: INK, strokeWidth: 2 } as const;

/** a zig-zag from x0 to x1 at height y */
function zigzag(x0: number, x1: number, y: number, n: number, h: number): string {
  const w = (x1 - x0) / n;
  let d = `M ${x0} ${y}`;
  for (let i = 0; i < n; i++) d += ` L ${x0 + w * (i + 0.5)} ${y + (i % 2 ? h : -h)}`;
  return d + ` L ${x1} ${y}`;
}

/** A word or letter beside a symbol. */
export function SymLabel({ x, y, children }: { x: number; y: number; children: string }) {
  return (
    <text x={x} y={y} textAnchor="middle" className="sch-label">
      {children}
    </text>
  );
}

/** A cell between x0 and x1: the long thin plate is +, on the side `plus` says. */
export function CellSym(p: { x0: number; x1: number; y: number; plus: 'left' | 'right' }) {
  const c = (p.x0 + p.x1) / 2;
  const s = p.plus === 'left' ? -6 : 6;
  return (
    <>
      <line x1={p.x0} y1={p.y} x2={c - 6} y2={p.y} {...lead} />
      <line x1={c + s} y1={p.y - 16} x2={c + s} y2={p.y + 16} stroke={INK} strokeWidth="3" />
      <line x1={c - s} y1={p.y - 8} x2={c - s} y2={p.y + 8} stroke={INK} strokeWidth="5" />
      <line x1={c + 6} y1={p.y} x2={p.x1} y2={p.y} {...lead} />
    </>
  );
}

/** A resistor; `variable` adds the arrow through it (a resistance box). */
export function ResistorSym(p: {
  x0: number;
  x1: number;
  y: number;
  /** lead at each end */
  lead?: number;
  teeth?: number;
  variable?: boolean;
}) {
  const l = p.lead ?? 0;
  const c = (p.x0 + p.x1) / 2;
  return (
    <>
      <path
        d={`M ${p.x0} ${p.y} L ${p.x0 + l} ${p.y} ${zigzag(p.x0 + l, p.x1 - l, p.y, p.teeth ?? 7, 8).replace('M', 'L')} L ${p.x1} ${p.y}`}
        fill="none"
        {...lead}
      />
      {p.variable && (
        <path
          d={`M ${c - 16} ${p.y + 16} L ${c + 18} ${p.y - 18} m -8 0 l 8 0 l 0 8`}
          fill="none"
          stroke={INK}
          strokeWidth="1.6"
        />
      )}
    </>
  );
}

/** A meter (a circle with its letter) between two points, level or upright. */
export function MeterSym(p: { x0: number; y0: number; x1: number; y1: number; letter: string }) {
  const cx = (p.x0 + p.x1) / 2;
  const cy = (p.y0 + p.y1) / 2;
  return (
    <>
      <line x1={p.x0} y1={p.y0} x2={p.x1} y2={p.y1} {...lead} />
      <circle cx={cx} cy={cy} r="15" fill="#fff" {...lead} />
      <SymLabel x={cx} y={cy + 5}>
        {p.letter}
      </SymLabel>
    </>
  );
}

/** A tap key, open. */
export function TapKeySym(p: { x0: number; x1: number; y: number }) {
  const c = (p.x0 + p.x1) / 2;
  return (
    <>
      <line x1={p.x0} y1={p.y} x2={c - 20} y2={p.y} {...lead} />
      <line x1={c - 20} y1={p.y} x2={c + 16} y2={p.y - 16} {...lead} />
      <line x1={c + 20} y1={p.y} x2={p.x1} y2={p.y} {...lead} />
    </>
  );
}

/** A plug key: two brass blocks with a gap. */
export function PlugKeySym(p: { x0: number; x1: number; y: number }) {
  const c = (p.x0 + p.x1) / 2;
  return (
    <>
      <line x1={p.x0} y1={p.y} x2={c - 24} y2={p.y} {...lead} />
      <rect x={c - 24} y={p.y - 8} width="20" height="16" fill={BRASS} stroke={INK} />
      <rect x={c + 4} y={p.y - 8} width="20" height="16" fill={BRASS} stroke={INK} />
      <line x1={c + 24} y1={p.y} x2={p.x1} y2={p.y} {...lead} />
    </>
  );
}

/** The rheostat: its coil from x0 to x1, and the slider's bar above it out to (cx, cy). */
export function RheostatSym(p: {
  x0: number;
  x1: number;
  y: number;
  /** where the slider's arrow touches the coil */
  slider: number;
  cx: number;
  cy: number;
}) {
  return (
    <>
      <ResistorSym x0={p.x0} x1={p.x1} y={p.y} lead={18} teeth={14} />
      <path
        d={`M ${p.cx} ${p.cy} L ${p.slider} ${p.cy} L ${p.slider} ${p.y - 12} m -6 -9 l 6 9 l 6 -9`}
        fill="none"
        {...lead}
      />
    </>
  );
}

/** The protective resistor with the plug key k₁ across it. */
export function ProtectSym(p: { x0: number; x1: number; y: number }) {
  const c = (p.x0 + p.x1) / 2;
  return (
    <>
      <ResistorSym x0={p.x0} x1={p.x1} y={p.y} lead={6} teeth={6} />
      <path
        d={`M ${p.x0 + 6} ${p.y} l 0 -22 L ${p.x1 - 6} ${p.y - 22} l 0 22`}
        fill="none"
        stroke={INK}
        strokeWidth="1.6"
      />
      <rect x={c - 8} y={p.y - 28} width="7" height="12" fill={BRASS} stroke={INK} />
      <rect x={c + 1} y={p.y - 28} width="7" height="12" fill={BRASS} stroke={INK} />
      <SymLabel x={c} y={p.y - 34}>
        k₁
      </SymLabel>
    </>
  );
}

/**
 * The metre bridge from x = 30 to 330: copper strips at height `top` with a gap each side of O, the
 * end strips down to the wire at `wire`, and its scale.
 */
export function BridgeSym(p: {
  top: number;
  wire: number;
  /** what is in the left and right gap; the resistance box has the arrow */
  left: string;
  right: string;
  box: 'left' | 'right';
}) {
  const { top, wire } = p;
  return (
    <>
      <g fill="none" stroke={COPPER} strokeWidth="7">
        <path d={`M 30 ${wire} L 30 ${top} L 108 ${top}`} />
        <path d={`M 148 ${top} L 212 ${top}`} />
        <path d={`M 252 ${top} L 330 ${top} L 330 ${wire}`} />
      </g>
      <ResistorSym x0={108} x1={148} y={top} variable={p.box === 'left'} />
      <SymLabel x={128} y={top - 24}>
        {p.left}
      </SymLabel>
      <ResistorSym x0={212} x1={252} y={top} variable={p.box === 'right'} />
      <SymLabel x={232} y={top - 24}>
        {p.right}
      </SymLabel>
      <line x1="30" y1={wire} x2="330" y2={wire} stroke="#6c7884" strokeWidth="2" />
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1={30 + i * 30} x2={30 + i * 30} y1={wire + 4} y2={wire + 12} stroke={INK} />
      ))}
    </>
  );
}
