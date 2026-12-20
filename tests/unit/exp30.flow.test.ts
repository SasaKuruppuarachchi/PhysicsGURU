import { describe, expect, it } from 'vitest';
import { nextStage, skipTo, startAttempt } from '../../src/experiments/exp30/flow';
import { STAGES } from '../../src/experiments/exp30/stages';
import { useRun } from '../../src/experiments/exp30/run';
import { useGame } from '../../src/experiments/exp30/game';
import { CONFIG } from '../../src/experiments/exp30/content';
import { submitReading } from '../../src/experiments/exp30/readings';
import { trueReading } from '../../src/experiments/exp30/truth';
import { driveFrame, watchWall } from '../../src/experiments/exp30/driver';
import { isAttemptRecord } from '../../src/storage/attempt';
import { exp30Translator } from '../../src/experiments/exp30/i18n';
import en from '../../src/experiments/exp30/locales/en.json';
import si from '../../src/experiments/exp30/locales/si.json';

describe('exp30 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record,
  // all four trials filled, full marks in every category, the dew point T within ±0.5 °C of
  // the hidden one and R_H within ±3 percentage points of the true R_H at the room
  // temperature θ stands for (the sim test allows ±0.4 °C on T; θ is read to 0.5 °C).
  it('reaches results through four trials, T within ±0.5 °C and R_H within ±3 for 20 seeds', async () => {
    for (let seed = 1; seed <= 20; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp30');
      expect(
        rec.mistakes.map((m) => m.tag),
        `seed ${seed}`,
      ).toEqual([]);
      expect(rec.readings.trials).toHaveLength(CONFIG.trials);
      for (const t of rec.readings.trials) {
        expect(t.T1 && t.T2, `seed ${seed}`).toBeTruthy();
        expect(t.pieces).toBeGreaterThanOrEqual(1);
        expect(t.T1!.value).toBeGreaterThanOrEqual(t.T2!.value);
      }
      for (const c of CONFIG.categories) expect(rec.scores[c], `${seed} ${c}`).toBe(1);
      expect(Math.abs(rec.calc.T! - rec.hidden.dewPoint), `seed ${seed} T`).toBeLessThanOrEqual(
        0.5,
      );
      expect(Math.abs(rec.calc.RH! - rec.hidden.trueRH!), `seed ${seed} RH`).toBeLessThanOrEqual(3);
      expect(rec.calc.dRH!).toBeGreaterThan(0);
      expect(rec.procedure).toMatchObject({ fanOff: true, screen: true, reference: true });
      expect(JSON.stringify(rec).length).toBeLessThan(16_000);
    }
  }, 180_000);
});

describe('exp30 locales', () => {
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
    const t = exp30Translator('sien');
    expect(t('trial.note', { n: 2, total: 4 })).toBe('Trial 2/4');
    expect(t('fan.off')).toBe('Fan: off');
    expect(t('stage.cool.title')).toBe(exp30Translator('si')('stage.cool.title'));
  });
});

