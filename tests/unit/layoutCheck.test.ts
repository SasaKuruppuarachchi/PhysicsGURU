import { describe, expect, it } from 'vitest';
import { checkLayout, type PartBox, type Vec3 } from '../../src/apparatus/layoutCheck';

const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** an axis-aligned box part (one piece) from its min and max corners */
function part(id: string, min: Vec3, max: Vec3, rest = min[1]): PartBox {
  const c = min.map((v, k) => (v + max[k]!) / 2) as Vec3;
  const h = min.map((v, k) => (max[k]! - v) / 2) as Vec3;
  return { id, min, max, rest, pieces: [{ name: id + '_mesh', c, h, r: I }] };
}

describe('layout check', () => {
  const rules = { touching: [], supports: { a: 'bench', b: 'bench', c: 'a' } } as const;

  it('reports an undeclared overlap with the pieces that meet', () => {
    const r = checkLayout(
      [part('a', [0, 0, 0], [0.1, 0.1, 0.1]), part('b', [0.05, 0, 0], [0.15, 0.1, 0.1])],
      rules,
    );
    expect(r.overlaps).toEqual([{ a: 'a', b: 'b', where: 'a_mesh × b_mesh' }]);
  });

  it('allows declared contact and touching within the tolerance', () => {
    const parts = [
      part('a', [0, 0, 0], [0.1, 0.1, 0.1]),
      part('b', [0.099, 0, 0], [0.2, 0.1, 0.1]),
    ];
    expect(checkLayout(parts, rules).overlaps).toEqual([]); // 1 mm < 2 mm tolerance
    const deep = [part('a', [0, 0, 0], [0.1, 0.1, 0.1]), part('b', [0.05, 0, 0], [0.2, 0.1, 0.1])];
    expect(checkLayout(deep, { ...rules, touching: [['b', 'a']] }).overlaps).toEqual([]);
  });

  it('tests oriented pieces, not the box around a rotated one', () => {
    // a thin rod along the diagonal of the x-y square, and a block in the empty corner
    const s = Math.SQRT1_2;
    const rod: PartBox = {
      id: 'a',
      min: [0, 0, 0],
      max: [0.2, 0.2, 0.01],
      rest: 0,
      pieces: [
        {
          name: 'rod',
          c: [0.1, 0.1, 0.005],
          h: [0.14, 0.005, 0.005],
          r: [s, s, 0, -s, s, 0, 0, 0, 1],
        },
      ],
    };
    const block = part('b', [0.15, 0, 0], [0.2, 0.05, 0.01]);
    expect(checkLayout([rod, block], rules).overlaps).toEqual([]);
  });

  it('finds floating, sunk and unsupported parts', () => {
    const r = checkLayout(
      [
        part('a', [0, 0.01, 0], [0.1, 0.1, 0.1]), // 1 cm above the bench
        part('b', [0.2, -0.005, 0], [0.3, 0.1, 0.1]), // 5 mm into the bench
        part('c', [0, 0.1, 0], [0.1, 0.2, 0.1]), // on a: fine
        part('d', [0.5, 0, 0], [0.6, 0.1, 0.1]), // no rule
      ],
      rules,
    );
    expect(r.floating).toEqual([
      { id: 'a', on: 'bench', gap: 0.01 },
      { id: 'b', on: 'bench', gap: -0.005 },
    ]);
    expect(r.belowBench).toEqual([{ id: 'b', depth: 0.005 }]);
    expect(r.unsupported).toEqual(['d']);
  });

  it('a part may stand on an inner floor of another (supports in a vessel)', () => {
    const vessel = { ...part('a', [0, 0, 0], [0.1, 0.1, 0.1]), floors: [0.004] };
    const inside = part('c', [0.03, 0.004, 0.03], [0.07, 0.02, 0.07]);
    expect(checkLayout([vessel, inside], { ...rules, touching: [['a', 'c']] }).floating).toEqual(
      [],
    );
    const above = part('c', [0.03, 0.01, 0.03], [0.07, 0.02, 0.07]);
    expect(checkLayout([vessel, above], { ...rules, touching: [['a', 'c']] }).floating).toEqual([
      { id: 'c', on: 'a', gap: 0.006 },
    ]);
  });

  it('a part with several supports must rest on one of them', () => {
    const supports = { cal: ['tripod', 'bench'], tripod: 'bench' };
    const onTripod = [
      part('tripod', [0, 0, 0], [0.1, 0.06, 0.1]),
      part('cal', [0, 0.06, 0], [0.07, 0.2, 0.07]),
    ];
    expect(checkLayout(onTripod, { touching: [], supports }).floating).toEqual([]);
    const inAir = [
      part('tripod', [0, 0, 0], [0.1, 0.06, 0.1]),
      part('cal', [0.3, 0.03, 0], [0.37, 0.2, 0.07]),
    ];
    expect(checkLayout(inAir, { touching: [], supports }).floating).toHaveLength(1);
  });
});
