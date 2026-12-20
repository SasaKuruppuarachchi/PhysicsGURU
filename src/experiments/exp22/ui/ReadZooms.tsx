/**
 * While a distance is being typed: the rule under each of the two index marks it is read
 * between (the lens holder and a pin, the mirror and pin B …), zoomed to the millimetre.
 */
import { ScaleZoom } from '../../../ui/circuit';
import { useRun } from '../run';
import { useExpT, type Exp22Key } from '../i18n';
import type { ReadQ } from '../game';

type Item = 'lens' | 'object' | 'search' | 'mirror' | 'pinB' | 'card';

const PAIRS: Record<ReadQ, [Item, Item]> = {
  rough: ['card', 'lens'],
  u: ['lens', 'object'],
  v: ['search', 'lens'],
  x: ['mirror', 'lens'],
  y: ['pinB', 'mirror'],
};

function markOf(item: Item): number | null {
  const run = useRun.getState();
  if (item === 'card') return run.card;
  return run.bench.state[item];
}

export function ReadZooms({ q }: { q: ReadQ }) {
  const et = useExpT();
  useRun((s) => s.ver);
  return (
    <div className="read-zooms" data-testid="read-zooms">
      {PAIRS[q].map((item) => {
        const x = markOf(item);
        if (x === null) return null;
        const name = et(`item.${item}` as Exp22Key);
        return (
          <div key={item} className="read-zoom">
            <span className="read-zoom-name">{name}</span>
            <ScaleZoom x={x} label={et('scale.aria', { item: name })} />
          </div>
        );
      })}
    </div>
  );
}
