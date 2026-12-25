/** The pattern Wiedemann and Franz found in 1853: heat and current go hand in hand in metals. */
import { useState } from 'react';
import { useT, type CommonKey } from '../../../i18n';
import { useExpT } from '../i18n';
import { METALS } from './metals';

export function HeatAndCurrent() {
  const t = useT();
  const et = useExpT();
  const [shown, setShown] = useState(false);
  return (
    <div className="cu-card" data-testid="curious-metals">
      <h3>{et('curious.metals.q')}</h3>
      <p>{et('curious.metals.how')}</p>
      <table className="cu-table">
        <thead>
          <tr>
            <th scope="col">{et('curious.metals.metal')}</th>
            <th scope="col">
              <i>k</i>
              <small> W m⁻¹ K⁻¹</small>
            </th>
            <th scope="col">
              σ<small> 10⁷ Ω⁻¹ m⁻¹</small>
            </th>
            <th scope="col">
              <i>k</i> ÷ σ
            </th>
          </tr>
        </thead>
        <tbody>
          {METALS.map(({ id, k, sigma }) => (
            <tr key={id}>
              <th scope="row">
                {id === 'silver' ? et('curious.metals.silver') : t(`material.${id}` as CommonKey)}
              </th>
              <td>{k}</td>
              <td>{sigma.toFixed(2)}</td>
              <td className="cu-found">{shown ? <b>{(k / sigma).toFixed(0)}</b> : '?'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown ? (
        <div role="status">
          <p>{et('curious.metals.a')}</p>
          <p>{et('curious.metals.more')}</p>
        </div>
      ) : (
        <button className="btn" data-testid="curious-metals-show" onClick={() => setShown(true)}>
          {et('curious.metals.show')}
        </button>
      )}
    </div>
  );
}
