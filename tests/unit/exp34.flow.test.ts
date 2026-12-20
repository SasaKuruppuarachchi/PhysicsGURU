import { describe, expect, it } from 'vitest';
import { nextStage, skipTo, startAttempt } from '../../src/experiments/exp34/flow';
import { useRun } from '../../src/experiments/exp34/run';
import { currentTrial, doneReadings, useGame } from '../../src/experiments/exp34/game';
import { CONFIG, PLAN } from '../../src/experiments/exp34/content';
import { SHEET_WIRES } from '../../src/experiments/exp34/wiring';
import { chooseLeftGap } from '../../src/experiments/exp34/stages/s1Setup';
import { checkCircuit, tapTerminal } from '../../src/experiments/exp34/stages/sWire';
import { setFlame, setStir } from '../../src/experiments/exp34/actions';
import { advanceSim } from '../../src/experiments/exp34/driver';
import { isAttemptRecord } from '../../src/storage/attempt';
import { roundedTooFar } from '../../src/engine/rounding';
import { risingR } from '../../src/experiments/exp34/stages/sTemp';
import { tempStatus } from '../../src/experiments/exp34/bath';
import { exp34Translator } from '../../src/experiments/exp34/i18n';
import en from '../../src/experiments/exp34/locales/en.json';
import si from '../../src/experiments/exp34/locales/si.json';

describe('exp34 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record,
  // all eleven planned readings (θR, 30–70 °C up, 70–30 °C down) with l between 30 and 70 cm and
  // θ within the target band, full marks in every category but the graph (the handles snap to
  // graph-paper squares: ≥ 0.9 there), α within ±5 % of the hidden α in every seed (the ideal
  // procedure in alpha.accuracy.test.ts reaches 2.74 % at worst; the hand-placed line adds some),
  // Δα > 0, the true α inside α ± Δα in at least 14 of 20 seeds (a one-sigma bar), and a record
  // under 20 kB.
  it('reaches results with eleven readings, α within ±5 % for 20 seeds', async () => {
    let covered = 0;
    let worst = 0;
    for (let seed = 1; seed <= 20; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp34');
      expect(
        rec.mistakes.map((m) => m.tag),
        `seed ${seed}`,
      ).toEqual([]);
      expect(rec.readings.trials).toHaveLength(CONFIG.trials);
      rec.readings.trials.forEach((t, i) => {
        expect(t.l!.balance, `seed ${seed} #${i}`).toBeGreaterThan(30);
        expect(t.l!.balance, `seed ${seed} #${i}`).toBeLessThan(70);
        const target = PLAN[i]!.target;
        if (target !== null)
          expect(Math.abs(t.theta!.value - target), `seed ${seed} #${i} θ`).toBeLessThanOrEqual(
            CONFIG.targetBand,
          );
      });
      for (const c of CONFIG.categories)
        expect(rec.scores[c], `${seed} ${c}`).toBeGreaterThanOrEqual(c === 'graph' ? 0.9 : 1);
      const err = Math.abs(rec.calc.alpha! / rec.hidden.alpha - 1);
      worst = Math.max(worst, err);
      expect(err, `seed ${seed} α`).toBeLessThanOrEqual(0.05);
      expect(rec.calc.dAlpha!).toBeGreaterThan(0);
      if (Math.abs(rec.calc.alpha! - rec.hidden.alpha) <= rec.calc.dAlpha!) covered++;
      expect(JSON.stringify(rec).length).toBeLessThan(20_000);
    }
    console.log(`exp34 flow: worst α error ${(worst * 100).toFixed(2)} %, covered ${covered}/20`);
    expect(covered).toBeGreaterThanOrEqual(14);
  }, 600_000);
});

