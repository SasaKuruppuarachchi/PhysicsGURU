/**
 * The circuit of sheet 32 as terminals and nets, and the check of the student's wires against
 * it. Every circuit that is the sheet's circuit passes: the key, the ammeter, R₁ and the rheostat
 * in series in any order and either way round, the rheostat used from either end to the slider,
 * and the voltmeter across the rheostat. A meter the wrong way round passes too: it reads
 * backwards when the key is pressed, which is how a student finds out.
 */
import {
  checkWiring,
  joined,
  type Wire,
  type WiringProblem,
  type WiringSpec,
} from '../../sim/wiring';
import { VI_TERMINALS, type ViTerminal } from '../../sim/viParams';
import { VI_SHEET_WIRES } from '../../sim/viProcedure';
import { ViLab } from '../../sim/viLab';

export const TERMINALS = VI_TERMINALS;
export type TerminalId = ViTerminal;
export const SHEET_WIRES: readonly Wire[] = VI_SHEET_WIRES;

type Pair = readonly [TerminalId, TerminalId];

function permutations<T>(xs: readonly T[]): T[][] {
  if (xs.length <= 1) return [xs.slice()];
  return xs.flatMap((x, i) =>
    permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]),
  );
}

/** Every circuit that is the sheet's circuit. */
function variants(): WiringSpec[] {
  const out: WiringSpec[] = [];
  const fixed: Pair[] = [
    ['key.a', 'key.b'],
    ['amm.+', 'amm.-'],
    ['r1.a', 'r1.b'],
  ];
  for (const end of ['rh.A', 'rh.B'] as const) {
    const rh: Pair = [end, 'rh.C'];
    for (const order of permutations([...fixed, rh]))
      for (let flips = 0; flips < 16; flips++) {
        const parts = order.map((p, i) => ((flips >> i) & 1 ? ([p[1], p[0]] as Pair) : p));
        const nets: TerminalId[][] = [];
        let prev: TerminalId = 'cell.+';
        for (const p of parts) {
          nets.push([prev, p[0]]);
          prev = p[1];
        }
        nets.push([prev, 'cell.-']);
        for (const vFlip of [false, true]) {
          const [vp, vm]: Pair = vFlip ? ['volt.-', 'volt.+'] : ['volt.+', 'volt.-'];
          out.push({
            terminals: TERMINALS,
            nets: nets.map((n) =>
              n.includes(rh[0]) ? [...n, vp] : n.includes(rh[1]) ? [...n, vm] : n,
            ),
          });
        }
      }
  }
  return out;
}

let VARIANTS: WiringSpec[] | null = null;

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
  VARIANTS ??= variants();
  let best: WiringSpec = VARIANTS[0]!;
  let bestN = -1;
  for (const v of VARIANTS) {
    if (checkWiring(v, wires) === null) return null;
    const n = satisfied(v, wires);
    if (n > bestN) [best, bestN] = [v, n];
  }
  return checkWiring(best, wires);
}

/** A short across the cell (its terminals joined through wires alone, or through the key). */
export function shortsCell(wires: readonly Wire[]): boolean {
  return joined('cell.+', 'cell.-', wires, [
    ['key.a', 'key.b'],
    ['amm.+', 'amm.-'],
  ]);
}

/** Meters wired the wrong way round in a circuit that is otherwise right (current into −). */
export function reversedMeters(wires: readonly Wire[]): ('amm' | 'volt')[] {
  const lab = new ViLab({ seed: 1 });
  lab.setWires(wires);
  const sol = lab.solve({ slider: 0.5, keyDown: true });
  const out: ('amm' | 'volt')[] = [];
  if (sol.I < 0) out.push('amm');
  if (sol.V < 0) out.push('volt');
  return out;
}

/** The rheostat joined by both ends and not by its slider C (it cannot change the current). */
export function sliderUnused(wires: readonly Wire[]): boolean {
  const used = (t: string) => wires.some((w) => w.a === t || w.b === t);
  return used('rh.A') && used('rh.B') && !used('rh.C');
}
