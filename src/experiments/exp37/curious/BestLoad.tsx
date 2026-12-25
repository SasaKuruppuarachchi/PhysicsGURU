/** Which R takes the most power out of a cell: the one that is equal to r. */
import { useState } from 'react';
import { useExpT } from '../i18n';
import { current, LOADS, power } from './load';

export function BestLoad() {
  const et = useExpT();
  const [shown, setShown] = useState(false);
  const most = Math.max(...LOADS.map(power));
  return (
    <div className="cu-card" data-testid="curious-power">
      <h3>{et('curious.power.q')}</h3>
      <p>{et('curious.power.usual')}</p>
      <table className="cu-table">
        <thead>
          <tr>
            <th scope="col">
              <i>R</i>
              <small> Ω</small>
            </th>
            <th scope="col">
              <i>I</i>
              <small> A</small>
            </th>
            <th scope="col">
              <i>I</i>² <i>R</i>
              <small> W</small>
            </th>
          </tr>
        </thead>
        <tbody>
          {LOADS.map((R) => (
            <tr key={R}>
              <th scope="row">{R}</th>
              <td>{current(R).toFixed(2)}</td>
              <td className="cu-found">
                {shown ? (
                  <b>
                    {power(R) === most && '★ '}
                    {power(R).toFixed(2)}
                  </b>
                ) : (
                  '?'
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown ? (
        <div role="status">
          <p>{et('curious.power.a')}</p>
          <p>{et('curious.power.more')}</p>
        </div>
      ) : (
        <button className="btn" data-testid="curious-power-show" onClick={() => setShown(true)}>
          {et('curious.power.show')}
        </button>
      )}
    </div>
  );
}
