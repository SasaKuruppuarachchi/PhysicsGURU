/** Where on the wire does 1 mm of error in l spoil R least? (rule of the sheet: near the middle) */
import { useState } from 'react';
import { useExpT } from '../i18n';
import { errorOf, PLACES } from './error';

export function BestPlace() {
  const et = useExpT();
  const [shown, setShown] = useState(false);
  return (
    <div className="cu-card" data-testid="curious-place">
      <h3>{et('curious.place.q')}</h3>
      <table className="cu-table">
        <thead>
          <tr>
            <th scope="col">
              <i>l</i>
              <small> cm</small>
            </th>
            <th scope="col">
              {et('curious.place.error')}
              <small> %</small>
            </th>
          </tr>
        </thead>
        <tbody>
          {PLACES.map((l) => (
            <tr key={l}>
              <th scope="row">{l}</th>
              <td className="cu-found">{shown ? <b>{errorOf(l).toFixed(1)}</b> : '?'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown ? (
        <div role="status">
          <p>{et('curious.place.a')}</p>
          <p>{et('curious.place.more')}</p>
        </div>
      ) : (
        <button className="btn" data-testid="curious-place-show" onClick={() => setShown(true)}>
          {et('curious.place.show')}
        </button>
      )}
    </div>
  );
}
