/**
 * The circuit of sheet 37 as terminals and nets, and the check of the student's wires against
 * it. The driver: accumulator + through k₃ to A, − to B. The Leclanché cell: + to A (C on the
 * sheet), − to D; the box R and the load key k₁ in series across the cell (C to D); the
 * protective resistor and the galvanometer from D to the jockey. Equivalent circuits pass too:
 * k₃ on either side of the accumulator, the box and k₁ in either order, and the galvanometer and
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
  'k3.a',
  'k3.b',
  'pot.A',
  'pot.B',
  'L.+',
  'L.-',
  'box.a',
  'box.b',
  'k1.a',
  'k1.b',
  'galvo.a',
  'galvo.b',
  'prot.a',
  'prot.b',
  'jockey',
] as const;
export type TerminalId = (typeof TERMINALS)[number];

/** The sheet's own wiring (what the hint and auto-fill use). */
export const SHEET_WIRES: readonly Wire[] = [
  { a: 'acc.+', b: 'k3.a' },
  { a: 'k3.b', b: 'pot.A' },
  { a: 'acc.-', b: 'pot.B' },
  { a: 'pot.A', b: 'L.+' },
  { a: 'L.+', b: 'box.a' },
  { a: 'box.b', b: 'k1.a' },
  { a: 'k1.b', b: 'L.-' },
  { a: 'L.-', b: 'prot.a' },
  { a: 'prot.b', b: 'galvo.a' },
  { a: 'galvo.b', b: 'jockey' },
];

type Pair = readonly [TerminalId, TerminalId];
const flip = (p: Pair): Pair => [p[1], p[0]];
const both = (p: Pair): Pair[] => [p, flip(p)];

/** Every circuit that is the sheet's circuit. */
function variants(): WiringSpec[] {
  const out: WiringSpec[] = [];
  for (const k of both(['k3.a', 'k3.b']))
    for (const side of ['+', '-'] as const)
      for (const loadOrder of [0, 1])
        for (const bx of both(['box.a', 'box.b']))
          for (const k1 of both(['k1.a', 'k1.b']))
            for (const order of [0, 1])
              for (const g of both(['galvo.a', 'galvo.b']))
                for (const p of both(['prot.a', 'prot.b'])) {
                  const driver: TerminalId[][] =
                    side === '+'
                      ? [
                          ['acc.+', k[0]],
                          [k[1], 'pot.A', 'L.+'],
                          ['acc.-', 'pot.B'],
                        ]
                      : [
                          ['acc.+', 'pot.A', 'L.+'],
                          ['acc.-', k[0]],
                          [k[1], 'pot.B'],
                        ];
                  // the box and k₁ in series from + (A) to − (D), in either order
                  const [first, second] = loadOrder ? [k1, bx] : [bx, k1];
                  const [pa, pb] = order ? [g, p] : [p, g];
                  driver[side === '+' ? 1 : 0]!.push(first[0]);
                  out.push({
                    terminals: TERMINALS,
                    nets: [
                      ...driver,
                      [first[1], second[0]],
                      [second[1], 'L.-', pa[0]],
                      [pa[1], pb[0]],
                      [pb[1], 'jockey'],
                    ],
                  });
                }
  return out;
}

const VARIANTS = variants();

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
export function wiringProblem(wires: readonly Wire[]): WiringProblem | null {
  let best: WiringSpec = VARIANTS[0]!;
  let bestN = -1;
  for (const v of VARIANTS) {
    if (checkWiring(v, wires) === null) return null;
    const n = satisfied(v, wires);
    if (n > bestN) [best, bestN] = [v, n];
  }
  return checkWiring(best, wires);
}

/** A short across the accumulator or the cell (its terminals joined by wires and keys only). */
export function shortsCell(wires: readonly Wire[]): boolean {
  return (
    joined('acc.+', 'acc.-', wires, [['k3.a', 'k3.b']]) ||
    // through k₁ alone (no box R): a short when k₁ closes
    joined('L.+', 'L.-', wires, [['k1.a', 'k1.b']])
  );
}

/**
 * A wiring fault named in physics terms, before the terminal-by-terminal message: the
 * accumulator or the cell the wrong way round. k₃ counts as closed here.
 */
export function wiringFault(wires: readonly Wire[]): 'wire.accReversed' | 'wire.LReversed' | null {
  const k: TerminalId[][] = [['k3.a', 'k3.b']];
  if (joined('acc.-', 'pot.A', wires, k)) return 'wire.accReversed';
  if (joined('L.-', 'pot.A', wires, k)) return 'wire.LReversed';
  return null;
}
