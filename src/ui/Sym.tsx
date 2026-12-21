/** A symbol with its subscript, as the notebook writes it: <Sym s="θ" i="s" />. */
export const Sym = ({ s, i }: { s: string; i?: string }) => (
  <>
    <i>{s}</i>
    {i && <sub>{i}</sub>}
  </>
);
