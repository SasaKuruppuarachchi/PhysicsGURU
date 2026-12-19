import { describe, expect, it } from 'vitest';
import { nextStage, skipTo, startAttempt } from '../../src/experiments/exp28/flow';
import { STAGES } from '../../src/experiments/exp28/stages';
import { autoWeigh } from '../../src/experiments/exp28/stages/weigh';
import { useRun } from '../../src/experiments/exp28/run';
import { advanceSim, checkMelted, checkNearTheta1 } from '../../src/experiments/exp28/driver';
import { theta1Target } from '../../src/experiments/exp28/targets';
import { thermoTemp } from '../../src/experiments/exp28/truth';
import { useGame } from '../../src/experiments/exp28/game';
import { CONFIG } from '../../src/experiments/exp28/content';
import { isAttemptRecord } from '../../src/storage/attempt';
import { exp28Translator } from '../../src/experiments/exp28/i18n';
import en from '../../src/experiments/exp28/locales/en.json';
import si from '../../src/experiments/exp28/locales/si.json';

describe('exp28 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record,
  // all four trials filled, full marks in every category, and the mean L within ±5 % of the
  // hidden true value (the sim-only test allows ±5 % per trial).
  it('reaches results through four trials with L within ±5 % for 20 seeds', async () => {
    for (let seed = 1; seed <= 20; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp28');
      expect(
        rec.mistakes.map((m) => m.tag),
        `seed ${seed}`,
      ).toEqual([]);
      expect(rec.readings.trials).toHaveLength(CONFIG.trials);
      for (const t of rec.readings.trials) {
        expect(t.m2 && t.m3 && t.theta1 && t.theta2, `seed ${seed}`).toBeTruthy();
        expect(t.pieces).toBeGreaterThanOrEqual(4);
      }
      for (const c of CONFIG.categories) expect(rec.scores[c], `${seed} ${c}`).toBe(1);
      expect(rec.calc.Ls).toHaveLength(CONFIG.trials);
      const err = (rec.calc.L! - rec.hidden.trueL) / rec.hidden.trueL;
      expect(Math.abs(err), `seed ${seed}`).toBeLessThan(0.05);
      expect(rec.calc.dL!).toBeGreaterThan(0);
      expect(JSON.stringify(rec).length).toBeLessThan(16_000);
    }
  }, 120_000);
});

describe('exp28 locales', () => {
  it('si has every en key, drafted for review, with the same placeholders', () => {
    const s = si as Record<string, { text: string; _review?: boolean }>;
    for (const [k, v] of Object.entries(en)) {
      expect(s[k], k).toBeDefined();
      expect(s[k]!._review, k).toBe(true);
      const ph = (x: string) => (x.match(/{{\w+}}/g) ?? []).sort();
      expect(ph(s[k]!.text), k).toEqual(ph(v));
    }
  });
  it('sien keeps the teaching in Sinhala and the trial label short', () => {
    const t = exp28Translator('sien');
    expect(t('trial.note', { n: 2, total: 4 })).toBe('Trial 2/4');
    expect(t('stage.ice.title')).toBe(exp28Translator('si')('stage.ice.title'));
  });
});

