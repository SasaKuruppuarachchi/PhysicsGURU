import { describe, expect, it } from 'vitest';
import { nextStage, skipTo, startAttempt } from '../../src/experiments/exp32/flow';
import { useRun } from '../../src/experiments/exp32/run';
import { useGame } from '../../src/experiments/exp32/game';
import { CONFIG } from '../../src/experiments/exp32/content';
import {
  SHEET_WIRES,
  reversedMeters,
  shortsCell,
  sliderUnused,
  wiringProblem,
} from '../../src/experiments/exp32/wiring';
import { checkCalc } from '../../src/experiments/exp32/analysis';
import { checkCircuit } from '../../src/experiments/exp32/stages/sWire';
import { openReading } from '../../src/experiments/exp32/stages/sRead';
import { pressKey, setRange, setSlider, swapLeads } from '../../src/experiments/exp32/actions';
import { advanceSim } from '../../src/experiments/exp32/driver';
import { seenValues, submitMeters } from '../../src/experiments/exp32/readings';
import { isAttemptRecord } from '../../src/storage/attempt';
import { exp32Translator } from '../../src/experiments/exp32/i18n';
import en from '../../src/experiments/exp32/locales/en.json';
import si from '../../src/experiments/exp32/locales/si.json';

const tags = () => useGame.getState().mistakes.map((m) => m.tag);

describe('exp32 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record,
  // six points with current steps of 20–30 mA, full marks in every category but the graph
  // (the handles snap to a fiftieth of a tick: ≥ 0.9 there), r within ±0.2 Ω of the hidden r
  // (r = 1/G − 10 Ω is a small difference, so a 0.5 % slope error moves it 0.05 Ω) and E
  // within ±1 %.
  it('reaches results with six points, r within ±0.2 Ω and E within 1 % for 20 seeds', async () => {
    let worstR = 0;
    let worstE = 0;
    for (let seed = 1; seed <= 20; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp32');
      expect(tags(), `seed ${seed}`).toEqual([]);
      expect(rec.readings.trials).toHaveLength(CONFIG.trials);
      const I = rec.readings.trials.map((t) => t.I!.value);
      for (let i = 1; i < I.length; i++) {
        expect(I[i]! - I[i - 1]!, `seed ${seed} I ${I}`).toBeGreaterThanOrEqual(20);
        expect(I[i]! - I[i - 1]!, `seed ${seed} I ${I}`).toBeLessThanOrEqual(30);
      }
      for (const c of CONFIG.categories)
        expect(rec.scores[c], `${seed} ${c}`).toBeGreaterThanOrEqual(c === 'graph' ? 0.9 : 1);
      worstR = Math.max(worstR, Math.abs(rec.calc.r! - rec.hidden.r));
      worstE = Math.max(worstE, Math.abs(rec.calc.E! / rec.hidden.E - 1));
      expect(rec.calc.dr!, `seed ${seed}`).toBeGreaterThan(0);
      expect(rec.calc.dE!).toBeGreaterThan(0);
      expect(JSON.stringify(rec).length).toBeLessThan(16_000);
    }
    console.log(`flow: worst |Δr| ${worstR.toFixed(3)} Ω, worst E ${(worstE * 100).toFixed(2)} %`);
    expect(worstR).toBeLessThanOrEqual(0.2);
    expect(worstE).toBeLessThanOrEqual(0.01);
  }, 240_000);
});

describe('exp32 tester round 4', () => {
  const flip = (m: 'amm' | 'volt') =>
    SHEET_WIRES.map((w) => {
      const f = (t: string) => (t === `${m}.+` ? `${m}.-` : t === `${m}.-` ? `${m}.+` : t);
      return { a: f(w.a), b: f(w.b) };
    });
  it('a reversed meter is named by the check, not called correct (practice)', () => {
    expect(reversedMeters(SHEET_WIRES)).toEqual([]);
    expect(reversedMeters(flip('volt'))).toEqual(['volt']);
    expect(reversedMeters(flip('amm'))).toEqual(['amm']);
    useGame.setState({ mode: 'practice' });
    useRun.setState({ wires: flip('volt') });
    checkCircuit();
    expect(useGame.getState().feedback?.key).toBe('wire.reversed');
  });
  it('the reversed-meter notice names the meter in words, and the swap stays offered', async () => {
    await startAttempt(4);
    useGame.setState({ mode: 'practice' });
    await skipTo('read');
    useRun.setState({ wires: flip('volt') });
    useRun.getState().lab.setWires(flip('volt'));
    setSlider(0.5);
    pressKey(true);
    advanceSim(1.5);
    pressKey(false);
    const m = useGame.getState().notice?.lines[0]?.vars?.m;
    expect(m).toBeTruthy();
    expect(String(m)).not.toMatch(/^term\./);
    expect(useRun.getState().backwards).toEqual(['volt']);
    swapLeads('volt');
    expect(useRun.getState().backwards).toEqual([]);
  });
  it('the rheostat by both ends without its slider is named', () => {
    const wires = SHEET_WIRES.map((w) => (w.a === 'rh.C' ? { ...w, a: 'rh.B' } : w)).filter(
      (w) => !(w.a === 'volt.-'),
    );
    expect(sliderUnused(wires)).toBe(true);
    expect(sliderUnused(SHEET_WIRES)).toBe(false);
  });
  it('ΔE worked from the right E counts after a slip in E', () => {
    // the follow-through ΔE from an E slipped into mV, and the line's own values
    const exp = { G: 0.08, C: 130, r: 2.5, E: 1.625, dr: 0.1, dE: 30 };
    const line = { G: 0.08, C: 130, r: 2.5, E: 1.625, dr: 0.1, dE: 0.03 };
    const entered = { G: 0.08, C: 130, r: 2.5, E: 1625, dr: 0.1, dE: 0.03 };
    const res = checkCalc(entered, exp, line);
    expect(res.ok.dE).toBe(true);
    expect(checkCalc(entered, exp).ok.dE).toBe(false);
  });
});

