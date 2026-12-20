import { describe, expect, it } from 'vitest';
import { nextStage, skipTo, startAttempt } from '../../src/experiments/exp35/flow';
import { useRun } from '../../src/experiments/exp35/run';
import { currentTrial, useGame } from '../../src/experiments/exp35/game';
import { CONFIG, planFor } from '../../src/experiments/exp35/content';
import { SHEET_WIRES, wiringProblem, rewireFromA } from '../../src/experiments/exp35/wiring';
import { checkCircuit, tapTerminal } from '../../src/experiments/exp35/stages/sWire';
import { setQ, setShort, tapHere } from '../../src/experiments/exp35/actions';
import { scaleReading, submitBalance } from '../../src/experiments/exp35/readings';
import { checkRatios, ratiosExpected } from '../../src/experiments/exp35/analysis';
import { advanceSim } from '../../src/experiments/exp35/driver';
import { setR0To } from '../../src/experiments/exp35/actions';
import { isAttemptRecord } from '../../src/storage/attempt';
import { exp35Translator } from '../../src/experiments/exp35/i18n';
import en from '../../src/experiments/exp35/locales/en.json';
import si from '../../src/experiments/exp35/locales/si.json';

describe('exp35 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record, all
  // 14 planned balances (2 for (a), 2 for (b), 5 pairs) inside the wire, full marks in every
  // category but the graph (the handles snap to graph-paper squares: ≥ 0.9 there), E₁/E₂ from
  // (a), (b) and the graph each within 0.5 % of the cells' true ratio (the sim test reaches
  // 0.21 % at worst), every Δ > 0, and a record under 20 kB. How often the true ratio lies
  // inside ± Δ is reported, not required: the sheet's Δ is the reading error alone.
  it('reaches results with 14 balances, E₁/E₂ within 0.5 % for 20 seeds', async () => {
    const worst = { a: 0, b: 0, g: 0 };
    let covered = 0;
    for (let seed = 1; seed <= 20; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp35');
      expect(
        rec.mistakes.map((m) => m.tag),
        `seed ${seed}`,
      ).toEqual([]);
      expect(rec.readings.trials).toHaveLength(planFor(CONFIG.pairs).length);
      for (const t of rec.readings.trials) {
        expect(t.l!.balance).toBeGreaterThan(1);
        expect(t.l!.balance).toBeLessThan(399);
      }
      for (const c of CONFIG.categories)
        expect(rec.scores[c], `${seed} ${c}`).toBeGreaterThanOrEqual(c === 'graph' ? 0.9 : 1);
      const truth = rec.hidden.ratio;
      const errs = {
        a: Math.abs(rec.ratios.a! / truth - 1),
        b: Math.abs(rec.ratios.b! / truth - 1),
        g: Math.abs(rec.calc.ratio! / truth - 1),
      };
      for (const k of ['a', 'b', 'g'] as const) {
        worst[k] = Math.max(worst[k], errs[k]);
        expect(errs[k], `seed ${seed} ${k}`).toBeLessThanOrEqual(0.005);
      }
      expect(rec.ratios.dA!).toBeGreaterThan(0);
      expect(rec.ratios.dB!).toBeGreaterThan(0);
      expect(rec.calc.dRatio!).toBeGreaterThan(0);
      if (rec.precisionBadge) covered++;
      expect(JSON.stringify(rec).length).toBeLessThan(20_000);
    }
    console.log(
      `exp35 flow: worst errors a ${(worst.a * 100).toFixed(2)} %, b ${(worst.b * 100).toFixed(2)} %, graph ${(worst.g * 100).toFixed(2)} %, badge ${covered}/20`,
    );
  }, 600_000);
});

describe('exp35 wiring', () => {
  it('the sheet circuits (a) and (b) pass; (a) wires do not pass for (b)', () => {
    expect(wiringProblem(SHEET_WIRES.a, 'a')).toBeNull();
    expect(wiringProblem(SHEET_WIRES.b, 'b')).toBeNull();
    expect(wiringProblem(SHEET_WIRES.a, 'b')).not.toBeNull();
    // a cell the wrong way round is named
    const reversed = SHEET_WIRES.a.map((w) =>
      w.b === 'L.+' ? { a: w.a, b: 'L.-' } : w.a === 'L.-' ? { a: 'L.+', b: w.b } : w,
    );
    const p = wiringProblem(reversed, 'a');
    expect(p).not.toBeNull();
    expect(JSON.stringify(p)).toMatch(/L\./);
  });

  it('hand wiring (a), then rewiring the Daniell leads for (b)', async () => {
    startAttempt(4);
    await skipTo('wire');
    for (const w of SHEET_WIRES.a) {
      tapTerminal(w.a as never);
      tapTerminal(w.b as never);
    }
    checkCircuit();
    expect(useGame.getState().feedback?.key).toBe('wire.ok');
    await nextStage();
    expect(useGame.getState().stage).toBe('balance');
    await skipTo('rewire');
    expect(useGame.getState().stage).toBe('rewire');
    useRun.setState({ wires: rewireFromA(useRun.getState().wires) });
    for (const w of SHEET_WIRES.b.filter((x) => x.a.startsWith('D.') || x.b.startsWith('D.'))) {
      tapTerminal(w.a as never);
      tapTerminal(w.b as never);
    }
    checkCircuit();
    expect(useGame.getState().feedback?.key).toBe('wire.ok');
    expect(useRun.getState().lab.state.branch).toMatchObject({ circuit: 'b' });
    expect(useGame.getState().mistakes).toEqual([]);
  });
});

