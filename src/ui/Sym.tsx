import type { ReactNode } from 'react';

/** A symbol with its subscript, as the notebook writes it: <Sym s="θ" i="s" />. */
export const Sym = ({ s, i }: { s: string; i?: string }) => (
  <>
    <i>{s}</i>
    {i && <sub>{i}</sub>}
  </>
);

/** A fraction, `a` over `b`. */
export const Over = ({ a, b }: { a: ReactNode; b: ReactNode }) => (
  <span className="over">
    <span>{a}</span>
    <span>{b}</span>
  </span>
);
