/**
 * POST /api/feedback (Cloudflare Pages Function): store one tester report in D1. The app sends a
 * report only when the tester taps Send (D64). Nothing about the sender is stored beyond what the
 * report itself holds: no IP address, no cookie.
 */
import { LIMITS, validateReport } from '../../src/feedback/payload';

/** The few D1 calls used here (kept local: no @cloudflare/workers-types dependency). */
export interface D1Like {
  prepare(sql: string): {
    bind(...values: unknown[]): {
      run(): Promise<unknown>;
      first<T>(): Promise<T | null>;
    };
  };
}

export interface Env {
  FEEDBACK_DB: D1Like;
}

/** At most this many reports an hour across all testers (keeps a flood within the free tier). */
export const HOURLY_CAP = 600;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

export async function handleFeedback(request: Request, env: Env, now = new Date()) {
  if (!(request.headers.get('content-type') ?? '').includes('application/json'))
    return json(415, { error: 'json only' });
  const body = await request.text();
  if (body.length > LIMITS.body) return json(413, { error: 'too large' });
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return json(400, { error: 'bad json' });
  }
  const r = validateReport(parsed);
  if (typeof r === 'string') return json(400, { error: r });

  const hourAgo = new Date(now.getTime() - 3600_000).toISOString();
  const recent = await env.FEEDBACK_DB.prepare(
    'SELECT COUNT(*) AS n FROM feedback WHERE received_at > ?1',
  )
    .bind(hourAgo)
    .first<{ n: number }>();
  if ((recent?.n ?? 0) >= HOURLY_CAP) return json(429, { error: 'busy' });

  // INSERT OR IGNORE: the outbox may send the same report twice (a lost reply); keep one.
  await env.FEEDBACK_DB.prepare(
    `INSERT OR IGNORE INTO feedback
       (id, received_at, created_at, kind, text, nickname, app_version, lang, screen, exp, stage, report)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`,
  )
    .bind(
      r.id,
      now.toISOString(),
      r.createdAt,
      r.kind,
      r.text,
      r.nickname ?? null,
      r.appVersion,
      r.lang,
      r.where.screen,
      r.where.exp ?? null,
      r.where.stage ?? null,
      body,
    )
    .run();
  return json(201, { ok: true, id: r.id });
}

export const onRequestPost = ({ request, env }: { request: Request; env: Env }) =>
  handleFeedback(request, env);
