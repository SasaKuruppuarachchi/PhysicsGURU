import { beforeEach, describe, expect, it } from 'vitest';
import { LIMITS, pruneToJson, validateReport, type Report } from '../../src/feedback/payload';
import { flush, OUTBOX_KEY, queued, submit } from '../../src/feedback/outbox';
import { handleFeedback, HOURLY_CAP, type D1Like } from '../../functions/api/feedback';

const report = (over: Partial<Report> = {}): Report => ({
  id: 'r-' + Math.random().toString(36).slice(2, 12),
  createdAt: '2026-12-21T10:00:00.000Z',
  kind: 'bug',
  text: 'the reading does not change',
  appVersion: '0.0.1 · abc1234 · 2026-12-21',
  lang: 'sien',
  ua: 'test',
  viewport: '412x860@2.6',
  where: { screen: 'experiment', exp: 'exp26', stage: 'weigh2', step: 4, steps: 9, seed: 7 },
  ...over,
});

describe('feedback: report checks', () => {
  it('accepts a good report and names the first bad field', () => {
    expect(typeof validateReport(report())).toBe('object');
    expect(validateReport(report({ kind: 'spam' as Report['kind'] }))).toBe('kind');
    expect(validateReport(report({ text: ' ' }))).toBe('text');
    expect(validateReport(report({ text: 'x'.repeat(LIMITS.text + 1) }))).toBe('text');
    expect(validateReport(report({ id: 'a b' }))).toBe('id');
    expect(validateReport({ ...report(), where: { screen: 'home', step: 'x' } })).toBe(
      'where.step',
    );
    expect(validateReport(null)).toBe('not an object');
  });

  it('prunes state to plain JSON under the limit', () => {
    const cyc: Record<string, unknown> = {
      a: 1,
      fn: () => 1,
      big: Array.from({ length: 5000 }, (_, i) => i),
    };
    cyc.self = cyc;
    const json = pruneToJson({ game: cyc, nan: NaN, typed: new Float32Array(4) }, 2000)!;
    expect(json.length).toBeLessThanOrEqual(2000);
    const back = JSON.parse(json);
    expect(back.game.a).toBe(1);
    expect(back.game.fn).toBeUndefined();
    expect(back.game.self).toBe('[shared]');
    expect(back.game.big[0]).toBe(0);
    expect(back.game.big.at(-1)).toBe(4999);
    expect(back.nan).toBe('NaN');
    expect(pruneToJson('x'.repeat(100), 10)).toBeUndefined();
  });
});

// a tiny localStorage for the node test environment
const mem = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  },
});

describe('feedback: outbox', () => {
  beforeEach(() => mem.clear());
  const ok = async () => ({ status: 201 });
  const offline = async (): Promise<{ status: number }> => {
    throw new Error('offline');
  };

  it('sends at once when online', async () => {
    expect(await submit(report(), ok)).toBe('sent');
    expect(queued()).toBe(0);
    expect(mem.has(OUTBOX_KEY)).toBe(false);
  });

  it('keeps reports while offline or with no server, and sends them later in order', async () => {
    expect(await submit(report({ text: 'first' }), offline)).toBe('queued');
    expect(await submit(report({ text: 'second' }), async () => ({ status: 404 }))).toBe('queued');
    expect(queued()).toBe(2);
    const sent: string[] = [];
    expect(
      await flush(async (_u, init) => {
        sent.push(JSON.parse(init.body as string).text);
        return { status: 201 };
      }),
    ).toBe(0);
    expect(sent).toEqual(['first', 'second']);
  });

  it('drops a report the server refuses for good, keeps one it is too busy for', async () => {
    expect(await submit(report(), async () => ({ status: 400 }))).toBe('sent');
    expect(queued()).toBe(0);
    expect(await submit(report(), async () => ({ status: 429 }))).toBe('queued');
    expect(queued()).toBe(1);
  });

  it('flushes again after an empty flush (no stuck "already sending")', async () => {
    expect(await flush(ok)).toBe(0);
    expect(await submit(report(), ok)).toBe('sent');
  });
});

/** In-memory stand-in for the D1 calls the function makes. */
function fakeD1() {
  const rows = new Map<string, unknown[]>();
  const db: D1Like & { rows: typeof rows; count: number } = {
    rows,
    count: 0,
    prepare: (sql: string) => ({
      bind: (...v: unknown[]) => ({
        run: async () => {
          if (!rows.has(v[0] as string)) rows.set(v[0] as string, v);
        },
        first: async <T>() => (sql.includes('COUNT') ? ({ n: db.count } as T) : null),
      }),
    }),
  };
  return db;
}

const post = (body: string, type = 'application/json') =>
  new Request('https://x/api/feedback', {
    method: 'POST',
    headers: { 'content-type': type },
    body,
  });

describe('feedback: Pages Function', () => {
  it('stores a report once, even when it is sent twice', async () => {
    const db = fakeD1();
    const r = report();
    expect((await handleFeedback(post(JSON.stringify(r)), { FEEDBACK_DB: db })).status).toBe(201);
    expect((await handleFeedback(post(JSON.stringify(r)), { FEEDBACK_DB: db })).status).toBe(201);
    expect(db.rows.size).toBe(1);
    const row = db.rows.get(r.id)!;
    expect(row[9]).toBe('exp26');
    expect(row[10]).toBe('weigh2');
  });

  it('refuses bad, oversized, non-JSON reports and a flood', async () => {
    const db = fakeD1();
    const env = { FEEDBACK_DB: db };
    expect((await handleFeedback(post('{"id":1}'), env)).status).toBe(400);
    expect((await handleFeedback(post('not json'), env)).status).toBe(400);
    expect((await handleFeedback(post('x'.repeat(LIMITS.body + 1)), env)).status).toBe(413);
    expect((await handleFeedback(post('{}', 'text/plain'), env)).status).toBe(415);
    db.count = HOURLY_CAP;
    expect((await handleFeedback(post(JSON.stringify(report())), env)).status).toBe(429);
    expect(db.rows.size).toBe(0);
  });
});
