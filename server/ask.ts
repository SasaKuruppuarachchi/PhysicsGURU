/**
 * The "Ask a teacher" API (D77), behind functions/api/ask/[[path]].ts. Web-standard code only
 * (Request, Response, crypto.subtle), so the same file runs on Cloudflare, in the tests and in
 * scripts/ask-dev.mjs.
 *
 * Who may do what:
 * - anyone, signed in or not: read published questions, report one;
 * - a student in an accepted teacher's class: ask, "I have this doubt too";
 * - a teacher the admin accepted: their own class and its questions;
 * - such a teacher whom the admin lets do it: accept or reject new teachers, nothing more (D93);
 * - the admin: teachers, reported and urgent questions of every class, the log, and the students
 *   with the results they share (D91).
 * There is no chat: a question is published for everyone or declined with a fixed reason. The one
 * thing written to a single student is the teacher's feedback (D79): the student cannot be reached
 * for a reply, and the admin reads all of it.
 */
import {
  ASK_LIMITS,
  badPin,
  badUsername,
  classCodeKey,
  DECLINE_REASONS,
  findContact,
  looksUrgent,
  REPORT_REASONS,
  usernameKey,
  type AdminFeedback,
  type AdminHome,
  type AdminStudent,
  type AdminStudents,
  type Applicant,
  type DeclineReason,
  type Feedback,
  type InviteRow,
  type LogRow,
  type Me,
  type MyQuestion,
  type PracticalStats,
  type PublicQuestion,
  type QuestionStatus,
  type ReportReason,
  type Role,
  type StudentRow,
  type StuckRow,
  type StudentView,
  type TeacherHome,
  type TeacherQuestion,
  type TeacherRow,
} from '../src/ask/shared.ts';
import { SKILLS, type Result } from '../src/progress/levels.ts';

/** The few D1 calls used here (kept local: no @cloudflare/workers-types dependency). */
export interface Stmt {
  bind(...values: unknown[]): Stmt;
  run(): Promise<{ meta: { changes: number } }>;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
}
export interface Db {
  prepare(sql: string): Stmt;
  batch(list: Stmt[]): Promise<unknown>;
}
export interface AskEnv {
  ASK_DB?: Db;
  /** secret mixed into every password hash: the table alone cannot be used to guess PINs */
  ASK_PEPPER?: string;
  /** one-time code that lets the owner create the admin account */
  ASK_SETUP_CODE?: string;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const SESSION_DAYS: Record<Role, number> = { admin: 1, teacher: 14, student: 60 };
const TRIES = 5;
const LOCK_MIN = 15;
/** across everybody: keeps a flood away without storing who sent it */
const SIGNUPS_PER_HOUR = 200;
const REPORTS_PER_HOUR = 60;
/**
 * PBKDF2 rounds, stored with each hash. Low on purpose: Cloudflare's free plan stops a request at
 * 10 ms of CPU, and 20 000 rounds took 13 to 15 ms there for a new account (D90). A six-digit PIN is
 * protected by ASK_PEPPER and the lock after five tries, not by the rounds.
 */
const ROUNDS = 10_000;
const COOKIE = 'pg_ask';
/** a browser this account has signed in from before (see `tryKey`) */
const DEVICE = 'pg_ask_device';
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

interface UserRow {
  id: string;
  role: Role;
  username: string;
  secret: string;
  status: 'pending' | 'active' | 'blocked';
  teacher_id: string | null;
  class_status: 'pending' | 'active' | null;
  share_from: string | null;
  /** teacher: may accept and reject new teachers (D93) */
  can_accept: number;
}

class Refused extends Error {
  status: number;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
  }
}
const no = (status: number, code: string): never => {
  throw new Refused(status, code);
};

const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const randomHex = (bytes: number) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));

/** `n` symbols of `alphabet`, each equally likely. */
function randomOf(alphabet: string, n: number): string {
  let out = '';
  const limit = 256 - (256 % alphabet.length);
  while (out.length < n)
    for (const b of crypto.getRandomValues(new Uint8Array(n * 2)))
      if (b < limit && out.length < n) out += alphabet[b % alphabet.length];
  return out;
}

