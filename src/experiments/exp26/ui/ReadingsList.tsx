/** Compact two-column table of readings, newest last, scrolled to the end. */
export function ReadingsList({
  rows,
  headers,
}: {
  rows: [string, string][];
  headers: [string, string];
}) {
  return (
    <div className="readings" tabIndex={0}>
      <table>
        <thead>
          <tr>
            <th scope="col">{headers[0]}</th>
            <th scope="col">{headers[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, b], i) => (
            <tr key={i}>
              <td>{a}</td>
              <td>{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
