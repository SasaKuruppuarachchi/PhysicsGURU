/** What L tells about one molecule: the number of hydrogen bonds that have to break. */
import { useState } from 'react';
import { STEAM_PARAMS } from '../../../sim/steamParams';
import { useExpT } from '../i18n';
import { FourNeighbours } from './art';
import { BONDS, MOLE_L, MOLE_OF_BONDS, MOLE_WATER } from './bonds';

/** 40 680 → 41 000: the numbers here are good to two figures */
const round = (x: number) =>
  (Math.round(x / 1000) * 1000).toLocaleString('en').replace(',', '\u00a0');

export function CountBonds() {
  const et = useExpT();
  const [shown, setShown] = useState(false);
  return (
    <div className="cu-card" data-testid="curious-bonds">
      <h3>{et('curious.bonds.q')}</h3>
      <p>{et('curious.bonds.how')}</p>
      <table className="cu-table">
        <tbody>
          <tr>
            <th scope="row">
              {et('curious.bonds.mole')}
              <small>
                {' '}
                ({(STEAM_PARAMS.latentHeat / 1e6).toFixed(2)} × 10⁶ × {MOLE_WATER})
              </small>
            </th>
            <td style={{ whiteSpace: 'nowrap' }}>{round(MOLE_L)} J</td>
          </tr>
          <tr>
            <th scope="row">{et('curious.bonds.one')}</th>
            <td style={{ whiteSpace: 'nowrap' }}>{round(MOLE_OF_BONDS)} J</td>
          </tr>
          <tr>
            <th scope="row">{et('curious.bonds.each')}</th>
            <td className="cu-found">{shown ? <b>{BONDS.toFixed(1)}</b> : '?'}</td>
          </tr>
        </tbody>
      </table>
      {shown ? (
        <div role="status">
          <FourNeighbours />
          <p>{et('curious.bonds.a')}</p>
          <p>{et('curious.bonds.more')}</p>
        </div>
      ) : (
        <button className="btn" data-testid="curious-bonds-show" onClick={() => setShown(true)}>
          {et('curious.bonds.show')}
        </button>
      )}
    </div>
  );
}
