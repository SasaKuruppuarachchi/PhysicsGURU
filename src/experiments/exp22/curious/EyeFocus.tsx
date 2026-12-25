/** How little the f of the eye changes between a far tree and a finger. */
import { useState } from 'react';
import { useExpT } from '../i18n';
import { eyeF, LOOKS } from './eye';

export function EyeFocus() {
  const et = useExpT();
  const [shown, setShown] = useState(false);
  return (
    <div className="cu-card" data-testid="curious-eye">
      <h3>{et('curious.i.eye.q')}</h3>
      <p>{et('curious.i.eye.how')}</p>
      <table className="cu-table">
        <thead>
          <tr>
            <th scope="col">{et('curious.i.eye.object')}</th>
            <th scope="col">{et('curious.i.eye.distance')}</th>
            <th scope="col">
              <i>f</i>
              <small> mm</small>
            </th>
          </tr>
        </thead>
        <tbody>
          {LOOKS.map(({ id, mm }) => (
            <tr key={id}>
              <th scope="row">{et(`curious.i.eye.${id}`)}</th>
              <td>{mm === Infinity ? et('curious.i.eye.far') : `${mm / 10} cm`}</td>
              <td className="cu-found">{shown ? <b>{eyeF(mm).toFixed(1)}</b> : '?'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown ? (
        <div role="status">
          <p>{et('curious.i.eye.a')}</p>
          <p>{et('curious.i.eye.more')}</p>
        </div>
      ) : (
        <button className="btn" data-testid="curious-eye-show" onClick={() => setShown(true)}>
          {et('curious.i.eye.show')}
        </button>
      )}
    </div>
  );
}