async function derive(secret: string, salt: string, rounds: number, pepper: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(pepper),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mixed = await crypto.subtle.sign('HMAC', key, enc.encode(secret.normalize('NFKC')));
  const base = await crypto.subtle.importKey('raw', mixed, 'PBKDF2', false, ['deriveBits']);
  return hex(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: rounds },
      base,
      256,
    ),
  );
}
async function hashSecret(secret: string, pepper: string) {
  const salt = randomHex(16);
  return `${ROUNDS}$${salt}$${await derive(secret, salt, ROUNDS, pepper)}`;
}
function same(a: string, b: string): boolean {
  let d = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
async function secretOk(secret: string, stored: string, pepper: string) {
  const [rounds, salt, want] = stored.split('$');
  return same(await derive(secret, salt!, Number(rounds), pepper), want!);
}
/** A hash nobody's password has: an unknown username takes as long as a known one. */
const NOBODY = `${ROUNDS}$${'0'.repeat(32)}$${'0'.repeat(64)}`;

type Body = Record<string, unknown>;
const str = (b: Body, k: string, max: number, min = 1): string => {
  const v = b[k];
  if (typeof v !== 'string') return no(400, 'form');
  const s = v.trim();
  return s.length < min || s.length > max ? no(400, 'form') : s;
};
const oneOf = <T extends string>(v: unknown, list: readonly T[]): T =>
  list.includes(v as T) ? (v as T) : no(400, 'form');

/** One request: the database, the time, and who is asking. */
class Call {
  db: Db;
  env: AskEnv;
  now: Date;
  user: UserRow | null = null;
  cookie: string | null = null;
  setCookies: string[] = [];
  device: string | null = null;
  https: boolean;
  constructor(db: Db, env: AskEnv, now: Date, https: boolean) {
    this.db = db;
    this.env = env;
    this.now = now;
    this.https = https;
  }
  get pepper(): string {
    return this.env.ASK_PEPPER ?? no(503, 'off');
  }
  ago(ms: number) {
    return new Date(this.now.getTime() - ms).toISOString();
  }
  q(sql: string, ...v: unknown[]) {
    return this.db.prepare(sql).bind(...v);
  }
  one<T>(sql: string, ...v: unknown[]) {
    return this.q(sql, ...v).first<T>();
  }
  async all<T>(sql: string, ...v: unknown[]) {
    return (await this.q(sql, ...v).all<T>()).results;
  }
  async count(sql: string, ...v: unknown[]) {
    return (await this.one<{ n: number }>(sql, ...v))?.n ?? 0;
  }
  log(action: string, target: string | null, detail: string | null = null) {
    return this.q(
      'INSERT INTO audit (at, actor_id, action, target_id, detail) VALUES (?, ?, ?, ?, ?)',
      this.now.toISOString(),
      this.user!.id,
      action,
      target,
      detail,
    );
  }
  /** The signed-in user in one of these roles, accepted and not blocked. */
  need(...roles: Role[]): UserRow {
    if (!this.user) return no(401, 'signin');
    if (!roles.includes(this.user.role)) return no(403, 'role');
    if (this.user.status !== 'active') return no(403, 'pending');
    return this.user;
  }
  bake(token: string, maxAge: number) {
    this.cookieOut(COOKIE, token, maxAge);
  }
  cookieOut(name: string, value: string, maxAge: number) {
    this.setCookies.push(
      `${name}=${value}; Path=/api/ask; HttpOnly; SameSite=Strict; Max-Age=${maxAge}` +
        (this.https ? '; Secure' : ''),
    );
  }
  async open(user: UserRow) {
    const token = randomHex(32);
    const days = SESSION_DAYS[user.role];
    await this.db.batch([
      this.q('DELETE FROM sessions WHERE expires_at < ?', this.now.toISOString()),
      this.q(
        'UPDATE users SET last_day = ? WHERE id = ?',
        this.now.toISOString().slice(0, 10),
        user.id,
      ),
      this.q(
        'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
        await sha256(token),
        user.id,
        this.ago(-days * DAY),
      ),
    ]);
    this.user = user;
    this.bake(token, days * 86400);
    this.cookieOut(DEVICE, await deviceMark(this, user.id), 365 * 86400);
  }
}

// ---- accounts ----

async function me(c: Call): Promise<{ me: Me | null }> {
  const u = c.user;
  if (!u) return { me: null };
  const teacher = u.teacher_id
    ? await c.one<{ full_name: string; status: string }>(
        'SELECT full_name, status FROM users WHERE id = ?',
        u.teacher_id,
      )
    : null;
  return {
    me: {
      id: u.id,
      role: u.role,
      username: u.username,
      status: u.status,
      ...(u.class_status ? { classStatus: u.class_status } : {}),
      ...(teacher ? { teacherName: teacher.full_name } : {}),
      ...(u.role === 'teacher' ? { canAccept: !!u.can_accept } : {}),
      ...(u.role === 'student'
        ? {
            shareFrom: u.share_from,
            paused: await paused(c),
            newFeedback: await c.count(
              'SELECT COUNT(*) AS n FROM feedback WHERE student_id = ? AND seen = 0',
              u.id,
            ),
          }
        : {}),
      canAsk: u.role === 'student' && u.class_status === 'active' && teacher?.status === 'active',
    },
  };
}

async function addUser(
  c: Call,
  u: { role: Role; name: string; secret: string; entry?: Entry } & Body,
) {
  if (badUsername(u.name)) no(400, 'username');
  const key = usernameKey(u.name);
  if (await c.one('SELECT id FROM users WHERE username_key = ?', key)) no(409, 'taken');
  const row: UserRow = {
    id: randomHex(12),
    role: u.role,
    username: u.name,
    secret: await hashSecret(u.secret, c.pepper),
    status: u.role === 'teacher' ? 'pending' : 'active',
    teacher_id: u.entry?.teacherId ?? null,
    class_status: u.entry ? u.entry.classStatus : null,
    share_from: null,
    can_accept: 0,
  };
  // only now: a name that is taken does not use the invite up
  if (u.entry) await spendInvite(c, u.entry);
  await c
    .q(
      `INSERT INTO users (id, role, username, username_key, secret, status, created_at,
         full_name, school, contact, teacher_id, class_status, under16, consent_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      row.id,
      row.role,
      row.username,
      key,
      row.secret,
      row.status,
      c.now.toISOString(),
      u.fullName ?? null,
      u.school ?? null,
      u.contact ?? null,
      row.teacher_id,
      row.class_status,
      u.entry?.consentAt ? 1 : 0,
      u.entry?.consentAt ?? null,
    )
    .run();
  await c.open(row);
}

async function roomForSignup(c: Call) {
  const n = await c.count(
    'SELECT COUNT(*) AS n FROM users WHERE created_at > ?',
    c.ago(60 * MINUTE),
  );
  if (n >= SIGNUPS_PER_HOUR) no(429, 'busy');
}

async function tooMany(c: Call, key: string) {
  const t = await c.one<{ n: number; until: string }>(
    'SELECT n, until FROM tries WHERE key = ?',
    key,
  );
  if (t && t.n >= TRIES && t.until > c.now.toISOString()) no(429, 'locked');
}
/** Count a wrong attempt; the count starts again LOCK_MIN after the last one. */
const wrongTry = (c: Call, key: string) =>
  c
    .q(
      `INSERT INTO tries (key, n, until) VALUES (?, 1, ?)
       ON CONFLICT (key) DO UPDATE SET
         n = CASE WHEN until < ? THEN 1 ELSE n + 1 END, until = excluded.until`,
      key,
      c.ago(-LOCK_MIN * MINUTE),
      c.now.toISOString(),
    )
    .run();

const deviceMark = (c: Call, id: string) => sha256(`${c.pepper} device ${id}`);
/**
 * Wrong tries are counted by username, and apart for a browser that has signed in to the account
 * before: a stranger who knows the name can lock himself out, but not its owner.
 */
async function tryKey(c: Call, key: string, id: string | undefined): Promise<string> {
  const known = id && c.device && same(c.device, await deviceMark(c, id));
  return known ? `${key} known` : key;
}

const password = (b: Body, k = 'password') =>
  str(b, k, ASK_LIMITS.password, ASK_LIMITS.passwordMin);

/** What a code opens: a class, where the teacher still has to accept, or an invite's place in it. */
interface Entry {
  teacherId: string;
  classStatus: 'pending' | 'active';
  /** an invite: when the teacher confirmed a parent's written consent */
  consentAt?: string;
  code: string;
}

/** 16 or older: the class code. Under 16: only an invite, so consent comes before any data (D90). */
async function entryOf(c: Call, b: Body, under16: boolean): Promise<Entry> {
  const code = classCodeKey(str(b, 'code', 20));
  const invite = await c.one<{ teacher_id: string; consent_at: string }>(
    `SELECT i.teacher_id, i.consent_at FROM invites i JOIN users u ON u.id = i.teacher_id
     WHERE i.code = ? AND i.expires_at > ? AND u.status = 'active'`,
    code,
    c.now.toISOString(),
  );
  if (invite)
    return {
      teacherId: invite.teacher_id,
      classStatus: 'active',
      consentAt: invite.consent_at,
      code,
    };
  const row = await c.one<{ teacher_id: string }>(
    `SELECT k.teacher_id FROM classes k JOIN users u ON u.id = k.teacher_id
     WHERE k.code = ? AND u.status = 'active'`,
    code,
  );
  if (!row) return no(404, 'code');
  return under16 ? no(403, 'invite') : { teacherId: row.teacher_id, classStatus: 'pending', code };
}

/** An invite works once, also when two phones send it at the same moment. */
async function spendInvite(c: Call, e: Entry) {
  if (!e.consentAt) return;
  const { meta } = await c.q('DELETE FROM invites WHERE code = ?', e.code).run();
  if (meta.changes !== 1) no(404, 'code');
}

async function newCode(c: Call): Promise<string> {
  for (;;) {
    const code = randomOf(CODE_LETTERS, 6);
    if (!(await c.one('SELECT code FROM classes WHERE code = ?', code))) return code;
  }
}

const accounts: Record<string, (c: Call, b: Body) => Promise<unknown>> = {
  /** The one admin account; with its own username again, a new password (it was forgotten). */
  async setup(c, b) {
    await tooMany(c, 'setup');
    const want = c.env.ASK_SETUP_CODE;
    if (!want || !same(str(b, 'code', 100), want)) {
      await wrongTry(c, 'setup');
      no(403, 'code');
    }
    const name = str(b, 'username', 40);
    const secret = str(b, 'password', ASK_LIMITS.password, ASK_LIMITS.adminPasswordMin);
    const old = await c.one<UserRow>("SELECT * FROM users WHERE role = 'admin'");
    if (!old) {
      await addUser(c, { role: 'admin', name, secret });
      return me(c);
    }
    if (usernameKey(old.username) !== usernameKey(name)) no(409, 'taken');
    await resetSecret(c, old.id, secret, old);
    await c.open(old);
    return me(c);
  },
  async login(c, b) {
    const name = usernameKey(str(b, 'username', 40));
    const u = await c.one<UserRow>('SELECT * FROM users WHERE username_key = ?', name);
    const key = await tryKey(c, name, u?.id);
    await tooMany(c, key);
    const ok = await secretOk(str(b, 'secret', ASK_LIMITS.password), u?.secret ?? NOBODY, c.pepper);
    if (!u || !ok) {
      await wrongTry(c, key);
      return no(403, 'login');
    }
    if (u.status === 'blocked') no(403, 'blocked');
    await c.q('DELETE FROM tries WHERE key = ?', key).run();
    await c.open(u);
    return me(c);
  },
  async logout(c) {
    if (c.cookie) await c.q('DELETE FROM sessions WHERE token_hash = ?', c.cookie).run();
    c.user = null;
    c.bake('', 0);
    return { me: null };
  },
  async 'signup/teacher'(c, b) {
    await roomForSignup(c);
    await addUser(c, {
      role: 'teacher',
      name: str(b, 'username', 40),
      secret: password(b),
      fullName: str(b, 'fullName', ASK_LIMITS.field, 3),
      school: str(b, 'school', ASK_LIMITS.field, 2),
      contact: str(b, 'contact', ASK_LIMITS.field, 5),
    });
    return me(c);
  },
  async 'signup/student'(c, b) {
    await roomForSignup(c);
    if (typeof b.under16 !== 'boolean') no(400, 'form');
    const pin = str(b, 'pin', 10);
    if (badPin(pin)) no(400, 'pin');
    const entry = await entryOf(c, b, b.under16 as boolean);
    await addUser(c, { role: 'student', name: str(b, 'username', 40), secret: pin, entry });
    return me(c);
  },
  async password(c, b) {
    const u = c.user ?? no(401, 'signin');
    const key = await tryKey(c, usernameKey(u.username), u.id);
    await tooMany(c, key);
    if (!(await secretOk(str(b, 'old', ASK_LIMITS.password), u.secret, c.pepper))) {
      await wrongTry(c, key);
      no(403, 'login');
    }
    const next =
      u.role === 'student'
        ? str(b, 'secret', 10)
        : u.role === 'admin'
          ? str(b, 'secret', ASK_LIMITS.password, ASK_LIMITS.adminPasswordMin)
          : password(b, 'secret');
    if (u.role === 'student' && badPin(next)) no(400, 'pin');
    await c.db.batch([
      c.q('UPDATE users SET secret = ? WHERE id = ?', await hashSecret(next, c.pepper), u.id),
      // signs out every other device
      c.q('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?', u.id, c.cookie),
    ]);
    return { ok: true };
  },
};

// ---- students ----

/** The admin has closed asking for now (nobody can look): reading stays open. */
const paused = async (c: Call) =>
  (await c.one<{ value: string }>("SELECT value FROM settings WHERE key = 'paused'"))?.value ===
  '1';

/** The student may ask: in an active class of an active teacher. */
async function needAsk(c: Call): Promise<UserRow & { teacher_id: string }> {
  const u = c.need('student');
  if (!(await me(c)).me!.canAsk) no(403, 'class');
  return u as UserRow & { teacher_id: string };
}

const student: Record<string, (c: Call, b: Body) => Promise<unknown>> = {
  async join(c, b) {
    const u = c.need('student');
    if (u.teacher_id) no(409, 'oneclass');
    const known = await c.one<{ under16: number }>('SELECT under16 FROM users WHERE id = ?', u.id);
    const e = await entryOf(c, b, !!known?.under16);
    await spendInvite(c, e);
    await c
      .q(
        `UPDATE users SET teacher_id = ?, class_status = ?, consent_at = ?,
           under16 = MAX(under16, ?) WHERE id = ?`,
        e.teacherId,
        e.classStatus,
        e.consentAt ?? null,
        e.consentAt ? 1 : 0,
        u.id,
      )
      .run();
    c.user = { ...u, teacher_id: e.teacherId, class_status: e.classStatus };
    return me(c);
  },
  async leave(c) {
    const u = c.need('student');
    await c.db.batch(outOfClass(c, u.id));
    c.user = { ...u, teacher_id: null, class_status: null, share_from: null };
    return me(c);
  },
  /** Everything about the student goes; published questions stay, with no author. */
  async delete(c) {
    const u = c.need('student');
    const own = "SELECT id FROM questions WHERE author_id = ? AND status <> 'published'";
    await c.db.batch([
      c.q('DELETE FROM votes WHERE user_id = ?', u.id),
      c.q(`DELETE FROM votes WHERE question_id IN (${own})`, u.id),
      c.q(`DELETE FROM reports WHERE question_id IN (${own})`, u.id),
      c.q("DELETE FROM questions WHERE author_id = ? AND status <> 'published'", u.id),
      // the student's own wording goes; the text the teacher published stays
      c.q('UPDATE questions SET author_id = NULL, text = public_text WHERE author_id = ?', u.id),
      c.q('DELETE FROM results WHERE student_id = ?', u.id),
      c.q('DELETE FROM feedback WHERE student_id = ?', u.id),
      c.q('DELETE FROM sessions WHERE user_id = ?', u.id),
      c.q(
        "DELETE FROM tries WHERE key IN (?, ? || ' known')",
        usernameKey(u.username),
        usernameKey(u.username),
      ),
      c.q('DELETE FROM users WHERE id = ?', u.id),
    ]);
    c.user = null;
    c.bake('', 0);
    return { me: null };
  },
  async ask(c, b) {
    const u = await needAsk(c);
    if (await paused(c)) no(403, 'paused');
    const text = str(b, 'text', ASK_LIMITS.question, 8);
    const exp = str(b, 'exp', 12);
    if (!/^exp\d{2}i{0,2}$/.test(exp)) no(400, 'form');
    const found = findContact(text);
    if (found) no(422, found);
    const waiting = await c.count(
      "SELECT COUNT(*) AS n FROM questions WHERE author_id = ? AND status = 'waiting'",
      u.id,
    );
    if (waiting >= ASK_LIMITS.waiting) no(429, 'waiting');
    const today = await c.count(
      'SELECT COUNT(*) AS n FROM questions WHERE author_id = ? AND created_at > ?',
      u.id,
      c.ago(DAY),
    );
    if (today >= ASK_LIMITS.daily) no(429, 'daily');
    const urgent = looksUrgent(text);
    await c
      .q(
        `INSERT INTO questions (id, author_id, teacher_id, exp, stage, step, text, status, urgent,
           created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'waiting', ?, ?)`,
        randomHex(12),
        u.id,
        u.teacher_id,
        exp,
        typeof b.stage === 'string' && /^\w{1,40}$/.test(b.stage) ? b.stage : null,
        Number.isInteger(b.step) && (b.step as number) > 0 && (b.step as number) < 50
          ? b.step
          : null,
        text,
        urgent ? 1 : 0,
        c.now.toISOString(),
      )
      .run();
    return { ok: true, urgent };
  },
  async vote(c, b) {
    const u = await needAsk(c);
    const id = str(b, 'id', 40);
    if (!(await c.one("SELECT id FROM questions WHERE id = ? AND status = 'published'", id)))
      no(404, 'gone');
    await c
      .q(
        b.on === false
          ? 'DELETE FROM votes WHERE question_id = ? AND user_id = ?'
          : 'INSERT OR IGNORE INTO votes (question_id, user_id) VALUES (?, ?)',
        id,
        u.id,
      )
      .run();
    return { ok: true };
  },
};

/** Out of the class: unanswered questions and shared results go too; feedback stays the student's. */
const outOfClass = (c: Call, id: string) => [
  c.q('DELETE FROM results WHERE student_id = ?', id),
  c.q("DELETE FROM questions WHERE author_id = ? AND status = 'waiting'", id),
  c.q(
    `UPDATE users SET teacher_id = NULL, class_status = NULL, consent_at = NULL, share_from = NULL
     WHERE id = ?`,
    id,
  ),
];

// ---- shared results and feedback (D79) ----

/** The results in the body: all of them well-formed, or none is taken. */
function readResults(v: unknown): Result[] {
  if (!Array.isArray(v) || v.length > ASK_LIMITS.resultsPerCall) return no(400, 'form');
  return v.map((x: Body | null): Result => {
    if (typeof x !== 'object' || x === null) return no(400, 'form');
    const id = str(x, 'id', 64, 4);
    const exp = str(x, 'exp', 12);
    const at = new Date(str(x, 'finishedAt', 40));
    if (!/^[\w-]+$/.test(id) || !/^exp\d{2}i{0,2}$/.test(exp) || Number.isNaN(at.getTime()))
      no(400, 'form');
    const given = (x.scores ?? {}) as Body;
    const scores: Result['scores'] = {};
    for (const s of SKILLS) {
      const n = given[s];
      if (n === undefined) continue;
      if (typeof n !== 'number' || !(n >= 0 && n <= 1)) return no(400, 'form');
      scores[s] = Math.round(n * 1000) / 1000;
    }
    return {
      id,
      exp,
      finishedAt: at.toISOString(),
      mode: oneOf(x.mode, ['practice', 'exam'] as const),
      scores,
    };
  });
}

const sharing: Record<string, (c: Call, b: Body) => Promise<unknown>> = {
  /** On: from now, or with the earlier results too. Off: what was shared is deleted. */
  async share(c, b) {
    if (b.on === true) {
      const u = await needAsk(c);
      const from = b.earlier === true ? new Date(0).toISOString() : c.now.toISOString();
      await c.q('UPDATE users SET share_from = ? WHERE id = ?', from, u.id).run();
      c.user = { ...u, share_from: from };
    } else {
      const u = c.need('student');
      await c.db.batch([
        c.q('UPDATE users SET share_from = NULL WHERE id = ?', u.id),
        c.q('DELETE FROM results WHERE student_id = ?', u.id),
      ]);
      c.user = { ...u, share_from: null };
    }
    return me(c);
  },
  async results(c, b) {
    const u = await needAsk(c);
    if (!u.share_from) return no(403, 'share');
    // nothing from before the student's own starting time, whatever the app sends
    const list = readResults(b.results).filter((r) => r.finishedAt >= u.share_from!);
    if (list.length)
      await c.db.batch([
        ...list.map((r) =>
          c.q(
            `INSERT OR IGNORE INTO results (student_id, id, exp, finished_at, mode, scores)
             VALUES (?, ?, ?, ?, ?, ?)`,
            u.id,
            r.id,
            r.exp,
            r.finishedAt,
            r.mode,
            JSON.stringify(r.scores),
          ),
        ),
        c.q(
          `DELETE FROM results WHERE student_id = ? AND id NOT IN (
             SELECT id FROM results WHERE student_id = ? ORDER BY finished_at DESC LIMIT ?)`,
          u.id,
          u.id,
          ASK_LIMITS.results,
        ),
      ]);
    return { ok: true };
  },
  async 'feedback/seen'(c) {
    await c.q('UPDATE feedback SET seen = 1 WHERE student_id = ?', c.need('student').id).run();
    return { ok: true };
  },
  /** The student shows a teacher's feedback to the admin. */
  async 'feedback/report'(c, b) {
    await c
      .q(
        'UPDATE feedback SET reported = 1 WHERE id = ? AND student_id = ?',
        str(b, 'id', 40),
        c.need('student').id,
      )
      .run();
    return { ok: true };
  },
  async 'feedback/send'(c, b) {
    const s = await theirStudent(c, b);
    if (s.class_status !== 'active' || !s.share_from) no(403, 'share');
    const good = str(b, 'good', ASK_LIMITS.feedback, 5);
    const next = str(b, 'next', ASK_LIMITS.feedback, 5);
    const found = findContact(good) ?? findContact(next);
    if (found) no(422, found);
    const id = randomHex(12);
    await c.db.batch([
      c.q(
        `INSERT INTO feedback (id, student_id, teacher_id, good, next, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        id,
        s.id,
        c.user!.id,
        good,
        next,
        c.now.toISOString(),
      ),
      c.log('feedback', s.id, id),
    ]);
    return { ok: true };
  },
  /** By the teacher who wrote it, or by the admin; or the admin has read it and it is fine. */
  async 'feedback/settle'(c, b) {
    const u = c.need('teacher', 'admin');
    const id = str(b, 'id', 40);
    const remove = b.remove === true;
    const f = await c.one<{ teacher_id: string; reported: number }>(
      'SELECT teacher_id, reported FROM feedback WHERE id = ?',
      id,
    );
    if (!f || (u.role === 'teacher' && (f.teacher_id !== u.id || !remove))) return no(404, 'gone');
    // a teacher cannot make a reported one disappear before the admin has read it
    if (u.role === 'teacher' && f.reported) no(403, 'reported');
    await c.db.batch([
      c.q(
        remove
          ? 'DELETE FROM feedback WHERE id = ?'
          : 'UPDATE feedback SET reported = 0 WHERE id = ?',
        id,
      ),
      c.log(remove ? 'removeFeedback' : 'keepFeedback', null, id),
    ]);
    return { ok: true };
  },
};