describe('exp35 balance rules', () => {
  it('a reading with Q in the wrong place is refused, nothing recorded', async () => {
    startAttempt(5);
    await skipTo('balance');
    expect(currentTrial().q).toBe('C');
    setQ('D');
    expect(submitBalance(200).wrongQ).toBe(true);
    expect(currentTrial().l).toBeNull();
  });

  it('a protected tap far from balance does not slam; an unprotected one does', async () => {
    startAttempt(6);
    await skipTo('balance');
    const lab = useRun.getState().lab;
    lab.setDriverKey(true);
    setQ('C');
    lab.moveJockey(5);
    tapHere();
    advanceSim(1);
    lab.press(false);
    expect(useGame.getState().mistakes.map((m) => m.tag)).not.toContain('galvo_slam');
    // a change to the circuit, then a press with k₂ closed: no coarse balance first
    setQ('D');
    setShort(true);
    lab.moveJockey(395);
    tapHere();
    advanceSim(1);
    lab.press(false);
    const tags = useGame.getState().mistakes.map((m) => m.tag);
    expect(tags).toContain('galvo_slam');
    expect(tags).toContain('no_protection');
  });

  it('practice refuses a balance read far from the balance point (T24)', async () => {
    startAttempt(8);
    useGame.setState({ mode: 'practice' });
    await skipTo('balance');
    const lab = useRun.getState().lab;
    setQ('C');
    lab.setDriverKey(true);
    lab.moveJockey(lab.balancePoint()! + 5);
    submitBalance(scaleReading());
    await nextStage();
    expect(useGame.getState().stage).toBe('balance');
    expect(useGame.getState().feedback?.key).toBe('balance.farOff');
  });

  it('Δ worked from the right ratio counts even when the ratio itself is wrong (T27)', async () => {
    startAttempt(9);
    await skipTo('ratios');
    const g = useGame.getState();
    const right = ratiosExpected({ ...g, ratios: { ...g.ratios, entered: {} } })!;
    const res = checkRatios({ a: right.a * 1.1, dA: right.dA, b: right.b, dB: right.dB }, g);
    expect(res.ok.a).toBe(false);
    expect(res.ok.dA).toBe(true);
    expect(res.ok.b && res.ok.dB).toBe(true);
  });

  it('an R₀ that leaves no balance on the wire is refused in the driver step', async () => {
    startAttempt(7);
    await skipTo('power');
    const g0 = useGame.getState();
    expect(g0.stage).toBe('power');
    const { setPowerPack, setBoxIn } = await import('../../src/experiments/exp35/actions');
    setPowerPack(true);
    setBoxIn(true);
    setR0To(50);
    await nextStage();
    expect(useGame.getState().stage).toBe('power');
    expect(useGame.getState().feedback?.key).toBe('power.noBalance');
    setR0To(5);
    await nextStage();
    expect(useGame.getState().stage).toBe('balance');
  });
});

describe('exp35 locales', () => {
  it('si and en have the same keys and placeholders', () => {
    const ek = Object.keys(en).sort();
    const sk = Object.keys(si).sort();
    expect(sk).toEqual(ek);
    for (const k of ek) {
      const a = ((en as Record<string, string>)[k]!.match(/{{\w+}}/g) ?? []).sort();
      const b = ((si as Record<string, { text: string }>)[k]!.text.match(/{{\w+}}/g) ?? []).sort();
      expect(b, k).toEqual(a);
    }
  });

  it('every stage has a title, instruction and hint in English', () => {
    const tr = exp35Translator('en');
    for (const id of ['setup', 'wire', 'balance', 'rewire', 'ratios', 'power', 'graph']) {
      for (const part of ['title', 'instr', 'hint'])
        expect(tr(`stage.${id}.${part}` as never)).not.toMatch(/^stage\./);
    }
  });
});
