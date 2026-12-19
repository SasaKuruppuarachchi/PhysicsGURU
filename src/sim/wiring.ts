/**
 * Wiring a circuit by hand (sheets 32–37): the student joins terminals with wires; the wiring
 * check compares the nets (groups of terminals joined together) with the sheet's circuit and
 * says, one thing at a time, what is wrong. Pure TypeScript.
 *
 * A terminal is "<part>.<pin>", e.g. "cell.+", "bridge.A". Parts may join some of their own
 * terminals inside (the copper strips of a metre bridge): those come as `internal` nets.
 */

export type Terminal = string;
export interface Wire {
  a: Terminal;
  b: Terminal;
}

/** Union–find over terminals. */
class Nets {
  private parent = new Map<Terminal, Terminal>();
  find(t: Terminal): Terminal {
    let p = this.parent.get(t) ?? t;
    if (p !== t) {
      p = this.find(p);
      this.parent.set(t, p);
    }
    return p;
  }
  join(a: Terminal, b: Terminal): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

/** The nets the wires make (each a sorted list of terminals), over all given terminals. */
export function netsOf(
  terminals: readonly Terminal[],
  wires: readonly Wire[],
  internal: readonly (readonly Terminal[])[] = [],
): Terminal[][] {
  const u = new Nets();
  for (const g of internal) for (let i = 1; i < g.length; i++) u.join(g[0]!, g[i]!);
  for (const w of wires) u.join(w.a, w.b);
  const groups = new Map<Terminal, Terminal[]>();
  for (const t of terminals) {
    const r = u.find(t);
    const g = groups.get(r) ?? [];
    g.push(t);
    groups.set(r, g);
  }
  return [...groups.values()].map((g) => g.sort()).sort((a, b) => a[0]!.localeCompare(b[0]!));
}

export type WiringProblem =
  /** these two must be joined and are not */
  | { kind: 'missing'; a: Terminal; b: Terminal }
  /** these two are joined and must not be (e.g. a short across the cell) */
  | { kind: 'extra'; a: Terminal; b: Terminal };

export interface WiringSpec {
  terminals: readonly Terminal[];
  internal?: readonly (readonly Terminal[])[];
  /** the sheet's nets; every terminal not listed must stay on its own */
  nets: readonly (readonly Terminal[])[];
}

/**
 * The first problem with the wiring (extra joins first: they can be dangerous, e.g. a short),
 * or null when the nets are exactly the sheet's. Terminal order in the spec decides which
 * problem is named first, so the message is stable.
 */
export function checkWiring(spec: WiringSpec, wires: readonly Wire[]): WiringProblem | null {
  const have = new Nets();
  for (const g of spec.internal ?? []) for (let i = 1; i < g.length; i++) have.join(g[0]!, g[i]!);
  for (const w of wires) have.join(w.a, w.b);
  const want = new Nets();
  for (const g of spec.nets) for (let i = 1; i < g.length; i++) want.join(g[0]!, g[i]!);
  for (const g of spec.internal ?? []) for (let i = 1; i < g.length; i++) want.join(g[0]!, g[i]!);
  const ts = spec.terminals;
  for (let i = 0; i < ts.length; i++)
    for (let j = i + 1; j < ts.length; j++) {
      const a = ts[i]!;
      const b = ts[j]!;
      if (have.find(a) === have.find(b) && want.find(a) !== want.find(b))
        return { kind: 'extra', a, b };
    }
  for (let i = 0; i < ts.length; i++)
    for (let j = i + 1; j < ts.length; j++) {
      const a = ts[i]!;
      const b = ts[j]!;
      if (want.find(a) === want.find(b) && have.find(a) !== have.find(b))
        return { kind: 'missing', a, b };
    }
  return null;
}

/** Are two terminals joined by these wires (and the parts' own strips)? */
export function joined(
  a: Terminal,
  b: Terminal,
  wires: readonly Wire[],
  internal: readonly (readonly Terminal[])[] = [],
): boolean {
  const u = new Nets();
  for (const g of internal) for (let i = 1; i < g.length; i++) u.join(g[0]!, g[i]!);
  for (const w of wires) u.join(w.a, w.b);
  return u.find(a) === u.find(b);
}