describe('exp30 trials and procedure checks', () => {
  it('trial 1 → 2 shows the notice; stopping after trial 1 goes to θ₂ with one trial', async () => {
    startAttempt(5);
    await skipTo('warm');
    STAGES.warm.autoFill?.();
    const leaving = nextStage();
    await Promise.resolve();
    const c = useGame.getState().confirm!;
    expect(c.key).toBe('trial.stopAsk');
    expect(c.vars).toEqual({ n: 1, from: 2, to: 4 });
    c.resolve(false);
    useGame.setState({ confirm: null });
    await leaving;
    const g = useGame.getState();
    expect(g.stage).toBe('room2');
    expect(g.procedure).toMatchObject({ trials: 1, trialsChoice: 'stop' });
    expect(g.notice?.lines.map((l) => l.key)).toEqual(['trial.done', 'trial.toRoom']);
    await skipTo('results');
    const rec = useGame.getState().record!;
    expect(rec.readings.trials).toHaveLength(1);
    expect(rec.mistakes).toEqual([]);
    for (const k of CONFIG.categories) expect(rec.scores[k], k).toBe(1);
  });

  it('going on: "Trial 1 done · Starting trial 2", back in the cool stage', async () => {
    startAttempt(6);
    await skipTo('warm');
    STAGES.warm.autoFill?.();
    const leaving = nextStage();
    await Promise.resolve();
    useGame.getState().confirm!.resolve(true);
    useGame.setState({ confirm: null });
    await leaving;
    const g = useGame.getState();
    expect(g.stage).toBe('cool');
    expect(g.readings.trials).toHaveLength(2);
    expect(g.notice?.lines.map((l) => [l.key, l.vars?.n])).toEqual([
      ['trial.done', 1],
      ['trial.starting', 2],
    ]);
  });

  it('practice: T₂ read while the wall is still shiny is not kept, and is noted', async () => {
    startAttempt(7);
    await skipTo('cool');
    const run = useRun.getState();
    const r = submitReading({ kind: 'thermo', purpose: 'T2' }, trueReading(run.lab, true));
    expect(r.rejected).toBe(true);
    expect(useGame.getState().feedback?.key).toBe('cool.notYet');
    expect(useGame.getState().readings.trials[0]!.T2).toBeNull();
    expect(useGame.getState().mistakes.map((m) => m.tag)).toContain('film_not_yet');
  });

  it('breath on the wall without the glass sheet is not dew', async () => {
    startAttempt(8);
    await skipTo('room1');
    useRun.getState().lab.setScreen(false);
    await skipTo('cool');
    const lab = useRun.getState().lab;
    lab.breathe();
    const r = submitReading({ kind: 'thermo', purpose: 'T2' }, trueReading(lab, true));
    expect(r.rejected).toBe(true);
    expect(useGame.getState().feedback?.key).toBe('cool.breathFog');
  });

  it('leaving the fan on is a procedure mistake', async () => {
    startAttempt(9);
    await skipTo('room1');
    useRun.getState().lab.setFan(true);
    await skipTo('results');
    const rec = useGame.getState().record!;
    expect(rec.mistakes.map((m) => m.tag)).toContain('fan_on');
    expect(rec.scores.procedure).toBeLessThan(1);
    expect(rec.procedure.fanOff).toBe(true); // switched off in set-up, on again later
  });

  it('fast-forward stops once when dew starts to form, and once when it is nearly gone', async () => {
    startAttempt(4);
    await skipTo('cool');
    const lab = useRun.getState().lab;
    useRun.setState({ speed: 30 });
    useGame.setState({ notice: null });
    for (let i = 0; i < 7200 && useRun.getState().speed !== 1; i++) {
      if (lab.state.pieces.length === 0) lab.addPiece();
      lab.stir();
      lab.advance(1);
      watchWall();
    }
    expect(useRun.getState().speed).toBe(1);
    // before the film is visible: the student still has to see it and read T₂
    expect(lab.filmVisible).toBe(false);
    expect(useGame.getState().notice?.lines.map((l) => l.key)).toEqual([
      'cool.slowNotice',
      'cool.speedBack',
    ]);
    // once per stage: fast again, no second stop
    useRun.setState({ speed: 30 });
    for (let i = 0; i < 60; i++) {
      lab.stir();
      lab.advance(1);
      watchWall();
    }
    expect(useRun.getState().speed).toBe(30);
    // the melt of a piece no longer stops time
    expect(useGame.getState().notice?.lines[0]?.key).toBe('cool.slowNotice');
  });

  it('auto ice adds the next piece by itself once the last has melted', async () => {
    startAttempt(5);
    await skipTo('cool');
    const lab = useRun.getState().lab;
    lab.addPiece();
    useRun.setState({ autoIce: true });
    for (let i = 0; i < 900 && lab.state.pieces.length > 0; i++) {
      lab.stir();
      lab.advance(1);
    }
    expect(lab.state.pieces).toHaveLength(0);
    driveFrame(0.016, { v: 0 });
    expect(useRun.getState().piece).not.toBeNull();
  });
});
