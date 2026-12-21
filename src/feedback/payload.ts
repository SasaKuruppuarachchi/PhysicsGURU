/**
 * A tester's feedback report (Phase 0 human tests): what the tester wrote, and where in the app
 * they were. Pure TypeScript, shared by the app (src/feedback) and the Pages Function that stores
 * it (functions/api/feedback.ts), so both sides check the same limits.
 */

export const REPORT_KINDS = ['bug', 'confusing', 'idea'] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export const LIMITS = {
  text: 2000,
  nickname: 40,
  /** the JSON snapshot of the experiment's stores */
  state: 16000,
  /** the whole request body */
  body: 24000,
  /** a short string field (ids, version, language, user agent) */
  short: 300,
} as const;

/** Where the tester was when they opened the report. */
export interface ReportWhere {
  /** app screen: home, settings, about, history, experiment */
  screen: string;
  exp?: string;
  stage?: string;
  /** 1-based step number and the number of steps */
  step?: number;
  steps?: number;
  mode?: string;
  seed?: number;
  hintsUsed?: number;
  restarts?: number;
  /** the panel's current feedback line, notice and question (translation keys) */
  feedback?: string;
  notice?: string;
  confirm?: string;
}

export interface Report {
  /** random id from the device: a resend of the same report is stored once */
  id: string;
  createdAt: string;
  kind: ReportKind;
  text: string;
  nickname?: string;
  appVersion: string;
  lang: string;
  ua: string;
  /** e.g. "412x860@2.6" */
  viewport: string;
  where: ReportWhere;
  /** JSON of the experiment's game and run stores (pruned, at most LIMITS.state chars) */
  state?: string;
}

const isStr = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
const optStr = (v: unknown, max: number) => v === undefined || isStr(v, max);
const optNum = (v: unknown) => v === undefined || (typeof v === 'number' && Number.isFinite(v));

/** The report if `x` is a valid one, otherwise the reason it is not. */
export function validateReport(x: unknown): Report | string {
  if (typeof x !== 'object' || x === null) return 'not an object';
  const r = x as Record<string, unknown>;
  if (!isStr(r.id, 64) || !/^[\w-]{8,64}$/.test(r.id)) return 'id';
  if (!isStr(r.createdAt, 40) || Number.isNaN(Date.parse(r.createdAt))) return 'createdAt';
  if (!REPORT_KINDS.includes(r.kind as ReportKind)) return 'kind';
  if (!isStr(r.text, LIMITS.text) || r.text.trim().length < 2) return 'text';
  if (!optStr(r.nickname, LIMITS.nickname)) return 'nickname';
  for (const k of ['appVersion', 'lang', 'ua', 'viewport'] as const)
    if (!isStr(r[k], LIMITS.short)) return k;
  if (!optStr(r.state, LIMITS.state)) return 'state';
  const w = r.where as Record<string, unknown> | undefined;
  if (typeof w !== 'object' || w === null || !isStr(w.screen, 40)) return 'where';
  for (const k of ['exp', 'stage', 'mode', 'feedback', 'notice', 'confirm'])
    if (!optStr(w[k], LIMITS.short)) return `where.${k}`;
  for (const k of ['step', 'steps', 'seed', 'hintsUsed', 'restarts'])
    if (!optNum(w[k])) return `where.${k}`;
  return r as unknown as Report;
}

/**
 * A plain-data copy of `value` small enough to send: functions dropped, long strings and arrays
 * shortened (arrays keep their first and last items), deep objects cut. Tries tighter cuts until
 * the JSON fits `max` characters; undefined when even the tightest does not.
 */
export function pruneToJson(value: unknown, max: number = LIMITS.state): string | undefined {
  for (const [depth, items] of [
    [6, 40],
    [5, 16],
    [4, 8],
    [3, 4],
  ] as const) {
    const json = JSON.stringify(prune(value, depth, items, new WeakSet()));
    if (json !== undefined && json.length <= max) return json;
  }
  return undefined;
}

function prune(v: unknown, depth: number, items: number, seen: WeakSet<object>): unknown {
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : String(v);
  if (typeof v === 'string') return v.length > 200 ? v.slice(0, 200) + '…' : v;
  if (typeof v !== 'object') return undefined; // functions, symbols, bigint
  if (seen.has(v)) return '[shared]';
  if (depth <= 0) return '…';
  seen.add(v);
  if (ArrayBuffer.isView(v)) return `[${v.constructor.name}]`;
  if (Array.isArray(v)) {
    const keep =
      v.length > items
        ? [...v.slice(0, items / 2), `… ${v.length - items} more …`, ...v.slice(-items / 2)]
        : v;
    return keep.map((x) => prune(x, depth - 1, items, seen) ?? null);
  }
  if (v instanceof Map) return prune(Object.fromEntries(v), depth, items, seen);
  if (v instanceof Set) return prune([...v], depth, items, seen);
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) {
    const p = prune(x, depth - 1, items, seen);
    if (p !== undefined) out[k] = p;
  }
  return out;
}
