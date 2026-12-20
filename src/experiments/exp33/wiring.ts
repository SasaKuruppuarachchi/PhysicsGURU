/**
 * The circuit of sheet 33 as terminals and nets, and the check of the student's wires against
 * it. Equivalent circuits pass too: k₂ on either side of the cell, and the galvanometer and the
 * protective resistor in either order and either way round (the bridge does not care).
 */
import {
  checkWiring,
  joined,
  type Wire,
  type WiringProblem,
  type WiringSpec,
} from '../../sim/wiring';

export const TERMINALS = [
  'cell.+',
  'cell.-',
  'k2.a',
  'k2.b',
  'bridge.A',
  'bridge.B',
  'bridge.O',
  'galvo.a',
  'galvo.b',
  'prot.a',
  'prot.b',
  'jockey',
] as const;
export type TerminalId = (typeof TERMINALS)[number];

/** The sheet's own wiring (what the hint and auto-fill use). */
export const SHEET_WIRES: readonly Wire[] = [
  { a: 'cell.+', b: 'bridge.A' },
  { a: 'cell.-', b: 'k2.a' },
  { a: 'k2.b', b: 'bridge.B' },
  { a: 'bridge.O', b: 'galvo.a' },
  { a: 'galvo.b', b: 'prot.a' },
  { a: 'prot.b', b: 'jockey' },
];

type Pair = readonly [TerminalId, TerminalId];
const flip = (p: Pair): Pair => [p[1], p[0]];

/** Every circuit that is the sheet's circuit. */
function variants(): WiringSpec[] {
  const out: WiringSpec[] = [];
  const k2s: Pair[] = [
    ['k2.a', 'k2.b'],
    ['k2.b', 'k2.a'],
  ];
  const parts: Pair[] = [
    ['galvo.a', 'galvo.b'],
    ['prot.a', 'prot.b'],
  ];
  for (const k of k2s)
    for (const side of ['-', '+'] as const)
      for (const order of [0, 1])
        for (const f1 of [false, true])
          for (const f2 of [false, true]) {
            let [p, q] = order ? [parts[1]!, parts[0]!] : [parts[0]!, parts[1]!];
            if (f1) p = flip(p);
            if (f2) q = flip(q);
            const cellNets: TerminalId[][] =
              side === '-'
                ? [
                    ['cell.+', 'bridge.A'],
                    ['cell.-', k[0]],
                    [k[1], 'bridge.B'],
                  ]
                : [
                    ['cell.+', k[0]],
                    [k[1], 'bridge.A'],
                    ['cell.-', 'bridge.B'],
                  ];
            out.push({
              terminals: TERMINALS,
              nets: [...cellNets, ['bridge.O', p[0]], [p[1], q[0]], [q[1], 'jockey']],
            });
          }
  return out;
}

const VARIANTS = variants();

/** How many of a spec's joins the wires already make. */
function satisfied(spec: WiringSpec, wires: readonly Wire[]): number {
  let n = 0;
  for (const net of spec.nets) if (joined(net[0]!, net[1]!, wires)) n++;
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

/** A short across the cell (both of its terminals joined, with or without the key). */
export function shortsCell(wires: readonly Wire[]): boolean {
  return joined('cell.+', 'cell.-', wires, [['k2.a', 'k2.b']]);
}
