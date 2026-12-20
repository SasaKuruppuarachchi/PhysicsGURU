import { describe, expect, it } from 'vitest';
import { nextStage, skipTo, startAttempt } from '../../src/experiments/exp27/flow';
import { advanceSim, advanceToMark } from '../../src/experiments/exp27/driver';
import { acceptPartner, runDone, submitReading } from '../../src/experiments/exp27/readings';
import { formatClock } from '../../src/ui/controls';
import { trueReading } from '../../src/experiments/exp27/truth';
import { useGame } from '../../src/experiments/exp27/game';
import { useRun } from '../../src/experiments/exp27/run';
import { CONFIG } from '../../src/experiments/exp27/content';
import { startStopwatch } from '../../src/experiments/exp27/stages/sCool';
import { setTangent } from '../../src/experiments/exp27/stages/sGraph';
import { curveGradient } from '../../src/experiments/exp27/analysis';
import { useSettings } from '../../src/app/settings';
import { isAttemptRecord } from '../../src/storage/attempt';
import { exp27Translator } from '../../src/experiments/exp27/i18n';
import en from '../../src/experiments/exp27/locales/en.json';
import si from '../../src/experiments/exp27/locales/si.json';

describe('exp27 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record,
  // full marks in every category, all eight tangents, and the mean s_l within ±4 % of the hidden
  // true value; the mean |error| over the 20 seeds is under 2 %.
  it('reaches the results with s_l within ±4 % for 20 seeds', async () => {
    const errs: number[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp27');
      expect(
        rec.mistakes.map((m) => m.tag),
        `seed ${seed}`,
      ).toEqual([]);
      for (const c of CONFIG.categories) expect(rec.scores[c], `${seed} ${c}`).toBe(1);
      expect(rec.graph.tangents).toHaveLength(CONFIG.thetas.length);
      for (const tg of rec.graph.tangents) expect(tg.w !== null && tg.l !== null).toBe(true);
      // the water run reaches 35 °C from above the first tangent's range
      const w = rec.readings.water.readings;
      expect(w[0]!.value).toBeGreaterThan(CONFIG.thetas[0]! + CONFIG.halfRange);
      expect(w.at(-1)!.value).toBeLessThan(CONFIG.stopAt + 0.5);
      const err = (rec.calc.S! - rec.hidden.liquidS) / rec.hidden.liquidS;
      errs.push(Math.abs(err));
      expect(Math.abs(err), `seed ${seed}`).toBeLessThan(0.04);
      expect(rec.calc.dS!).toBeGreaterThan(0);
      expect(JSON.stringify(rec).length).toBeLessThan(24_000);
    }
    expect(errs.reduce((a, b) => a + b, 0) / errs.length).toBeLessThan(0.02);
  }, 180_000);
});

describe('exp27 procedure checks', () => {
  it('practice refuses to start the stopwatch before the lid, stirring and fan', async () => {
    useSettings.setState({ mode: 'practice' });
    startAttempt(3);
    await skipTo('water');
    const lab = useRun.getState().lab;
    expect(startStopwatch('water')).toBe(false); // nothing poured
    lab.pour('water', lab.hidden.markDepth);
    expect(startStopwatch('water')).toBe(false);
    expect(useGame.getState().feedback?.key).toBe('cool.lidFirst');
    lab.setLid(true);
    expect(startStopwatch('water')).toBe(false);
    expect(useGame.getState().feedback?.key).toBe('cool.stirFirst');
    lab.setStirring(true);
    expect(startStopwatch('water')).toBe(false);
    expect(useGame.getState().feedback?.key).toBe('cool.fanFirst');
    lab.setFan(CONFIG.fanSpeed);
    expect(startStopwatch('water')).toBe(true);
    expect(useGame.getState().mistakes).toEqual([]);
  });

  it('a different fan speed for the liquid is a fan_changed mistake (exam)', async () => {
    useSettings.setState({ mode: 'exam' });
    startAttempt(4);
    await skipTo('liquid');
    const lab = useRun.getState().lab;
    lab.pour('liquid', lab.hidden.markDepth);
    lab.setLid(true);
    lab.setStirring(true);
    lab.setFan(3);
    expect(startStopwatch('liquid')).toBe(true);
    for (let i = 0; i < 400 && !runDone('liquid'); i++) {
      if (!advanceToMark(60)) break;
      submitReading({ kind: 'thermo', purpose: 'liquid' }, trueReading(lab, true));
    }
    await nextStage();
    await skipTo('results');
    const tags = useGame.getState().record!.mistakes.map((m) => m.tag);
    expect(tags).toContain('fan_changed');
    useSettings.setState({ mode: 'practice' });
  });

  it('a tangent far off the curve is refused in practice and a mistake in an exam', async () => {
    for (const mode of ['practice', 'exam'] as const) {
      useSettings.setState({ mode });
      startAttempt(6);
      await skipTo('graph');
      const theta = CONFIG.thetas[0]!;
      const c = curveGradient('water', theta)!;
      const ok = setTangent({ i: 0, kind: 'water', theta }, c.slope * 1.4);
      expect(ok).toBe(mode === 'exam');
      const tags = useGame.getState().mistakes.map((m) => m.tag);
      expect(tags.includes('tangent_off')).toBe(mode === 'exam');
    }
    useSettings.setState({ mode: 'practice' });
  });
});

describe('exp27 locales', () => {
  it('si has every en key, drafted for review, with the same placeholders', () => {
    const s = si as Record<string, { text: string; _review?: boolean }>;
    expect(Object.keys(s).sort()).toEqual(Object.keys(en).sort());
    for (const [k, v] of Object.entries(en)) {
      expect(s[k]!._review, k).toBe(true);
      const ph = (x: string) => (x.match(/{{\w+}}/g) ?? []).sort();
      expect(ph(s[k]!.text), k).toEqual(ph(v));
    }
  });
  it('sien keeps the teaching in Sinhala', () => {
    const t = exp27Translator('sien');
    expect(t('stage.water.instr')).toBe(exp27Translator('si')('stage.water.instr'));
    expect(t('cool.on')).toBe('On');
  });
});

describe('exp27 teen tester round 9', () => {
  it('a "yes" to the partner while the clock waits at a mark reads it and goes on', async () => {
    useSettings.setState({ mode: 'practice' });
    startAttempt(7);
    await skipTo('water');
    const lab = useRun.getState().lab;
    lab.pour('water', lab.hidden.markDepth);
    lab.setLid(true);
    lab.setStirring(true);
    lab.setFan(CONFIG.fanSpeed);
    expect(startStopwatch('water')).toBe(true);
    for (let i = 0; i < CONFIG.handReadings; i++) {
      expect(advanceToMark(60)).toBe(true);
      submitReading({ kind: 'thermo', purpose: 'water' }, trueReading(lab, true));
    }
    // the next mark comes before the student answers the offer
    expect(advanceToMark(60)).toBe(true);
    expect(useRun.getState().atMark).toBe(true);
    acceptPartner('water');
    const g = useGame.getState().readings.water;
    expect(g.readings).toHaveLength(CONFIG.handReadings + 1);
    expect(g.partnerFrom).toBe(CONFIG.handReadings);
    expect(useRun.getState()).toMatchObject({ atMark: false, running: true, partner: true });
    // and the run carries on to the end on its own
    advanceSim(3600);
    expect(runDone('water')).toBe(true);
  });

  it('the stopwatch never shows 60 seconds', () => {
    expect(formatClock(179.96)).toBe('03:00.0');
    expect(formatClock(179.94)).toBe('02:59.9');
  });
});