describe('exp28 trials: notice between trials, the offer to stop after two', () => {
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
    expect(g.notice?.progress).toEqual({ done: 1, total: 4 });
  });

  it('stopping after trial 2 goes to the calculation with two trials and full marks', async () => {
    startAttempt(5);
    await skipTo('m3');
    await skipTo('m2'); // trial 2 (skipTo goes past m3 of trial 1)
    await skipTo('m3');
    expect(useGame.getState().readings.trials).toHaveLength(2);
    autoWeigh('m3');
    const leaving = nextStage();
    await Promise.resolve();
    const c = useGame.getState().confirm!;
    expect(c.key).toBe('trial.stopAsk');
    expect(c.choice).toEqual({ yesKey: 'trial.doRest', noKey: 'trial.stop' });
    expect(c.vars).toEqual({ n: 2, from: 3, to: 4 });
    c.resolve(false);
    useGame.setState({ confirm: null });
    await leaving;
    const g = useGame.getState();
    expect(g.stage).toBe('calc');
    expect(g.procedure).toMatchObject({ trials: 2, trialsChoice: 'stop' });
    expect(g.notice?.lines[1]?.key).toBe('trial.toCalc');
    await skipTo('results');
    const rec = useGame.getState().record!;
    expect(rec.readings.trials).toHaveLength(2);
    expect(rec.calc.Ls).toHaveLength(2);
    expect(rec.mistakes).toEqual([]);
    for (const c of CONFIG.categories) expect(rec.scores[c], c).toBe(1);
  });

  it('choosing to go on does all four trials and is not asked again', async () => {
    startAttempt(6);
    await skipTo('m3');
    await skipTo('m2');
    await skipTo('m3');
    autoWeigh('m3');
    const leaving = nextStage();
    await Promise.resolve();
    useGame.getState().confirm!.resolve(true);
    useGame.setState({ confirm: null });
    await leaving;
    expect(useGame.getState().stage).toBe('m2');
    expect(useGame.getState().readings.trials).toHaveLength(3);
    await skipTo('results');
    expect(useGame.getState().record!.readings.trials).toHaveLength(4);
    expect(useGame.getState().record!.procedure.trialsChoice).toBe('all');
  });
});

describe('exp28 ice: time back to 1× once the ice has melted', () => {
  it('fast-forward stops and the student is told; at 1× only the melt is told', async () => {
    for (const speed of [30, 1] as const) {
      startAttempt(4);
      await skipTo('ice');
      const lab = useRun.getState().lab;
      lab.addPiece({ blotted: true, releaseHeight: 0 });
      checkMelted(); // sees the piece
      useRun.setState({ speed });
      useGame.setState({ notice: null });
      for (let i = 0; i < 600 && lab.state.pieces.length > 0; i++) {
        lab.stir();
        lab.advance(1);
      }
      expect(lab.state.pieces).toHaveLength(0);
      checkMelted();
      expect(useRun.getState().speed).toBe(1);
      const keys = useGame.getState().notice?.lines.map((l) => l.key);
      expect(keys).toEqual(
        speed === 1 ? ['ice.meltedNotice'] : ['ice.meltedNotice', 'ice.speedBack'],
      );
    }
  });
});

describe('exp28 fast-forward (teen tester round 1, playbook T3/T4)', () => {
  it('stirs by itself while time runs fast with the thermometer in the water', async () => {
    startAttempt(4);
    await skipTo('ice');
    const lab = useRun.getState().lab;
    useRun.setState({ speed: 30, stirUntil: -1, thermoIn: true });
    lab.addPiece({ blotted: true, releaseHeight: 0 });
    advanceSim(120);
    expect(lab.state.log.floatingSeconds).toBe(0);
    expect(lab.state.t - lab.state.lastStirT).toBeLessThanOrEqual(CONFIG.strokeEvery + 0.01);
  });

  it('drops back to 1× just before the θ₁ target, and says so', async () => {
    startAttempt(4);
    await skipTo('theta1');
    useRun.setState({ speed: 60 });
    useGame.setState({ notice: null });
    const target = theta1Target()!;
    const run = () => useRun.getState();
    for (let i = 0; i < 7200 && run().speed !== 1; i++) {
      advanceSim(1);
      checkNearTheta1();
    }
    expect(run().speed).toBe(1);
    const now = thermoTemp(run().lab, run().thermoIn);
    expect(now - target).toBeLessThanOrEqual(CONFIG.nearTarget);
    expect(now - target).toBeGreaterThan(CONFIG.nearTarget - 0.3);
    expect(useGame.getState().notice?.lines[0]?.key).toBe('theta1.nearNotice');
  });
});
