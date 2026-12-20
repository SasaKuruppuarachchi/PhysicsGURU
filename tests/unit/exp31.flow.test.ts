import { describe, expect, it } from 'vitest';
import { nextStage, skipTo, startAttempt } from '../../src/experiments/exp31/flow';
import { STAGES } from '../../src/experiments/exp31/stages';
import { useRun } from '../../src/experiments/exp31/run';
import { advanceSim } from '../../src/experiments/exp31/driver';
import { useGame } from '../../src/experiments/exp31/game';
import { CONFIG } from '../../src/experiments/exp31/content';
import { placeItem } from '../../src/experiments/exp31/stages/s1Setup';
import { startCollecting } from '../../src/experiments/exp31/stages/sHeat';
import { SEARLE_PARAMS } from '../../src/sim/searleParams';
import { isAttemptRecord } from '../../src/storage/attempt';
import { exp31Translator } from '../../src/experiments/exp31/i18n';
import en from '../../src/experiments/exp31/locales/en.json';
import si from '../../src/experiments/exp31/locales/si.json';

describe('exp31 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record,
  // all four occasions filled at heads inside 2 cm – 3 cm, full marks in every category, and the
  // mean k within ±5 % of the hidden true value (the sim-only test holds the careful procedure
  // to −4.2 % … +0.8 %).
  it('reaches results through four occasions with k within ±5 % for 8 seeds', async () => {
    for (let seed = 1; seed <= 8; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp31');
      expect(
        rec.mistakes.map((m) => m.tag),
        `seed ${seed}`,
      ).toEqual([]);
      expect(rec.procedure.mercury).toBe(true);
      expect(rec.readings.trials).toHaveLength(CONFIG.trials);
      const heads = new Set<number>();
      for (const t of rec.readings.trials) {
        expect(
          t.m2 && t.t && t.theta1 && t.theta2 && t.theta3 && t.theta4,
          `seed ${seed}`,
        ).toBeTruthy();
        expect(t.head!).toBeGreaterThanOrEqual(0.02 - 1e-9);
        expect(t.head!).toBeLessThanOrEqual(0.03 + 1e-9);
        heads.add(t.head!);
        // θ₁ > θ₂ along the rod, θ₃ > θ₄ in the water, readable differences
        expect(t.theta1!.value - t.theta2!.value, `seed ${seed}`).toBeGreaterThan(3);
        expect(t.theta3!.value - t.theta4!.value, `seed ${seed}`).toBeGreaterThan(2);
        expect(t.t!.value).toBeGreaterThan(CONFIG.collectS - 1);
      }
      expect(heads.size, `seed ${seed}`).toBe(CONFIG.trials);
      for (const c of CONFIG.categories) expect(rec.scores[c], `${seed} ${c}`).toBe(1);
      expect(rec.calc.ks).toHaveLength(CONFIG.trials);
      const err = (rec.calc.k! - rec.hidden.trueK) / rec.hidden.trueK;
      expect(Math.abs(err), `seed ${seed} err ${err}`).toBeLessThan(0.05);
      expect(rec.calc.dk!).toBeGreaterThan(0);
      expect(JSON.stringify(rec).length).toBeLessThan(16_000);
    }
  }, 600_000);
});

describe('exp31 locales', () => {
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
    const t = exp31Translator('sien');
    expect(t('trial.note', { n: 2, total: 4 })).toBe('Trial 2/4');
    expect(t('collect.start')).toBe('Start collecting');
    expect(t('stage.steady.instr')).toBe(exp31Translator('si')('stage.steady.instr'));
  });
});

