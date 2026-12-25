/** The pattern Dulong and Petit found in 1819: S times the mass of one mole, for four metals. */
import { useState } from 'react';
import { useT, type CommonKey } from '../../../i18n';
import { MATERIALS } from '../../../sim/materials';
import { useExpT } from '../i18n';
import { MOLE } from './mole';

export function MolePattern() {
  const t = useT();
  const et = useExpT();
  const [shown, setShown] = useState(false);
  return (
    <div className="cu-card" data-testid="curious-mole">
      <h3>{et('curious.mole.q')}</h3>
      <table className="cu-table">
        <thead>
          <tr>
            <th scope="col">{et('curious.mole.metal')}</th>
            <th scope="col">
              <i>S</i>
              <small> J kg⁻¹ K⁻¹</small>
            </th>
            <th scope="col">
              {et('curious.mole.mass')}
              <small> kg</small>
            </th>
            <th scope="col">
              ×<small> J K⁻¹</small>
            </th>
          </tr>
        </thead>
        <tbody>
          {MOLE.map(({ id, kg }) => (
            <tr key={id}>
              <th scope="row">{t(`material.${id}` as CommonKey)}</th>
              <td>{MATERIALS[id].S}</td>
              <td>{kg.toFixed(3)}</td>
              <td className="cu-found">
                {shown ? <b>{(MATERIALS[id].S * kg).toFixed(1)}</b> : '?'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown ? (
        <div role="status">
          <p>{et('curious.mole.a')}</p>
          <p>{et('curious.mole.more')}</p>
        </div>
      ) : (
        <button className="btn" data-testid="curious-mole-show" onClick={() => setShown(true)}>
          {et('curious.mole.show')}
        </button>
      )}
    </div>
  );
}
