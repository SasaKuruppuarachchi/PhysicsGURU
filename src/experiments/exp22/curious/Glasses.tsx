/** Which concave lens lets a short-sighted eye see a far tree? */
import { useState } from 'react';
import { useExpT } from '../i18n';
import { FRIENDS } from './eye';

export function Glasses() {
  const et = useExpT();
  const [shown, setShown] = useState(false);
  return (
    <div className="cu-card" data-testid="curious-glasses">
      <h3>{et('curious.ii.far.q')}</h3>
      <p>{et('curious.ii.far.how')}</p>
      <table className="cu-table">
        <thead>
          <tr>
            <th scope="col">{et('curious.ii.far.name')}</th>
            <th scope="col">
              {et('curious.ii.far.sees')}
              <small> cm</small>
            </th>
            <th scope="col">
              {et('curious.ii.far.f')}
              <small> cm</small>
            </th>
            <th scope="col">{et('curious.ii.far.power')}</th>
          </tr>
        </thead>
        <tbody>
          {FRIENDS.map((m, i) => (
            <tr key={m}>
              <th scope="row">{i + 1}</th>
              <td>{m * 100}</td>
              <td className="cu-found">{shown ? <b>{m * 100}</b> : '?'}</td>
              <td className="cu-found">{shown ? <b>{(1 / m).toFixed(2)}</b> : '?'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown ? (
        <div role="status">
          <p>{et('curious.ii.far.a')}</p>
          <p>{et('curious.ii.far.more')}</p>
        </div>
      ) : (
        <button className="btn" data-testid="curious-glasses-show" onClick={() => setShown(true)}>
          {et('curious.ii.far.show')}
        </button>
      )}
    </div>
  );
}
