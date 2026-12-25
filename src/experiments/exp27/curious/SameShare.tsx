/** The pattern in every cooling curve: in equal times the same share is left (this lab's own oil). */
import { useMemo, useState } from 'react';
import { aboveRoom } from '../../../sim/whatIf27';
import { useExpT } from '../i18n';

export function SameShare() {
  const et = useExpT();
  const [shown, setShown] = useState(false);
  const rows = useMemo(
    () =>
      aboveRoom().map((r, i, all) => ({
        min: r.min,
        above: r.above.toFixed(1),
        // from the numbers in the table, as the student would divide them
        share: i ? Number(r.above.toFixed(1)) / Number(all[i - 1]!.above.toFixed(1)) : null,
      })),
    [],
  );
  const mean = rows.reduce((a, r) => a + (r.share ?? 0), 0) / (rows.length - 1);
  return (
    <div className="cu-card" data-testid="curious-share">
      <h3>{et('curious.share.q')}</h3>
      <table className="cu-table">
        <thead>
          <tr>
            <th scope="col">
              {et('curious.share.time')}
              <small> min</small>
            </th>
            <th scope="col">
              {et('curious.share.above')}
              <small> °C</small>
            </th>
            <th scope="col">{et('curious.share.left')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.min}>
              <th scope="row">{r.min}</th>
              <td>{r.above}</td>
              <td className="cu-found">
                {r.share === null ? '' : shown ? <b>{r.share.toFixed(2)}</b> : '?'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown ? (
        <div role="status">
          <p>{et('curious.share.a', { p: Math.round(mean * 100) })}</p>
          <p>{et('curious.share.more')}</p>
        </div>
      ) : (
        <button className="btn" data-testid="curious-share-show" onClick={() => setShown(true)}>
          {et('curious.share.show')}
        </button>
      )}
    </div>
  );
}
