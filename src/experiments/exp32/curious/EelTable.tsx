/** The most a cell can ever give is E ÷ r: a small cell, a car battery and an electric eel. */
import { useState } from 'react';
import { useExpT } from '../i18n';
import { SOURCES } from './sources';

export function EelTable() {
  const et = useExpT();
  const [shown, setShown] = useState(false);
  return (
    <div className="cu-card" data-testid="curious-eel">
      <h3>{et('curious.eel.q')}</h3>
      <table className="cu-table">
        <thead>
          <tr>
            <th scope="col">{et('curious.eel.source')}</th>
            <th scope="col">
              <i>E</i>
              <small> V</small>
            </th>
            <th scope="col">
              <i>r</i>
              <small> Ω</small>
            </th>
            <th scope="col">
              <i>E</i> ÷ <i>r</i>
              <small> A</small>
            </th>
          </tr>
        </thead>
        <tbody>
          {SOURCES.map(({ id, E, r }) => (
            <tr key={id}>
              <th scope="row">{et(`curious.eel.${id}`)}</th>
              <td>{E}</td>
              <td>{r}</td>
              <td className="cu-found">{shown ? <b>{Number((E / r).toPrecision(2))}</b> : '?'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown ? (
        <div role="status">
          <p>{et('curious.eel.a')}</p>
          <p>{et('curious.eel.more')}</p>
        </div>
      ) : (
        <button className="btn" data-testid="curious-eel-show" onClick={() => setShown(true)}>
          {et('curious.eel.show')}
        </button>
      )}
    </div>
  );
}