interface FRow {
  id: string;
  teacher: string;
  student: string;
  good: string;
  next: string;
  created_at: string;
  seen: number;
  reported: number;
}
const feedbackOf = (r: FRow): Feedback => ({
  id: r.id,
  teacher: r.teacher,
  good: r.good,
  next: r.next,
  createdAt: r.created_at,
  seen: !!r.seen,
  reported: !!r.reported,
});
const FEEDBACK = `SELECT f.*, t.full_name AS teacher, s.username AS student FROM feedback f
  JOIN users t ON t.id = f.teacher_id JOIN users s ON s.id = f.student_id`;

/** One student's shared results and feedback, for the teacher of the class and for the admin. */
async function studentView(c: Call, id: string): Promise<StudentView> {
  const u = c.need('teacher', 'admin');
  const s =
    u.role === 'teacher'
      ? await theirStudent(c, { id })
      : ((await c.one<{ id: string; share_from: string | null }>(
          "SELECT id, share_from FROM users WHERE id = ? AND role = 'student'",
          id,
        )) ?? no(404, 'gone'));
  const results = s.share_from
    ? await c.all<{ id: string; exp: string; finished_at: string; mode: string; scores: string }>(
        'SELECT * FROM results WHERE student_id = ? ORDER BY finished_at DESC',
        s.id,
      )
    : [];
  const feedback = await c.all<FRow>(
    // the admin sees every teacher's
    `${FEEDBACK} WHERE f.student_id = ? AND (f.teacher_id = ? OR ?) ORDER BY f.created_at DESC LIMIT 50`,
    s.id,
    u.id,
    u.role === 'admin' ? 1 : 0,
  );
  return {
    results: results.map((r) => ({
      id: r.id,
      exp: r.exp,
      finishedAt: r.finished_at,
      mode: r.mode as Result['mode'],
      scores: JSON.parse(r.scores) as Result['scores'],
    })),
    feedback: feedback.map(feedbackOf),
  };
}

