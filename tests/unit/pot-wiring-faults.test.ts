import { describe, expect, it } from 'vitest';
import type { Wire } from '../../src/sim/wiring';
import * as w35 from '../../src/experiments/exp35/wiring';
import * as w37 from '../../src/experiments/exp37/wiring';

/** Swap the two named terminals wherever a wire touches them. */
function swap(wires: readonly Wire[], x: string, y: string): Wire[] {
  const s = (t: string) => (t === x ? y : t === y ? x : t);
  return wires.map((w) => ({ a: s(w.a), b: s(w.b) }) as Wire);
}

describe('named wiring faults (sheets 35 and 37)', () => {
  it('the sheet wiring has no fault', () => {
    expect(w35.wiringFault(w35.SHEET_WIRES.a, 'a')).toBeNull();
    expect(w35.wiringFault(w35.SHEET_WIRES.b, 'b')).toBeNull();
    expect(w37.wiringFault(w37.SHEET_WIRES)).toBeNull();
  });

  it('names a reversed accumulator or cell', () => {
    expect(w35.wiringFault(swap(w35.SHEET_WIRES.a, 'acc.+', 'acc.-'), 'a')).toBe(
      'wire.accReversed',
    );
    expect(w35.wiringFault(swap(w35.SHEET_WIRES.a, 'L.+', 'L.-'), 'a')).toBe('wire.LReversed');
    expect(w35.wiringFault(swap(w35.SHEET_WIRES.a, 'D.+', 'D.-'), 'a')).toBe('wire.DReversed');
    expect(w37.wiringFault(swap(w37.SHEET_WIRES, 'acc.+', 'acc.-'))).toBe('wire.accReversed');
    expect(w37.wiringFault(swap(w37.SHEET_WIRES, 'L.+', 'L.-'))).toBe('wire.LReversed');
  });

  it('circuit (b): cells aiding, or the Daniell cell left as in (a)', () => {
    expect(w35.wiringFault(swap(w35.SHEET_WIRES.b, 'D.+', 'D.-'), 'b')).toBe('wire.aiding');
    expect(w35.wiringFault(w35.SHEET_WIRES.a, 'b')).toBe('wire.stillA');
  });
});