describe('exp34 set-up and wiring', () => {
  it('the box in the left gap is refused with swapped_gaps', () => {
    startAttempt(3);
    expect(chooseLeftGap('box')).toBe(false);
    expect(useGame.getState().mistakes.map((m) => m.tag)).toContain('swapped_gaps');
    expect(chooseLeftGap('coil')).toBe(true);
    expect(useRun.getState().placed.coil).toBe(true);
    expect(useRun.getState().placed.box).toBe(true);
  });

  it('wiring the sheet circuit passes and leads to the bath', async () => {
    startAttempt(4);
    await skipTo('wire');
    for (const w of SHEET_WIRES) {
      tapTerminal(w.a as never);
      tapTerminal(w.b as never);
    }
    checkCircuit();
    expect(useGame.getState().feedback?.key).toBe('wire.ok');
    await nextStage();
    expect(useGame.getState().stage).toBe('temp');
  });
});

describe('exp34 the water bath', () => {
  it('heating without stirring is told, and the hold flame keeps the bath steady', async () => {
    startAttempt(6);
    await skipTo('temp');
    useGame.setState({ readings: { ...useGame.getState().readings } });
    const lab = useRun.getState().lab;
    setStir(false);
    setFlame('high');
    advanceSim(30);
    expect(useGame.getState().notice?.lines[0]?.key).toBe('bath.stirNotice');
    setStir(true);
    advanceSim(60);
    setFlame('hold');
    advanceSim(120);
    const before = lab.bath.thermo;
    advanceSim(60);
    expect(Math.abs(lab.bath.thermo - before)).toBeLessThan(0.3);
  });
});

describe('exp34 locales', () => {
  it('si has every en key with the same placeholders', () => {
    const s = si as Record<string, { text: string; _review?: boolean }>;
    for (const [k, v] of Object.entries(en)) {
      expect(s[k], k).toBeDefined();
      const ph = (x: string) => (x.match(/{{\w+}}/g) ?? []).sort();
      expect(ph(s[k]!.text), k).toEqual(ph(v));
    }
  });
  it('sien keeps the teaching in Sinhala and the app words in English', () => {
    const t = exp34Translator('sien');
    expect(t('flame.hold')).toBe('Hold');
    expect(t('jockey.tap')).toBe('Tap');
    expect(t('stage.temp.instr')).toBe(exp34Translator('si')('stage.temp.instr'));
  });
});

describe('exp34 tester round 5', () => {
  it('"rounded too far" is said only for the right value rounded, never for a wrong one', () => {
    expect(roundedTooFar(97.3, 97.31)).toBe(true);
    expect(roundedTooFar(97, 97.31)).toBe(true);
    expect(roundedTooFar(0.026, 0.02625)).toBe(true);
    expect(roundedTooFar(99.0, 97.31)).toBe(false);
    expect(roundedTooFar(undefined, 97.31)).toBe(false);
  });

  it('a falling reading is told to use the R of the rising one, and its column averages l', async () => {
    startAttempt(9);
    await skipTo('results');
    const rec = useGame.getState().record!;
    for (const d of rec.readings.trials.filter((t) => t.dir === 'down')) {
      const up = rec.readings.trials.find((t) => t.dir === 'up' && t.target === d.target)!;
      expect(d.R, `${d.target} °C`).toBe(up.R);
    }
    startAttempt(9);
    await skipTo('temp');
    // the first falling point: once the rising one at 70 °C is done
    while (currentTrial(useGame.getState()).dir === 'up') {
      await skipTo('balance');
      await skipTo('temp');
    }
    const t = currentTrial(useGame.getState());
    const up = doneReadings().find((r) => r.dir === 'up' && r.target === t.target)!;
    expect(risingR()).toBe(up.R);
  });

  it('"at the temperature" waits until the bath stops changing', async () => {
    startAttempt(10);
    await skipTo('temp');
    while (currentTrial(useGame.getState()).target === null) {
      await skipTo('balance');
      await skipTo('temp');
    }
    const target = currentTrial(useGame.getState()).target!;
    const lab = useRun.getState().lab;
    setStir(true);
    setFlame('high');
    for (let i = 0; i < 2000 && lab.bath.thermo < target - 1; i++) advanceSim(1);
    expect(tempStatus().near).toBe(true);
    expect(tempStatus().steady).toBe(false);
    expect(tempStatus().there).toBe(false);
    setFlame('hold');
    advanceSim(90);
    expect(tempStatus().there).toBe(true);
  });
});
