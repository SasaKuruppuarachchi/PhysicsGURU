import { describe, expect, it } from 'vitest';
import { nextStage, skipTo, startAttempt } from '../../src/experiments/exp29/flow';
import { STAGES } from '../../src/experiments/exp29/stages';
import { useRun, moveCalorimeter } from '../../src/experiments/exp29/run';
import { advanceSim } from '../../src/experiments/exp29/driver';
import { theta1Target } from '../../src/experiments/exp29/targets';
import { SPEC, thermoTemp } from '../../src/experiments/exp29/truth';
import { submitReading } from '../../src/experiments/exp29/readings';
import { readThermometer } from '../../src/sim/instruments';
import { useGame } from '../../src/experiments/exp29/game';
import { CONFIG } from '../../src/experiments/exp29/content';
import { chooseTube, placeItem } from '../../src/experiments/exp29/stages/s1Setup';
import { isAttemptRecord } from '../../src/storage/attempt';
import { exp29Translator } from '../../src/experiments/exp29/i18n';
import en from '../../src/experiments/exp29/locales/en.json';
import si from '../../src/experiments/exp29/locales/si.json';

describe('exp29 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record,
  // all four trials filled, full marks in every category, and the mean L within ±5 % of the
  // hidden true value (the sim-only test holds the careful procedure to ±3 %).
  it('reaches results through four trials with L within ±5 % for 20 seeds', async () => {
    for (let seed = 1; seed <= 20; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp29');
      expect(
        rec.mistakes.map((m) => m.tag),
        `seed ${seed}`,
      ).toEqual([]);
      expect(rec.readings.trials).toHaveLength(CONFIG.trials);
      for (const t of rec.readings.trials) {
        expect(t.m2 && t.m3 && t.theta1 && t.theta2, `seed ${seed}`).toBeTruthy();
        // 1 g to 2 g of steam (important note 1)
        const steam = t.m3!.value - t.m2!.value;
        expect(steam, `seed ${seed}`).toBeGreaterThan(0.8);
        expect(steam, `seed ${seed}`).toBeLessThan(2.5);
      }
      for (const c of CONFIG.categories) expect(rec.scores[c], `${seed} ${c}`).toBe(1);
      expect(rec.calc.Ls).toHaveLength(CONFIG.trials);
      const err = (rec.calc.L! - rec.hidden.trueL) / rec.hidden.trueL;
      expect(Math.abs(err), `seed ${seed}`).toBeLessThan(0.05);
      expect(rec.calc.dL!).toBeGreaterThan(0);
      expect(JSON.stringify(rec).length).toBeLessThan(16_000);
    }
  }, 240_000);
});

describe('exp29 locales', () => {
  it('si has every en key, drafted for review, with the same placeholders', () => {
    const s = si as Record<string, { text: string; _review?: boolean }>;
    for (const [k, v] of Object.entries(en)) {
      expect(s[k], k).toBeDefined();
      expect(s[k]!._review, k).toBe(true);
      const ph = (x: string) => (x.match(/{{\w+}}/g) ?? []).sort();
      expect(ph(s[k]!.text), k).toEqual(ph(v));
    }
  });
  it('sien keeps the teaching in Sinhala and the buttons short', () => {
    const t = exp29Translator('sien');
    expect(t('trial.note', { n: 2, total: 4 })).toBe('Trial 2/4');
    expect(t('steam.wipe')).toBe('Wipe the tip');
    expect(t('stage.steam.instr')).toBe(exp29Translator('si')('stage.steam.instr'));
  });
});

describe('exp29 setup', () => {
  it('refuses the supports before the jacket and the pressure tube above the water', () => {
    startAttempt(3);
    expect(placeItem('supports')).toBe(false);
    expect(useGame.getState().feedback?.key).toBe('setup.needJacket');
    expect(placeItem('jacket')).toBe(true);
    expect(placeItem('supports')).toBe(true);
    expect(chooseTube(false)).toBe(false);
    expect(useGame.getState().feedback?.key).toBe('setup.shallow');
    expect(chooseTube(true)).toBe(true);
    // one tag however many wrong tries (the record keeps each tag once)
    expect(useGame.getState().mistakes.map((m) => m.tag)).toEqual(['wrong_placement']);
  });
});