describe('exp32 wiring', () => {
  it('accepts the sheet circuit and its equivalents, and names what is wrong', () => {
    expect(wiringProblem(SHEET_WIRES)).toBeNull();
    // key on the + side, R₁ before the ammeter, the rheostat used from end B
    const other = [
      { a: 'cell.+', b: 'key.b' },
      { a: 'key.a', b: 'r1.b' },
      { a: 'r1.a', b: 'amm.+' },
      { a: 'amm.-', b: 'rh.B' },
      { a: 'rh.C', b: 'cell.-' },
      { a: 'volt.+', b: 'rh.B' },
      { a: 'volt.-', b: 'rh.C' },
    ];
    expect(wiringProblem(other)).toBeNull();
    // the ammeter the wrong way round still passes: it reads backwards when the key is pressed
    const reversed = SHEET_WIRES.map((w) =>
      w.a === 'cell.+'
        ? { a: 'cell.+', b: 'amm.-' }
        : w.a === 'amm.-'
          ? { a: 'amm.+', b: 'r1.a' }
          : w,
    );
    expect(wiringProblem(reversed)).toBeNull();
    // the voltmeter across the cell is not the sheet's circuit
    const acrossCell = [
      ...SHEET_WIRES.filter((w) => !w.a.startsWith('volt')),
      { a: 'volt.+', b: 'cell.+' },
      { a: 'volt.-', b: 'cell.-' },
    ];
    expect(wiringProblem(acrossCell)).not.toBeNull();
    expect(wiringProblem(SHEET_WIRES.slice(1))).toMatchObject({ kind: 'missing' });
    expect(shortsCell([{ a: 'cell.+', b: 'cell.-' }])).toBe(true);
    expect(shortsCell(SHEET_WIRES)).toBe(false);
  });

  it('the check passes the sheet wires and opens Next', async () => {
    startAttempt(2);
    await skipTo('wire');
    useRun.setState({ wires: SHEET_WIRES.map((w) => ({ ...w })) });
    useRun.getState().lab.setWires(SHEET_WIRES);
    checkCircuit();
    expect(useGame.getState().feedback?.key).toBe('wire.ok');
    await nextStage();
    expect(useGame.getState().stage).toBe('read');
  });
});

describe('exp32 mistakes by hand', () => {
  it('a reversed ammeter reads backwards, is logged, and swapping the leads fixes it', async () => {
    startAttempt(4);
    await skipTo('read');
    const wires = useRun
      .getState()
      .wires.map((w) =>
        w.a === 'cell.+'
          ? { a: 'cell.+', b: 'amm.-' }
          : w.a === 'amm.-'
            ? { a: 'amm.+', b: 'r1.a' }
            : w,
      );
    useRun.setState({ wires });
    useRun.getState().lab.setWires(wires);
    setSlider(0.5);
    pressKey(true);
    advanceSim(2);
    expect(tags()).toContain('meter_reversed');
    expect(useGame.getState().notice?.lines[0]?.key).toBe('read.reversedNotice');
    // a needle on its stop cannot be read
    openReading();
    expect(useGame.getState().reading).toBeNull();
    expect(useGame.getState().feedback?.key).toBe('read.onStop');
    pressKey(false);
    swapLeads('amm');
    pressKey(true);
    advanceSim(2);
    expect(useRun.getState().lab.state.needle.amm).toBeGreaterThan(0.05);
    pressKey(false);
  });

  it('the low range overloads, the key held too long is logged, and a high first current too', async () => {
    startAttempt(6);
    await skipTo('read');
    setRange('amm', 0);
    setSlider(0);
    pressKey(true);
    advanceSim(10);
    expect(tags()).toEqual(expect.arrayContaining(['meter_overload', 'key_held']));
    pressKey(false);
    setRange('amm', 1);
    pressKey(true);
    advanceSim(1.5);
    pressKey(false);
    const seen = useRun.getState().seen!;
    const v = seenValues(seen);
    submitMeters(v.V, v.I, seen);
    expect(tags()).toContain('start_low_R');
  });

  it('a reading far from the needle is asked again once, then recorded as misread', async () => {
    startAttempt(7);
    await skipTo('read');
    setSlider(1);
    pressKey(true);
    advanceSim(1.5);
    pressKey(false);
    const seen = useRun.getState().seen!;
    const v = seenValues(seen);
    expect(submitMeters(v.V + 200, v.I, seen).retry).toBe(true);
    const r = submitMeters(v.V + 200, v.I, seen);
    expect(r.retry).toBe(false);
    expect(r.ok).toBe(false);
    expect(tags()).toContain('reading_error');
  });
});

describe('exp32 locales', () => {
  it('si has every en key, drafted for review, with the same placeholders', () => {
    const s = si as Record<string, { text: string; _review?: boolean }>;
    for (const [k, v] of Object.entries(en)) {
      expect(s[k], k).toBeDefined();
      expect(s[k]!._review, k).toBe(true);
      const ph = (x: string) => (x.match(/{{\w+}}/g) ?? []).sort();
      expect(ph(s[k]!.text), k).toEqual(ph(v));
    }
  });
  it('sien keeps the teaching in Sinhala and the app words in English', () => {
    const t = exp32Translator('sien');
    expect(t('trial.note', { n: 2, total: 6 })).toBe('Point 2/6');
    expect(t('read.read')).toBe('Read V and I');
    expect(t('stage.read.instr')).toBe(exp32Translator('si')('stage.read.instr'));
  });
});