async function myFeedback(c: Call): Promise<{ feedback: Feedback[] }> {
  const rows = await c.all<FRow>(
    `${FEEDBACK} WHERE f.student_id = ? ORDER BY f.created_at DESC LIMIT 50`,
    c.need('student').id,
  );
  return { feedback: rows.map(feedbackOf) };
}

// ---- the board ----

interface QRow {
  id: string;
  exp: string;
  stage: string | null;
  step: number | null;
  text: string;
  public_text: string | null;
  answer: string | null;
  status: QuestionStatus;
  decline_reason: DeclineReason | null;
  urgent: number;
  created_at: string;
  votes: number;
  voted: number;
  student: string | null;
  reports: string | null;
}
const VOTES = '(SELECT COUNT(*) FROM votes WHERE question_id = q.id) AS votes';

async function board(c: Call, exp: string): Promise<{ questions: PublicQuestion[] }> {
  const rows = await c.all<QRow>(
    `SELECT q.*, ${VOTES},
       EXISTS (SELECT 1 FROM votes WHERE question_id = q.id AND user_id = ?) AS voted
     FROM questions q WHERE exp = ? AND status = 'published'
     ORDER BY votes DESC, created_at DESC LIMIT 100`,
    c.user?.id ?? '',
    exp,
  );
  return {
    questions: rows.map((r) => ({
      id: r.id,
      exp: r.exp,
      stage: r.stage,
      step: r.step,
      text: r.public_text ?? '',
      answer: r.answer,
      votes: r.votes,
      voted: !!r.voted,
    })),
  };
}

