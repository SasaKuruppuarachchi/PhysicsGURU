/** Where would the straight line of R against θ reach zero? Four metals and the way to 1911. */
import { useState } from 'react';
import { useExpT } from '../i18n';
import { METALS, zeroAt } from './zero';

export function ZeroLine() {
  const et = useExpT();
  const [shown, setShown] = useState(false);
  return (
    <div className="cu-card" data-testid="curious-zero">
      <h3>{et('curious.zero.q')}</h3>
      <p>{et('curious.zero.how')}</p>
      <table className="cu-table">
        <thead>
          <tr>
            <th scope="col">{et('curious.zero.metal')}</th>
            <th scope="col">
              α<small> °C⁻¹</small>
            </th>
            <th scope="col">
              <i>R</i> = 0<small> °C</small>
            </th>
          </tr>
        </thead>
        <tbody>
          {METALS.map(({ id, alpha }) => (
            <tr key={id}>
              <th scope="row">{et(`curious.zero.${id}`)}</th>
              <td>{alpha}</td>
              <td className="cu-found">
                {shown ? <b>−{Math.abs(Math.round(zeroAt(alpha)))}</b> : '?'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown ? (
        <div role="status">
          <p>{et('curious.zero.a')}</p>
          <p>{et('curious.zero.more')}</p>
        </div>
      ) : (
        <button className="btn" data-testid="curious-zero-show" onClick={() => setShown(true)}>
          {et('curious.zero.show')}
        </button>
      )}
    </div>
  );
}
