/** The usual value and the one with a single change, as two bars from zero (D94). */
export function CompareBars(p: { usual: number; changed: number; text: (v: number) => string }) {
  const top = Math.max(Math.abs(p.usual), Math.abs(p.changed), 1e-12);
  const bar = (v: number, cls: string) => (
    <div className="bars-row">
      <i className={cls} style={{ width: `${Math.max(1, (Math.abs(v) / top) * 100)}%` }} />
      <b>{p.text(v)}</b>
    </div>
  );
  return (
    // the same two values stand in words under it
    <div className="bars" aria-hidden="true">
      {bar(p.usual, 'bar-usual')}
      {bar(p.changed, 'bar-changed')}
    </div>
  );
}