const mineOf = (r: QRow): MyQuestion => ({
  id: r.id,
  exp: r.exp,
  step: r.step,
  text: r.text,
  status: r.status,
  publicText: r.public_text,
  answer: r.answer,
  reason: r.decline_reason,
  votes: r.votes,
  createdAt: r.created_at,
});

async function mine(c: Call): Promise<{ questions: MyQuestion[] }> {
  const rows = await c.all<QRow>(
    `SELECT q.*, ${VOTES} FROM questions q WHERE author_id = ?
     ORDER BY created_at DESC LIMIT 100`,
    c.need('student').id,
  );
  return { questions: rows.map(mineOf) };
}

/** Anyone may report. An unsafe or personal post is hidden at once, unless already rechecked. */
async function report(c: Call, b: Body) {
  const id = str(b, 'id', 40);
  const reason = oneOf<ReportReason>(b.reason, REPORT_REASONS);
  if (
    (await c.count('SELECT COUNT(*) AS n FROM reports WHERE created_at > ?', c.ago(60 * MINUTE))) >=
    REPORTS_PER_HOUR
  )
    no(429, 'busy');
  if (!(await c.one("SELECT id FROM questions WHERE id = ? AND status = 'published'", id)))
    no(404, 'gone');
  await c.db.batch([
    c.q(
      'INSERT INTO reports (id, question_id, reason, created_at) VALUES (?, ?, ?, ?)',
      randomHex(12),
      id,
      reason,
      c.now.toISOString(),
    ),
    ...(reason === 'wrong'
      ? []
      : [c.q("UPDATE questions SET status = 'hidden' WHERE id = ? AND checked = 0", id)]),
  ]);
  return { ok: true };
}

// ---- teacher and admin ----

