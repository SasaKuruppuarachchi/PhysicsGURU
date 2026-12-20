import { describe, expect, it } from 'vitest';
import { nextStage, skipTo, startAttempt } from '../../src/experiments/exp25/flow';
import { useRun } from '../../src/experiments/exp25/run';
import { currentTrial, useGame } from '../../src/experiments/exp25/game';
import { CONFIG, PLAN } from '../../src/experiments/exp25/content';
import { chooseDepth } from '../../src/experiments/exp25/stages/s1Setup';
import { moveLimb, setFlame, setStir } from '../../src/experiments/exp25/actions';
import { advanceSim } from '../../src/experiments/exp25/driver';
import { mReading, submitLevel, thermoReading } from '../../src/experiments/exp25/readings';
import { isAttemptRecord } from '../../src/storage/attempt';
import { IDEAL_GAMMA } from '../../src/sim/gasParams';
import { exp25Translator } from '../../src/experiments/exp25/i18n';
import en from '../../src/experiments/exp25/locales/en.json';
import si from '../../src/experiments/exp25/locales/si.json';

describe('exp25 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record, all
  // thirteen planned readings (θR, 30–80 °C up, 80–30 °C down) with θ within the target band and
  // the mercury at P, full marks in every category but the graph (≥ 0.9: the handles snap to
  // graph-paper squares), γV within ±3 % of what this apparatus gives read perfectly in every
  // seed, the apparatus value inside γV ± ΔγV in at least 14 of 20 seeds, γV below the ideal
  // gas's (glass and dead space), and a record under 20 kB.
  it('reaches results with thirteen readings, γV within ±3 % for 20 seeds', async () => {
    let covered = 0;
    let worst = 0;
    let worstIdeal = 0;
    for (let seed = 1; seed <= 20; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp25');
      expect(
        rec.mistakes.map((m) => m.tag),
        `seed ${seed}`,
      ).toEqual([]);
      expect(rec.readings.trials).toHaveLength(CONFIG.trials);
      rec.readings.trials.forEach((t, i) => {
        const target = PLAN[i]!.target;
        if (target !== null)
          expect(Math.abs(t.theta!.value - target), `seed ${seed} #${i} θ`).toBeLessThanOrEqual(
            CONFIG.targetBand,
          );
        expect(Math.abs(t.offMark!), `seed ${seed} #${i} off`).toBeLessThanOrEqual(1);
      });
      for (const c of CONFIG.categories)
        expect(rec.scores[c], `${seed} ${c}`).toBeGreaterThanOrEqual(c === 'graph' ? 0.9 : 1);
      const app = rec.hidden.apparatusGamma;
      const err = Math.abs(rec.calc.gamma! / app - 1);
      worst = Math.max(worst, err);
      worstIdeal = Math.max(worstIdeal, Math.abs(rec.calc.gamma! / IDEAL_GAMMA - 1));
      expect(err, `seed ${seed} γV`).toBeLessThanOrEqual(0.03);
      expect(app).toBeLessThan(IDEAL_GAMMA);
      expect(rec.calc.dGamma!).toBeGreaterThan(0);
      if (Math.abs(rec.calc.gamma! - app) <= rec.calc.dGamma!) covered++;
      expect(JSON.stringify(rec).length).toBeLessThan(20_000);
    }
    console.log(
      `exp25 flow: worst γV error ${(worst * 100).toFixed(2)} % (ideal ${(worstIdeal * 100).toFixed(2)} %), covered ${covered}/20`,
    );
    expect(covered).toBeGreaterThanOrEqual(14);
  }, 900_000);
});

describe('exp25 set-up and the level', () => {
  it('a shallow bulb is refused with wrong_placement', () => {
    startAttempt(3);
    expect(chooseDepth('shallow')).toBe(false);
    expect(useGame.getState().mistakes.map((m) => m.tag)).toContain('wrong_placement');
    expect(chooseDepth('deep')).toBe(true);
    expect(useRun.getState().placed.bulb).toBe(true);
  });

  it('practice refuses M while the mercury in C is off P, and takes it at the mark', async () => {
    startAttempt(4);
    useGame.setState({ mode: 'practice' });
    await skipTo('temp');
    await skipTo('level');
    const lab = useRun.getState().lab;
    moveLimb(-20);
    expect(Math.abs(lab.offMark())).toBeGreaterThan(1);
    const r = submitLevel(mReading(), thermoReading());
    expect(r.refused).toBe('offMark');
    expect(currentTrial().m).toBeNull();
    lab.setLimb(lab.limbForMark());
    const ok = submitLevel(mReading(), thermoReading());
    expect(ok.ok).toBe(true);
    expect(currentTrial().m).not.toBeNull();
    await nextStage();
    expect(useGame.getState().stage).toBe('temp');
  });

  it('the near-target brake gives the speed back when the flame goes to Hold (T21)', async () => {
    startAttempt(6);
    useGame.setState({ mode: 'practice' });
    await skipTo('temp');
    await skipTo('level');
    await nextStage(); // the 30 °C point, heating
    useRun.setState({ speed: 30 });
    setStir(true);
    setFlame('high');
    for (let i = 0; i < 900 && useRun.getState().speed === 30; i++) advanceSim(1, { stir: true });
    expect(useRun.getState().speed).toBe(1);
    setFlame('hold');
    expect(useRun.getState().speed).toBe(30);
  });

  it('heating pushes the mercury in C down below P (raise M)', async () => {
    startAttempt(5);
    await skipTo('temp');
    await skipTo('level');
    await nextStage();
    const lab = useRun.getState().lab;
    setStir(true);
    setFlame('high');
    advanceSim(300, { stir: true });
    expect(lab.offMark()).toBeLessThan(-3);
  });
});

describe('exp25 locales', () => {
  it('si has every en key with the same placeholders', () => {
    const s = si as Record<string, { text: string; _review?: boolean }>;
    for (const [k, v] of Object.entries(en)) {
      expect(s[k], k).toBeDefined();
      const ph = (x: string) => (x.match(/{{\w+}}/g) ?? []).sort();
      expect(ph(s[k]!.text), k).toEqual(ph(v));
    }
  });
  it('sien keeps the teaching in Sinhala and the app words in English', () => {
    const t = exp25Translator('sien');
    expect(t('flame.hold')).toBe('Hold');
    expect(t('level.read')).toBe('Read M and θ');
    expect(t('stage.temp.instr')).toBe(exp25Translator('si')('stage.temp.instr'));
  });
});