describe('exp29 trials: notice between trials', () => {
  it('trial 1 → 2 shows "Trial 1 done · Starting trial 2"', async () => {
    startAttempt(5);
    await skipTo('m3');
    STAGES.m3.autoFill?.();
    await nextStage();
    const g = useGame.getState();
    expect(g.stage).toBe('m2');
    expect(g.notice?.lines.map((l) => [l.key, l.vars?.n])).toEqual([
      ['trial.done', 1],
      ['trial.starting', 2],
    ]);
    expect(useRun.getState().calAt).toBe('bench');
  });
});

describe('exp29 cooling and steaming watches (playbook T3/T4)', () => {
  it('drops back to ×1 just before the θ₁ target in the ice, and says so', async () => {
    startAttempt(4);
    await skipTo('cool');
    moveCalorimeter('ice');
    useRun.setState({ speed: 30 });
    useGame.setState({ notice: null });
    const target = theta1Target()!;
    const run = () => useRun.getState();
    for (let i = 0; i < 3600 && run().speed !== 1; i++) advanceSim(1);
    expect(run().speed).toBe(1);
    const now = thermoTemp(run().lab);
    expect(now - target).toBeLessThanOrEqual(CONFIG.nearTarget);
    expect(now - target).toBeGreaterThan(CONFIG.nearTarget - 0.4);
    expect(useGame.getState().notice?.lines[0]?.key).toBe('cool.nearNotice');
  });

  it('a strong flame boils the generator over: practice slows time and warns', async () => {
    startAttempt(4);
    useGame.setState({ mode: 'practice' });
    await skipTo('cool');
    const lab = useRun.getState().lab;
    useRun.setState({ speed: 10 });
    lab.setFlame('high');
    for (let i = 0; i < 600 && !lab.boilingOver; i++) advanceSim(1);
    expect(lab.boilingOver).toBe(true);
    advanceSim(1);
    expect(useRun.getState().speed).toBe(1);
    const keys = useGame.getState().notice?.lines.map((l) => l.key) ?? [];
    expect(keys).toContain('gen.boilOverNotice');
  });
});

describe('exp29 teen tester round 11', () => {
  it('the calorimeter holds no more than its brim, and exam mode tags an overfilled can', async () => {
    startAttempt(8);
    useGame.setState({ mode: 'exam' });
    await skipTo('m2');
    const lab = useRun.getState().lab;
    lab.pourWater(1); // a whole kilogram
    expect(lab.state.waterMass).toBeCloseTo(lab.waterMassForGap(0), 9);
    expect(lab.rimGap()).toBeCloseTo(0, 9);
    STAGES.m2.autoFill?.(); // weighs without pouring more (the can is already above the gap)
    await nextStage();
    expect(useGame.getState().mistakes.map((m) => m.tag)).toContain('overfill');
  });

  it('a boil-over before the steam goes in still counts', async () => {
    startAttempt(4);
    await skipTo('cool');
    const lab = useRun.getState().lab;
    lab.setFlame('high');
    for (let i = 0; i < 600 && !lab.boilingOver; i++) advanceSim(1);
    advanceSim(2);
    expect(lab.state.log.steamStartT).toBeNull();
    expect(lab.mistakes()).toContain('boil_over');
  });

  it('practice: a wrong entry corrected at once is not listed as a mistake', async () => {
    startAttempt(9);
    useGame.setState({ mode: 'practice' });
    await skipTo('room');
    const truth = readThermometer(SPEC, useRun.getState().lab.state.thermo);
    expect(submitReading({ kind: 'thermo', purpose: 'room' }, truth + 3).retry).toBe(true);
    expect(submitReading({ kind: 'thermo', purpose: 'room' }, truth).ok).toBe(true);
    await nextStage();
    expect(useGame.getState().mistakes.map((m) => m.tag)).not.toContain('reading_error');
  });
});
