import { describe, expect, it } from 'vitest';
import { nextStage, skipTo, startAttempt } from '../../src/experiments/exp37/flow';
import { useRun } from '../../src/experiments/exp37/run';
import { currentTrial, useGame } from '../../src/experiments/exp37/game';
import { CONFIG, R_PLAN } from '../../src/experiments/exp37/content';
import { SHEET_WIRES, shortsCell, wiringProblem } from '../../src/experiments/exp37/wiring';
import { checkCircuit, tapTerminal } from '../../src/experiments/exp37/stages/sWire';
import { setLoad, setRTo, tapHere } from '../../src/experiments/exp37/actions';
import { submitBalance } from '../../src/experiments/exp37/readings';
import { advanceSim } from '../../src/experiments/exp37/driver';
import { isAttemptRecord } from '../../src/storage/attempt';
import { exp37Translator } from '../../src/experiments/exp37/i18n';
import en from '../../src/experiments/exp37/locales/en.json';
import si from '../../src/experiments/exp37/locales/si.json';

describe('exp37 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record, all
  // 6 readings (R = 10 … 35 Ω) inside the wire, full marks in every category but the graph (the
  // handles snap to graph-paper squares: ≥ 0.9 there), r from the student's line within 5 % of
  // the cell's true r at the start for each seed and within 2 % on average (the sim test reaches
  // 0.8 % mean with the ideal procedure), Δr > 0, and a record under 20 kB. How often the true r
  // lies inside ± Δr is reported, not required.
  it('reaches results with 6 readings, r within 5 % for 20 seeds', async () => {
    let worst = 0;
    let sum = 0;
    let covered = 0;
    for (let seed = 1; seed <= 20; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp37');
      expect(
        rec.mistakes.map((m) => m.tag),
        `seed ${seed}`,
      ).toEqual([]);
      expect(rec.readings.trials.map((t) => t.R)).toEqual([...R_PLAN]);
      for (const t of rec.readings.trials) {
        expect(t.l!.balance).toBeGreaterThan(1);
        expect(t.l!.balance).toBeLessThan(399);
      }
      for (const c of CONFIG.categories)
        expect(rec.scores[c], `${seed} ${c}`).toBeGreaterThanOrEqual(c === 'graph' ? 0.9 : 1);
      const err = Math.abs(rec.calc.r! / rec.hidden.r - 1);
      worst = Math.max(worst, err);
      sum += err;
      expect(err, `seed ${seed}`).toBeLessThanOrEqual(0.05);
      expect(rec.calc.dr!).toBeGreaterThan(0);
      if (rec.precisionBadge) covered++;
      expect(JSON.stringify(rec).length).toBeLessThan(20_000);
    }
    expect(sum / 20).toBeLessThanOrEqual(0.02);
    console.log(
      `exp37 flow: worst r error ${(worst * 100).toFixed(2)} %, mean ${((sum / 20) * 100).toFixed(2)} %, badge ${covered}/20`,
    );
  }, 600_000);
});

describe('exp37 wiring', () => {
  it('the sheet circuit passes, also with k₁ before the box; a reversed cell is named', () => {
    expect(wiringProblem(SHEET_WIRES)).toBeNull();
    const swapped = SHEET_WIRES.filter((w) => !['box.a', 'box.b'].includes(w.a)).concat([
      { a: 'L.+', b: 'k1.a' },
      { a: 'k1.b', b: 'box.a' },
      { a: 'box.b', b: 'L.-' },
    ]);
    const noOld = swapped.filter(
      (w) => !(w.a === 'L.+' && w.b === 'box.a') && !(w.a === 'k1.b' && w.b === 'L.-'),
    );
    expect(wiringProblem(noOld)).toBeNull();
    expect(shortsCell(SHEET_WIRES)).toBe(false);
    const reversed = SHEET_WIRES.map((w) =>
      w.b === 'L.+' ? { a: w.a, b: 'L.-' } : w.a === 'L.-' ? { a: 'L.+', b: w.b } : w,
    );
    const p = wiringProblem(reversed);
    expect(p).not.toBeNull();
    expect(JSON.stringify(p)).toMatch(/L\./);
    // k₁ straight across the cell, no box: a short when k₁ closes
    expect(
      shortsCell([
        { a: 'L.+', b: 'k1.a' },
        { a: 'k1.b', b: 'L.-' },
      ]),
    ).toBe(true);
  });

  it('hand wiring passes the check with no mistakes', async () => {
    startAttempt(4);
    await skipTo('wire');
    for (const w of SHEET_WIRES) {
      tapTerminal(w.a as never);
      tapTerminal(w.b as never);
    }
    checkCircuit();
    expect(useGame.getState().feedback?.key).toBe('wire.ok');
    await nextStage();
    expect(useGame.getState().stage).toBe('setR');
    expect(useGame.getState().mistakes).toEqual([]);
  });
});

describe('exp37 readings rules', () => {
  it('R below 5 Ω and an R already used are refused in the set-R step', async () => {
    startAttempt(5);
    await skipTo('setR');
    setRTo(3);
    await nextStage();
    expect(useGame.getState().stage).toBe('setR');
    expect(useGame.getState().feedback?.key).toBe('setR.tooSmall');
    setRTo(10);
    await nextStage();
    expect(useGame.getState().stage).toBe('balance');
    // auto-fill this balance, back to set R: 10 Ω again is refused
    await skipTo('setR');
    expect(currentTrial().l).toBeNull();
    setRTo(10);
    await nextStage();
    expect(useGame.getState().feedback?.key).toBe('setR.usedR');
  });

  it('a balance found with k₁ open is refused, nothing recorded', async () => {
    startAttempt(6);
    await skipTo('balance');
    const lab = useRun.getState().lab;
    lab.setDriverKey(true);
    lab.moveJockey(lab.balancePoint()!);
    tapHere();
    advanceSim(1);
    expect(submitBalance(lab.state.x).noLoad).toBe(true);
    expect(currentTrial().l).toBeNull();
  });

  it('k₁ left closed over 30 s records cell_left_on and says so in practice', async () => {
    startAttempt(7);
    useGame.setState({ mode: 'practice' });
    await skipTo('balance');
    useRun.getState().lab.setDriverKey(true);
    setLoad(true);
    advanceSim(25);
    expect(useGame.getState().notice?.lines[0]?.key).toBe('balance.loadWarn');
    advanceSim(10);
    expect(useGame.getState().mistakes.map((m) => m.tag)).toContain('cell_left_on');
    setLoad(false);
    await nextStage();
    // the stage refuses to move on only while k₁ (or k₂) is still closed
    expect(useGame.getState().feedback?.key).not.toBe('balance.openK1');
  });
});

describe('exp37 locales', () => {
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
    const tr = exp37Translator('en');
    for (const id of ['setup', 'wire', 'setR', 'balance', 'table', 'graph']) {
      for (const part of ['title', 'instr', 'hint'])
        expect(tr(`stage.${id}.${part}` as never)).not.toMatch(/^stage\./);
    }
  });
});
