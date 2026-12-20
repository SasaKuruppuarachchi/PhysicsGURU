import { describe, expect, it } from 'vitest';
import { nextStage, skipTo, startAttempt } from '../../src/experiments/exp33/flow';
import { useRun } from '../../src/experiments/exp33/run';
import { useGame } from '../../src/experiments/exp33/game';
import { CONFIG } from '../../src/experiments/exp33/content';
import { SHEET_WIRES, wiringProblem } from '../../src/experiments/exp33/wiring';
import { chooseLeftGap } from '../../src/experiments/exp33/stages/s1Setup';
import { checkCircuit, tapTerminal } from '../../src/experiments/exp33/stages/sWire';
import {
  tapHere,
  wireDown,
  wireMove,
  wireUp,
  setK1,
  setK2,
} from '../../src/experiments/exp33/actions';
import { advanceSim, resetWatch } from '../../src/experiments/exp33/driver';
import { isAttemptRecord } from '../../src/storage/attempt';
import { exp33Translator } from '../../src/experiments/exp33/i18n';
import en from '../../src/experiments/exp33/locales/en.json';
import si from '../../src/experiments/exp33/locales/si.json';

describe('exp33 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record,
  // six points between 30 and 70 cm, full marks in every category but the graph (the handles
  // snap to graph-paper squares: ≥ 0.9 there), R within ±4 % of the hidden R (the end
  // corrections bias it, as in bridge.accuracy.test.ts) and the end-corrected R within ±1 %.
  it('reaches results with six points, R within ±4 % for 20 seeds', async () => {
    for (let seed = 1; seed <= 20; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp33');
      expect(
        rec.mistakes.map((m) => m.tag),
        `seed ${seed}`,
      ).toEqual([]);
      expect(rec.readings.trials).toHaveLength(CONFIG.trials);
      const Rps = rec.readings.trials.map((t) => t.Rp);
      expect(new Set(Rps).size, `seed ${seed} R′ ${Rps}`).toBe(CONFIG.trials);
      for (const t of rec.readings.trials) {
        expect(t.l!.balance).toBeGreaterThan(30);
        expect(t.l!.balance).toBeLessThan(70);
      }
      for (const c of CONFIG.categories)
        expect(rec.scores[c], `${seed} ${c}`).toBeGreaterThanOrEqual(c === 'graph' ? 0.9 : 1);
      expect(Math.abs(rec.calc.R! / rec.hidden.R - 1), `seed ${seed} R`).toBeLessThanOrEqual(0.04);
      expect(Math.abs(rec.hidden.endCorrectedR! / rec.hidden.R - 1)).toBeLessThanOrEqual(0.01);
      expect(rec.calc.dR!).toBeGreaterThan(0);
      expect(JSON.stringify(rec).length).toBeLessThan(16_000);
    }
  }, 180_000);
});

describe('exp33 set-up and wiring', () => {
  it('the coil in the left gap is refused with swapped_gaps', () => {
    startAttempt(3);
    expect(chooseLeftGap('coil')).toBe(false);
    expect(useGame.getState().mistakes.map((m) => m.tag)).toContain('swapped_gaps');
    expect(chooseLeftGap('box')).toBe(true);
    expect(useRun.getState().placed.coil).toBe(true);
  });

  it('accepts the sheet circuit and its equivalents, and names a missing wire', async () => {
    expect(wiringProblem(SHEET_WIRES)).toBeNull();
    // k₂ on the + side, galvanometer and protective resistor swapped round
    const other = [
      { a: 'cell.+', b: 'k2.b' },
      { a: 'k2.a', b: 'bridge.A' },
      { a: 'cell.-', b: 'bridge.B' },
      { a: 'bridge.O', b: 'prot.b' },
      { a: 'prot.a', b: 'galvo.b' },
      { a: 'galvo.a', b: 'jockey' },
    ];
    expect(wiringProblem(other)).toBeNull();
    expect(wiringProblem(SHEET_WIRES.slice(1))).toMatchObject({ kind: 'missing' });

    startAttempt(4);
    await skipTo('wire');
    // tap two terminals to make a wire; a wrong first check is a wiring_error
    tapTerminal('cell.+');
    tapTerminal('bridge.A');
    expect(useRun.getState().wires).toEqual([{ a: 'cell.+', b: 'bridge.A' }]);
    checkCircuit();
    expect(useGame.getState().feedback?.key).toBe('wire.missing');
    expect(useGame.getState().mistakes.map((m) => m.tag)).toContain('wiring_error');
    for (const w of SHEET_WIRES.slice(1)) {
      tapTerminal(w.a as never);
      tapTerminal(w.b as never);
    }
    checkCircuit();
    expect(useGame.getState().feedback?.key).toBe('wire.ok');
    await nextStage();
    expect(useGame.getState().stage).toBe('setR');
  });

  it('a short across the cell is said at once', async () => {
    startAttempt(5);
    await skipTo('wire');
    tapTerminal('cell.+');
    tapTerminal('cell.-');
    expect(useGame.getState().feedback?.key).toBe('wire.short');
  });
});

describe('exp33 balancing by hand', () => {
  it('dragging, slamming and leaving k₂ closed are tagged as they happen', async () => {
    startAttempt(6);
    await skipTo('balance');
    useGame.setState({ mode: 'practice' });
    const lab = useRun.getState().lab;
    // k₁ closed right after the new R′, far from balance: no protection and a slam
    setK2(true);
    setK1(true);
    lab.setBoxTo(0.1);
    wireDown(95);
    advanceSim(1);
    wireUp();
    advanceSim(1);
    const tags = () => useGame.getState().mistakes.map((m) => m.tag);
    expect(tags()).toEqual(expect.arrayContaining(['no_protection', 'galvo_slam']));
    // slide the finger along the wire while it is down
    wireDown(40);
    for (let x = 40; x <= 45; x += 0.5) wireMove(x);
    wireUp();
    advanceSim(1);
    expect(tags()).toContain('jockey_dragged');
    advanceSim(130);
    expect(tags()).toContain('cell_left_on');
    // Next waits for l, and in practice k₂ must be opened first
    expect(useGame.getState().notice).not.toBeNull();
  });

  it('the k₂ notice comes while k₂ is closed, and not again once it is open', async () => {
    startAttempt(8);
    await skipTo('balance');
    const lab = useRun.getState().lab;
    lab.setK2(true);
    advanceSim(130);
    const cell = () => useGame.getState().notice?.lines[0]?.key === 'balance.cellNotice';
    expect(cell()).toBe(true);
    lab.setK2(false);
    useGame.setState({ notice: null });
    resetWatch();
    advanceSim(5);
    expect(cell()).toBe(false);
  });

  it('a tap lifts the jockey by itself', async () => {
    startAttempt(7);
    await skipTo('balance');
    const lab = useRun.getState().lab;
    tapHere();
    expect(lab.state.pressed).toBe(true);
  });
});

describe('exp33 locales', () => {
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
    const t = exp33Translator('sien');
    expect(t('trial.note', { n: 2, total: 6 })).toBe('Point 2/6');
    expect(t('jockey.tap')).toBe('Tap');
    expect(t('stage.balance.instr')).toBe(exp33Translator('si')('stage.balance.instr'));
  });
});