const forTeacher = (r: QRow): TeacherQuestion => ({
  ...mineOf(r),
  student: r.student,
  urgent: !!r.urgent,
  reports: r.reports ? (r.reports.split(',') as ReportReason[]) : [],
});
const TEACHER_SELECT = `SELECT q.*, ${VOTES}, u.username AS student,
    (SELECT GROUP_CONCAT(DISTINCT reason) FROM reports WHERE question_id = q.id AND open = 1)
      AS reports
  FROM questions q LEFT JOIN users u ON u.id = q.author_id`;

async function teacherHome(c: Call): Promise<TeacherHome> {
  const u = c.need('teacher');
  // side by side: each call to the database travels 50 ms to 300 ms
  const [students, questions, own, invites, applicants] = await Promise.all([
    c.all<{
      id: string;
      username: string;
      class_status: StudentRow['classStatus'];
      under16: number;
      share_from: string | null;
      n: number;
      last: string | null;
    }>(
      `SELECT id, username, class_status, under16, share_from,
       (SELECT COUNT(*) FROM results WHERE student_id = u.id) AS n,
       (SELECT MAX(finished_at) FROM results WHERE student_id = u.id) AS last
     FROM users u WHERE teacher_id = ? ORDER BY class_status DESC, username`,
      u.id,
    ),
    c.all<QRow>(
      `${TEACHER_SELECT} WHERE q.teacher_id = ? AND q.status IN ('waiting', 'published', 'hidden')
     ORDER BY q.status = 'hidden' DESC, q.status = 'waiting' DESC, q.urgent DESC,
       q.answer IS NULL DESC, votes DESC, q.created_at LIMIT 200`,
      u.id,
    ),
    c.one<{ code: string }>('SELECT code FROM classes WHERE teacher_id = ?', u.id),
    c.all<InviteRow>(
      `SELECT code, expires_at AS expires FROM invites WHERE teacher_id = ? AND expires_at > ?
       ORDER BY expires_at DESC, code`,
      u.id,
      c.now.toISOString(),
    ),
    u.can_accept
      ? c.all<Applicant>(
          `SELECT id, username, full_name AS fullName, school, contact FROM users
           WHERE role = 'teacher' AND status = 'pending' ORDER BY created_at, id`,
        )
      : null,
  ]);
  return {
    code: own!.code,
    invites,
    students: students.map((s) => ({
      id: s.id,
      username: s.username,
      classStatus: s.class_status,
      under16: !!s.under16,
      results: s.share_from ? s.n : null,
      last: s.last,
    })),
    questions: questions.map(forTeacher),
    applicants,
  };
}

async function adminHome(c: Call): Promise<AdminHome> {
  c.need('admin');
  const month = c.ago(30 * DAY);
  const n = (sql: string, ...v: unknown[]) => c.count(`SELECT COUNT(*) AS n FROM ${sql}`, ...v);
  // side by side: each call to the database travels 50 ms to 300 ms
  const [teachers, questions, log, feedback, stuck, students, asked, answered, sharing, closed] =
    await Promise.all([
      c.all<Omit<TeacherRow, 'canAccept'> & { canAccept: number }>(
        `SELECT id, username, status, full_name AS fullName, school, contact, last_day AS lastDay,
       can_accept AS canAccept,
       (SELECT COUNT(*) FROM users s WHERE s.teacher_id = t.id AND s.class_status = 'active')
         AS students,
       (SELECT COUNT(*) FROM questions WHERE teacher_id = t.id AND status = 'waiting') AS waiting,
       (SELECT MIN(created_at) FROM questions WHERE teacher_id = t.id AND status = 'waiting')
         AS oldest,
       (SELECT COUNT(*) FROM questions WHERE teacher_id = t.id AND answered_at > ?) AS answered,
       (SELECT COUNT(*) FROM feedback WHERE teacher_id = t.id AND created_at > ?) AS feedback
     FROM users t WHERE role = 'teacher' ORDER BY status = 'pending' DESC, oldest IS NULL, oldest, full_name`,
        month,
        month,
      ),
      c.all<QRow>(
        `${TEACHER_SELECT} WHERE q.status = 'hidden' OR (q.urgent = 1 AND q.status = 'waiting')
       OR EXISTS (SELECT 1 FROM reports WHERE question_id = q.id AND open = 1)
     ORDER BY q.urgent DESC, q.created_at LIMIT 200`,
      ),
      c.all<LogRow>(
        `SELECT a.at, a.action, a.detail, COALESCE(u.username, '–') AS actor, t.username AS target
     FROM audit a LEFT JOIN users u ON u.id = a.actor_id LEFT JOIN users t ON t.id = a.target_id
     ORDER BY a.n DESC LIMIT 200`,
      ),
      c.all<FRow>(`${FEEDBACK} ORDER BY f.reported DESC, f.created_at DESC LIMIT 100`),
      // where students get stuck: the steps with the most questions and "me too" (counts, no names)
      c.all<StuckRow>(
        `SELECT q.exp, q.step, COUNT(DISTINCT q.id) AS questions, COUNT(v.user_id) AS votes
     FROM questions q LEFT JOIN votes v ON v.question_id = q.id
     WHERE q.status IN ('waiting', 'published') GROUP BY q.exp, q.step
     ORDER BY COUNT(DISTINCT q.id) + COUNT(v.user_id) DESC, q.exp, q.step LIMIT 5`,
      ),
      n("users WHERE role = 'student' AND class_status = 'active'"),
      n('questions WHERE created_at > ?', month),
      n('questions WHERE answered_at > ?', month),
      n('users WHERE share_from IS NOT NULL'),
      paused(c),
    ]);
  return {
    paused: closed,
    totals: { students, asked, answered, sharing },
    stuck,
    teachers: teachers.map((x) => ({ ...x, canAccept: !!x.canAccept })),
    questions: questions.map(forTeacher),
    feedback: feedback.map((r): AdminFeedback => ({ ...feedbackOf(r), student: r.student })),
    log,
  };
}

