/** Is a changed result higher, lower, or not to be told apart from the usual one? (D94) */
export type Verdict = 'higher' | 'lower' | 'same';
export function verdictOf(changed: number, usual: number, clear: number): Verdict {
  const d = changed - usual;
  return Math.abs(d) < clear ? 'same' : d > 0 ? 'higher' : 'lower';
}