describe('exp31 setup: mercury before thermometers 1 and 2 (sheet note 1)', () => {
  it('practice refuses the thermometers without mercury, once tagged', () => {
    startAttempt(3);
    useGame.setState({ mode: 'practice' });
    expect(placeItem('thermo12')).toBe(false);
    expect(placeItem('thermo12')).toBe(false);
    expect(useGame.getState().feedback?.key).toBe('setup.needMercury');
    expect(placeItem('mercury')).toBe(true);
    expect(placeItem('thermo12')).toBe(true);
    expect(useRun.getState().lab.state.mercury).toBe(true);
    expect(useGame.getState().mistakes.map((m) => m.tag)).toEqual(['wrong_placement']);
  });

  it('exam lets it happen: no mercury, k comes out high and the record says why', async () => {
    startAttempt(3);
    useGame.setState({ mode: 'exam' });
    for (const i of ['tank', 'beaker', 'thermo12', 'thermo34'] as const)
      expect(placeItem(i)).toBe(true);
    expect(placeItem('mercury')).toBe(false);
    STAGES.setup.autoFill?.();
    await nextStage();
    await skipTo('results');
    const rec = useGame.getState().record!;
    expect(rec.procedure.mercury).toBe(false);
    expect(rec.mistakes.map((m) => m.tag)).toContain('no_mercury');
    expect(rec.calc.k!).toBeGreaterThan(rec.hidden.trueK * 1.03);
  }, 240_000);
});

describe('exp31 occasions and watches (playbook T3/T4)', () => {
  it('occasion 1 → 2: notice, beaker back under the outlet, the tank at the next head', async () => {
    startAttempt(5);
    await skipTo('m2');
    STAGES.m2.autoFill?.();
    await nextStage();
    const g = useGame.getState();
    expect(g.stage).toBe('steady');
    expect(g.notice?.lines.map((l) => [l.key, l.vars?.n])).toEqual([
      ['trial.done', 1],
      ['trial.starting', 2],
      ['trial.newHead', undefined],
    ]);
    expect(g.notice?.lines[2]!.vars?.h).toBe((CONFIG.heads[1]! * 100).toFixed(1));
    expect(useRun.getState().beakerAt).toBe('outlet');
    expect(useRun.getState().lab.state.head).toBeCloseTo(CONFIG.heads[1]!, 6);
  }, 240_000);

  it('the steady state drops time back to ×1 and says so', async () => {
    startAttempt(6);
    await skipTo('steady');
    useRun.setState({ speed: 60 });
    useGame.setState({ notice: null });
    const run = () => useRun.getState();
    for (let i = 0; i < 4 * 3600 && run().speed !== 1; i++) advanceSim(1);
    expect(run().speed).toBe(1);
    expect(run().lab.steady).toBe(true);
    expect(useGame.getState().notice?.lines[0]?.key).toBe('steady.notice');
  }, 240_000);

  it('collecting: ×1 again at two minutes, and a falling level is tagged', async () => {
    startAttempt(7);
    useGame.setState({ mode: 'practice' });
    await skipTo('collect');
    const lab = useRun.getState().lab;
    lab.setSupply(false);
    startCollecting();
    useRun.setState({ speed: 10 });
    for (let i = 0; i < 400 && useRun.getState().speed !== 1; i++) advanceSim(1);
    expect(useRun.getState().speed).toBe(1);
    expect(lab.elapsed).toBeGreaterThanOrEqual(CONFIG.collectS);
    const l = lab.state.log;
    expect(l.headAtStart! - l.headMin!).toBeGreaterThan(SEARLE_PARAMS.levelFallTag);
    expect(lab.mistakes()).toContain('level_falling');
  }, 240_000);
});

describe('Exp 31: teen tester round 12', () => {
  it('a thermometer read a division off is wrong; a vernier slip says which part', async () => {
    const { thermoReadingOk } = await import('../../src/experiments/exp31/truth');
    const { vernierWhy } = await import('../../src/experiments/exp31/readings');
    expect(thermoReadingOk(95.5, 95.5)).toBe(true);
    expect(thermoReadingOk(96.0, 95.5)).toBe(false);
    expect(vernierWhy(38.3, 39.3)).toBe('vernier.mainOff');
    expect(vernierWhy(39.45, 39.3)).toBe('vernier.divOff');
  });

  it('the speed chosen for the steam carries into waiting for the steady state', async () => {
    startAttempt(4);
    await skipTo('steam');
    STAGES.steam.autoFill?.();
    useRun.setState({ speed: 60 });
    await nextStage();
    expect(useGame.getState().stage).toBe('steady');
    expect(useRun.getState().speed).toBe(60);
  }, 240_000);
});