/** Every student, and how the shared results are going (D91). Who shares nothing has no results. */
async function adminStudents(c: Call): Promise<AdminStudents> {
  c.need('admin');
  const [active, practicals, students] = await Promise.all([
    c.count(
      'SELECT COUNT(DISTINCT student_id) AS n FROM results WHERE finished_at > ?',
      c.ago(7 * DAY),
    ),
    c.all<{ exp: string; students: number; results: number; exams: number } & Result['scores']>(
      `SELECT exp, COUNT(DISTINCT student_id) AS students, COUNT(*) AS results,
         SUM(mode = 'exam') AS exams,
         ${SKILLS.map((s) => `AVG(json_extract(scores, '$.${s}')) AS ${s}`).join(', ')}
       FROM results GROUP BY exp ORDER BY exp`,
    ),
    c.all<Omit<AdminStudent, 'under16'> & { under16: number; shares: number }>(
      `SELECT u.id, u.username, u.class_status AS classStatus, u.under16,
         substr(u.created_at, 1, 10) AS joined, t.full_name AS teacher,
         u.share_from IS NOT NULL AS shares,
         (SELECT COUNT(*) FROM results WHERE student_id = u.id) AS results,
         (SELECT MAX(finished_at) FROM results WHERE student_id = u.id) AS last
       FROM users u LEFT JOIN users t ON t.id = u.teacher_id
       WHERE u.role = 'student' ORDER BY u.created_at DESC, u.username LIMIT ?`,
      ASK_LIMITS.adminStudents,
    ),
  ]);
  return {
    active,
    practicals: practicals.map(({ exp, students, results, exams, ...means }): PracticalStats => ({
      exp,
      students,
      results,
      exams,
      // a skill the practical does not have is null
      skills: Object.fromEntries(
        SKILLS.flatMap((s) => (typeof means[s] === 'number' ? [[s, means[s]]] : [])),
      ),
    })),
    students: students.map(({ shares, ...s }) => ({
      ...s,
      under16: !!s.under16,
      results: shares ? s.results : null,
    })),
  };
}

/** A question this teacher (own class) or the admin (any class) may handle. */
async function theirQuestion(c: Call, b: Body) {
  const u = c.need('teacher', 'admin');
  const q = await c.one<{ id: string; teacher_id: string; status: QuestionStatus }>(
    'SELECT id, teacher_id, status FROM questions WHERE id = ?',
    str(b, 'id', 40),
  );
  if (!q || (u.role === 'teacher' && q.teacher_id !== u.id)) return no(404, 'gone');
  return q;
}

async function theirStudent(c: Call, b: Body) {
  const u = c.need('teacher');
  const s = await c.one<{
    id: string;
    under16: number;
    class_status: string;
    share_from: string | null;
  }>(
    'SELECT id, under16, class_status, share_from FROM users WHERE id = ? AND teacher_id = ?',
    str(b, 'id', 40),
    u.id,
  );
  return s ?? no(404, 'gone');
}

/** A new secret the adult passes on in person; it is shown once and signs out every device. */
async function resetSecret(c: Call, id: string, secret: string, by?: UserRow) {
  if (by) c.user = by;
  const key = (await c.one<{ username_key: string }>(
    'SELECT username_key FROM users WHERE id = ?',
    id,
  ))!.username_key;
  await c.db.batch([
    c.q('UPDATE users SET secret = ? WHERE id = ?', await hashSecret(secret, c.pepper), id),
    c.q('DELETE FROM sessions WHERE user_id = ?', id),
    c.q("DELETE FROM tries WHERE key IN (?, ? || ' known')", key, key),
    c.log('reset', id),
  ]);
  return { secret };
}

