/**
 * The circuits of sheet 35 as terminals and nets, and the check of the student's wires against
 * them. Circuit (a): both cells with + at A, the Leclanché cell's − to C, the Daniell cell's − to
 * D. Circuit (b): the cells in series opposing (their − joined at C, the Daniell cell's + to D).
 * Equivalent circuits pass too: k₁ on either side of the accumulator, and the galvanometer and
 * the protective resistor in either order and either way round.
 */
import {
  checkWiring,
  joined,
  type Wire,
  type WiringProblem,
  type WiringSpec,
} from '../../sim/wiring';

export const TERMINALS = [
  'acc.+',
  'acc.-',
  'k1.a',
  'k1.b',
  'pot.A',
  'pot.B',
  'L.+',
  'L.-',
  'D.+',
  'D.-',
  'q.C',
  'q.D',
  'q.com',
  'galvo.a',
  'galvo.b',
  'prot.a',
  'prot.b',
  'jockey',
] as const;
export type TerminalId = (typeof TERMINALS)[number];
export type Circuit = 'a' | 'b';

const DRIVER: readonly Wire[] = [
  { a: 'acc.+', b: 'k1.a' },
  { a: 'k1.b', b: 'pot.A' },
  { a: 'acc.-', b: 'pot.B' },
];
const GALVO: readonly Wire[] = [
  { a: 'q.com', b: 'galvo.a' },
  { a: 'galvo.b', b: 'prot.a' },
  { a: 'prot.b', b: 'jockey' },
];

/** The sheet's own wiring (what the hint and auto-fill use). */
export const SHEET_WIRES: Record<Circuit, readonly Wire[]> = {
  a: [
    ...DRIVER,
    { a: 'pot.A', b: 'L.+' },
    { a: 'pot.A', b: 'D.+' },
    { a: 'L.-', b: 'q.C' },
    { a: 'D.-', b: 'q.D' },
    ...GALVO,
  ],
  b: [
    ...DRIVER,
    { a: 'pot.A', b: 'L.+' },
    { a: 'L.-', b: 'q.C' },
    { a: 'L.-', b: 'D.-' },
    { a: 'D.+', b: 'q.D' },
    ...GALVO,
  ],
};

/** The wires of (a) that (b) changes: the Daniell cell's two leads. */
export function rewireFromA(wires: readonly Wire[]): Wire[] {
  return wires.filter((w) => !(w.a.startsWith('D.') || w.b.startsWith('D.')));
}

type Pair = readonly [TerminalId, TerminalId];
const flip = (p: Pair): Pair => [p[1], p[0]];

/** Every circuit that is the sheet's circuit (a) or (b). */
function variants(circuit: Circuit): WiringSpec[] {
  const out: WiringSpec[] = [];
  const keys: Pair[] = [
    ['k1.a', 'k1.b'],
    ['k1.b', 'k1.a'],
  ];
  const parts: Pair[] = [
    ['galvo.a', 'galvo.b'],
    ['prot.a', 'prot.b'],
  ];
  const atA: TerminalId[] = circuit === 'a' ? ['L.+', 'D.+'] : ['L.+'];
  const cells: TerminalId[][] =
    circuit === 'a'
      ? [
          ['L.-', 'q.C'],
          ['D.-', 'q.D'],
        ]
      : [
          ['L.-', 'D.-', 'q.C'],
          ['D.+', 'q.D'],
        ];
  for (const k of keys)
    for (const side of ['+', '-'] as const)
      for (const order of [0, 1])
        for (const f1 of [false, true])
          for (const f2 of [false, true]) {
            let [p, q] = order ? [parts[1]!, parts[0]!] : [parts[0]!, parts[1]!];
            if (f1) p = flip(p);
            if (f2) q = flip(q);
            const driver: TerminalId[][] =
              side === '+'
                ? [
                    ['acc.+', k[0]],
                    [k[1], 'pot.A', ...atA],
                    ['acc.-', 'pot.B'],
                  ]
                : [
                    ['acc.+', 'pot.A', ...atA],
                    ['acc.-', k[0]],
                    [k[1], 'pot.B'],
                  ];
            out.push({
              terminals: TERMINALS,
              nets: [...driver, ...cells, ['q.com', p[0]], [p[1], q[0]], [q[1], 'jockey']],
            });
          }
  return out;
}

const VARIANTS: Record<Circuit, WiringSpec[]> = { a: variants('a'), b: variants('b') };

/** How many of a spec's joins the wires already make. */
function satisfied(spec: WiringSpec, wires: readonly Wire[]): number {
  let n = 0;
  for (const net of spec.nets)
    for (let i = 1; i < net.length; i++) if (joined(net[0]!, net[i]!, wires)) n++;
  return n;
}

/**
 * Null when the wires make the sheet's circuit; otherwise the first problem, named against the
 * circuit the student seems to be building (the variant with the most joins already made).
 */
export function wiringProblem(wires: readonly Wire[], circuit: Circuit): WiringProblem | null {
  let best: WiringSpec = VARIANTS[circuit][0]!;
  let bestN = -1;
  for (const v of VARIANTS[circuit]) {
    if (checkWiring(v, wires) === null) return null;
    const n = satisfied(v, wires);
    if (n > bestN) [best, bestN] = [v, n];
  }
  return checkWiring(best, wires);
}

/** A short across the accumulator or a cell (both of its terminals joined). */
export function shortsCell(wires: readonly Wire[]): boolean {
  const internal = [['k1.a', 'k1.b']];
  return (
    joined('acc.+', 'acc.-', wires, internal) ||
    joined('L.+', 'L.-', wires) ||
    joined('D.+', 'D.-', wires)
  );
}

/**
 * A wiring fault named in physics terms, before the terminal-by-terminal message: the
 * accumulator or a cell the wrong way round, or (in circuit b) the cells aiding, not opposing.
 * k₁ counts as closed here.
 */
export function wiringFault(
  wires: readonly Wire[],
  circuit: Circuit,
): 'wire.accReversed' | 'wire.LReversed' | 'wire.DReversed' | 'wire.aiding' | 'wire.stillA' | null {
  const k: TerminalId[][] = [['k1.a', 'k1.b']];
  const j = (a: TerminalId, b: TerminalId) => joined(a, b, wires, k);
  if (j('acc.-', 'pot.A')) return 'wire.accReversed';
  if (j('L.-', 'pot.A')) return 'wire.LReversed';
  if (circuit === 'a' && j('D.-', 'pot.A')) return 'wire.DReversed';
  if (circuit === 'b' && j('D.+', 'L.-')) return 'wire.aiding';
  if (circuit === 'b' && j('D.+', 'pot.A')) return 'wire.stillA';
  return null;
}