const staff: Record<string, (c: Call, b: Body) => Promise<unknown>> = {
  /** Publish (again): the question as everyone may read it, with the answer or for now without. */
  async 'question/publish'(c, b) {
    const q = await theirQuestion(c, b);
    if (!['waiting', 'published', 'hidden'].includes(q.status)) no(409, 'gone');
    const text = str(b, 'text', ASK_LIMITS.question, 5);
    const answer = b.answer === '' ? null : str(b, 'answer', ASK_LIMITS.answer, 2);
    const found = findContact(text) ?? (answer && findContact(answer));
    if (found) no(422, found);
    await c.db.batch([
      c.q(
        `UPDATE questions SET checked = CASE WHEN status = 'hidden' THEN 1 ELSE checked END,
           status = 'published', public_text = ?, answer = ?, urgent = 0, answered_at = ?
         WHERE id = ?`,
        text,
        answer,
        answer ? c.now.toISOString() : null,
        q.id,
      ),
      // a corrected answer settles "this is wrong"
      c.q('UPDATE reports SET open = 0 WHERE question_id = ?', q.id),
      c.log(answer ? 'answer' : 'publish', null, q.id),
    ]);
    return { ok: true };
  },
  async 'question/decline'(c, b) {
    const q = await theirQuestion(c, b);
    if (q.status !== 'waiting') no(409, 'gone');
    const reason = oneOf<DeclineReason>(b.reason, DECLINE_REASONS);
    await c.db.batch([
      c.q(
        "UPDATE questions SET status = 'declined', decline_reason = ?, urgent = 0 WHERE id = ?",
        reason,
        q.id,
      ),
      c.log('decline', null, `${q.id} ${reason}`),
    ]);
    return { ok: true };
  },
  /** Off the board: at any time, and after a report. */
  async 'question/remove'(c, b) {
    const q = await theirQuestion(c, b);
    await c.db.batch([
      c.q("UPDATE questions SET status = 'removed' WHERE id = ?", q.id),
      c.q('UPDATE reports SET open = 0 WHERE question_id = ?', q.id),
      c.log('remove', null, q.id),
    ]);
    return { ok: true };
  },
  /** Looked at after a report and fine: back on the board, and reports no longer hide it. */
  async 'question/keep'(c, b) {
    const q = await theirQuestion(c, b);
    if (q.status !== 'hidden' && q.status !== 'published') no(409, 'gone');
    await c.db.batch([
      c.q("UPDATE questions SET status = 'published', checked = 1 WHERE id = ?", q.id),
      c.q('UPDATE reports SET open = 0 WHERE question_id = ?', q.id),
      c.log('keep', null, q.id),
    ]);
    return { ok: true };
  },
  async 'student/accept'(c, b) {
    const s = await theirStudent(c, b);
    await c.db.batch([
      c.q("UPDATE users SET class_status = 'active' WHERE id = ?", s.id),
      c.log('accept', s.id),
    ]);
    return { ok: true };
  },
  async 'student/remove'(c, b) {
    const s = await theirStudent(c, b);
    await c.db.batch([...outOfClass(c, s.id), c.log('removeStudent', s.id)]);
    return { ok: true };
  },
  async 'student/reset'(c, b) {
    const s = await theirStudent(c, b);
    let pin = randomOf('0123456789', ASK_LIMITS.pin);
    while (badPin(pin)) pin = randomOf('0123456789', ASK_LIMITS.pin);
    return resetSecret(c, s.id, pin);
  },
  async 'class/code'(c) {
    const u = c.need('teacher');
    const code = await newCode(c);
    await c.db.batch([
      c.q('UPDATE classes SET code = ? WHERE teacher_id = ?', code, u.id),
      c.log('newCode', null),
    ]);
    return { code };
  },
  /** For one student under 16; the teacher says that the parent's letter is there (D90). */
  async 'invite/new'(c, b) {
    const u = c.need('teacher');
    if (b.consent !== true) no(400, 'consent');
    const now = c.now.toISOString();
    await c.q('DELETE FROM invites WHERE expires_at <= ?', now).run();
    const open = await c.count('SELECT COUNT(*) AS n FROM invites WHERE teacher_id = ?', u.id);
    if (open >= ASK_LIMITS.invites) no(429, 'invites');
    const code = randomOf(CODE_LETTERS, ASK_LIMITS.inviteCode);
    await c.db.batch([
      c.q(
        'INSERT INTO invites (code, teacher_id, consent_at, expires_at) VALUES (?, ?, ?, ?)',
        code,
        u.id,
        now,
        c.ago(-ASK_LIMITS.inviteDays * DAY),
      ),
      c.log('invite', null, 'consent'),
    ]);
    return { code };
  },
  async 'invite/cancel'(c, b) {
    const u = c.need('teacher');
    await c.db.batch([
      c.q(
        'DELETE FROM invites WHERE code = ? AND teacher_id = ?',
        classCodeKey(str(b, 'code', 20)),
        u.id,
      ),
      c.log('cancelInvite', null),
    ]);
    return { ok: true };
  },
  /** Close or open asking for everybody: when no adult can look, as in the holidays. */
  async pause(c, b) {
    c.need('admin');
    const on = b.on === true;
    await c.db.batch([
      c.q(
        `INSERT INTO settings (key, value) VALUES ('paused', ?)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
        on ? '1' : '0',
      ),
      c.log(on ? 'pause' : 'resume', null),
    ]);
    return { ok: true };
  },
  /** The admin; or, only to accept or reject somebody new, a teacher with that right (D93). */
  async 'teacher/set'(c, b) {
    const u = c.need('teacher', 'admin');
    const to = oneOf(b.to, ['accept', 'reject', 'block', 'reset', 'allow', 'disallow'] as const);
    if (u.role === 'teacher' && !(u.can_accept && (to === 'accept' || to === 'reject')))
      no(403, 'role');
    const t = await c.one<{ id: string; status: string }>(
      "SELECT id, status FROM users WHERE id = ? AND role = 'teacher'",
      str(b, 'id', 40),
    );
    if (!t) return no(404, 'gone');
    // somebody the admin has blocked is not for a teacher to let in again
    if (u.role === 'teacher' && t.status !== 'pending') no(409, 'gone');
    if (to === 'allow' || to === 'disallow') {
      if (t.status !== 'active') no(409, 'gone');
      await c.db.batch([
        c.q('UPDATE users SET can_accept = ? WHERE id = ?', to === 'allow' ? 1 : 0, t.id),
        c.log(to === 'allow' ? 'allowAccept' : 'stopAccept', t.id),
      ]);
      return { ok: true };
    }
    if (to === 'reset') return resetSecret(c, t.id, randomOf(CODE_LETTERS, 12));
    if (to === 'reject') {
      if (t.status !== 'pending') no(409, 'gone');
      await c.db.batch([
        c.q('DELETE FROM sessions WHERE user_id = ?', t.id),
        c.q('DELETE FROM users WHERE id = ?', t.id),
        c.log('reject', t.id),
      ]);
      return { ok: true };
    }
    await c.db.batch(
      to === 'accept'
        ? [
            c.q("UPDATE users SET status = 'active' WHERE id = ?", t.id),
            c.q(
              'INSERT OR IGNORE INTO classes (teacher_id, code) VALUES (?, ?)',
              t.id,
              await newCode(c),
            ),
            c.log('acceptTeacher', t.id),
          ]
        : [
            c.q("UPDATE users SET status = 'blocked', can_accept = 0 WHERE id = ?", t.id),
            c.q('DELETE FROM sessions WHERE user_id = ?', t.id),
            c.log('blockTeacher', t.id),
          ],
    );
    return { ok: true };
  },
};

// ---- routing ----

const GET: Record<string, (c: Call, q: URLSearchParams) => Promise<unknown>> = {
  me,
  mine,
  board: (c, q) => board(c, q.get('exp') ?? ''),
  teacher: teacherHome,
  student: (c, q) => studentView(c, q.get('id') ?? ''),
  feedback: myFeedback,
  admin: adminHome,
  'admin/students': adminStudents,
};
const POST: Record<string, (c: Call, b: Body) => Promise<unknown>> = {
  ...accounts,
  ...student,
  ...sharing,
  ...staff,
  report,
};

async function signedIn(c: Call, header: string | null) {
  c.device = new RegExp(`(?:^|;\\s*)${DEVICE}=([0-9a-f]{64})`).exec(header ?? '')?.[1] ?? null;
  const token = new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})`).exec(header ?? '')?.[1];
  if (!token) return;
  c.cookie = await sha256(token);
  c.user = await c.one<UserRow>(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ? AND u.status <> 'blocked'`,
    c.cookie,
    c.now.toISOString(),
  );
}

export async function handleAsk(
  request: Request,
  env: AskEnv,
  now = new Date(),
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/ask\/?/, '');
  let c: Call | null = null;
  const reply = (status: number, body: unknown) => {
    const headers = new Headers({
      'content-type': 'application/json',
      'cache-control': 'no-store',
    });
    for (const x of c?.setCookies ?? []) headers.append('set-cookie', x);
    return new Response(JSON.stringify(body), { status, headers });
  };
  try {
    if (!env.ASK_DB || !env.ASK_PEPPER) return reply(503, { error: 'off' });
    c = new Call(env.ASK_DB, env, now, url.protocol === 'https:');
    if (request.method === 'GET') {
      if (!Object.hasOwn(GET, path)) return reply(404, { error: 'gone' });
      await signedIn(c, request.headers.get('cookie'));
      return reply(200, await GET[path]!(c, url.searchParams));
    }
    if (request.method !== 'POST' || !Object.hasOwn(POST, path))
      return reply(404, { error: 'gone' });
    // another site cannot post in a signed-in user's name (besides the SameSite cookie)
    const origin = request.headers.get('origin');
    if (origin && new URL(origin).host !== url.host) return reply(403, { error: 'origin' });
    if (!(request.headers.get('content-type') ?? '').includes('application/json'))
      return reply(415, { error: 'form' });
    const raw = await request.text();
    if (raw.length > ASK_LIMITS.body) return reply(413, { error: 'form' });
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return reply(400, { error: 'form' });
    }
    if (typeof body !== 'object' || body === null) return reply(400, { error: 'form' });
    await signedIn(c, request.headers.get('cookie'));
    return reply(200, await POST[path]!(c, body as Body));
  } catch (e) {
    if (e instanceof Refused) return reply(e.status, { error: e.message });
    console.error('ask', path, e);
    return reply(500, { error: 'server' });
  }
}
