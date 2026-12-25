/**
 * The "Ask a teacher" server (server/ask.ts, D77) against a real SQLite database with the real
 * migration: who may do what, what everybody can see, and what is kept about a student.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { handleAsk, type AskEnv, type Db } from '../../server/ask.ts';
import { openDb } from '../../server/sqlite.ts';
import {
  badPin,
  badUsername,
  findContact,
  looksUrgent,
  type AdminHome,
  type AdminStudents,
  type Feedback,
  type Me,
  type MyQuestion,
  type PublicQuestion,
  type StudentView,
  type TeacherHome,
} from '../../src/ask/shared.ts';

let db: Db;
let env: AskEnv;
let now: Date;
type Reply = { status: number; body: Record<string, unknown> };

/** One browser: keeps its cookies. */
class Browser {
  jar: Record<string, string> = {};
  get cookie() {
    return Object.entries(this.jar)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }
  /** as after closing every session, or as another person's browser */
  forget(...names: string[]) {
    for (const n of names) delete this.jar[n];
  }
  async send(path: string, body?: unknown, headers: Record<string, string> = {}): Promise<Reply> {
    const res = await handleAsk(
      new Request(`https://lab.test/api/ask/${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
          cookie: this.cookie,
          ...headers,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
      env,
      now,
    );
    for (const set of res.headers.getSetCookie()) {
      const [k, v] = set.split(';')[0]!.split('=') as [string, string];
      this.jar[k] = v;
    }
    return { status: res.status, body: (await res.json()) as Record<string, unknown> };
  }
  async ok<T = Record<string, unknown>>(path: string, body?: unknown): Promise<T> {
    const r = await this.send(path, body);
    expect(r, path).toMatchObject({ status: 200 });
    return r.body as T;
  }
  async refused(path: string, body: unknown, status: number, error: string) {
    expect(await this.send(path, body), path).toEqual({ status, body: { error } });
  }
}

const PASS = 'a long password';
const rows = async <T>(sql: string) => (await db.prepare(sql).all<T>()).results;

async function admin() {
  const b = new Browser();
  await b.ok('setup', { code: 'setup-code', username: 'owner', password: PASS });
  return b;
}
async function teacher(a: Browser, username: string) {
  const b = new Browser();
  await b.ok('signup/teacher', {
    username,
    password: PASS,
    fullName: `Teacher ${username}`,
    school: 'A school',
    contact: 'staff room, extension 4',
  });
  const t = (await a.ok<AdminHome>('admin')).teachers.find((x) => x.username === username)!;
  await a.ok('teacher/set', { id: t.id, to: 'accept' });
  return { b, id: t.id, code: (await b.ok<TeacherHome>('teacher')).code };
}
const pupil = (code: string, username: string, under16 = false) => ({
  username,
  pin: '402918',
  code,
  under16,
});
async function student(code: string, username: string) {
  const b = new Browser();
  await b.ok('signup/student', pupil(code, username));
  return b;
}
const invite = async (t: Browser) =>
  (await t.ok<{ code: string }>('invite/new', { consent: true })).code;
async function accept(t: Browser, username: string) {
  const s = (await t.ok<TeacherHome>('teacher')).students.find((x) => x.username === username)!;
  await t.ok('student/accept', { id: s.id });
  return s.id;
}
const Q = { exp: 'exp26', stage: 'heat', step: 3, text: 'Why must the water boil first?' };
const board = async (b = new Browser()) =>
  (await b.ok<{ questions: PublicQuestion[] }>('board?exp=exp26')).questions;

beforeEach(() => {
  db = openDb();
  now = new Date('2026-12-22T08:00:00Z');
  env = { ASK_DB: db, ASK_PEPPER: 'pepper', ASK_SETUP_CODE: 'setup-code' };
});

describe('accounts', () => {
  it('is off without its database or secret', async () => {
    env = {};
    await new Browser().refused('login', {}, 503, 'off');
    env = { ASK_DB: db };
    await new Browser().refused('login', {}, 503, 'off');
  });

  it('makes one admin, with the setup code only', async () => {
    const b = new Browser();
    const form = { username: 'owner', password: PASS };
    await b.refused('setup', { ...form, code: 'wrong' }, 403, 'code');
    await admin();
    await b.refused('setup', { ...form, username: 'second', code: 'setup-code' }, 409, 'taken');
  });

  it('only the admin can accept a teacher, who can do nothing before that', async () => {
    const a = await admin();
    const { b: t } = await teacher(a, 'first');
    const p = new Browser();
    await p.ok('signup/teacher', {
      username: 'newcomer',
      password: PASS,
      fullName: 'New Comer',
      school: 'A school',
      contact: 'staff room',
    });
    expect((await p.send('teacher')).body).toEqual({ error: 'pending' });
    const id = (await p.ok<{ me: Me }>('me')).me.id;
    await p.refused('teacher/set', { id, to: 'accept' }, 403, 'pending');
    await t.refused('teacher/set', { id, to: 'accept' }, 403, 'role');
    await new Browser().refused('teacher/set', { id, to: 'accept' }, 401, 'signin');
  });

  it('a teacher the admin allows accepts and rejects new teachers, and nothing more', async () => {
    const a = await admin();
    const t = await teacher(a, 'first');
    const t2 = await teacher(a, 'second');
    const apply = async (username: string) => {
      const b = new Browser();
      await b.ok('signup/teacher', {
        username,
        password: PASS,
        fullName: `Teacher ${username}`,
        school: 'A school',
        contact: 'staff room',
      });
      return { b, id: (await b.ok<{ me: Me }>('me')).me.id };
    };
    const home = (b: Browser) => b.ok<TeacherHome>('teacher');
    const p = await apply('newcomer');
    // without the right: no names, and only the admin gives it, to an accepted teacher
    expect((await home(t.b)).applicants).toBeNull();
    await t.b.refused('teacher/set', { id: t.id, to: 'allow' }, 403, 'role');
    await p.b.refused('teacher/set', { id: p.id, to: 'allow' }, 403, 'pending');
    await a.refused('teacher/set', { id: p.id, to: 'allow' }, 409, 'gone');
    await a.ok('teacher/set', { id: t.id, to: 'allow' });
    expect((await t.b.ok<{ me: Me }>('me')).me.canAccept).toBe(true);
    expect((await home(t2.b)).applicants).toBeNull();
    expect((await home(t.b)).applicants).toEqual([
      {
        id: p.id,
        username: 'newcomer',
        fullName: 'Teacher newcomer',
        school: 'A school',
        contact: 'staff room',
      },
    ]);

    await t.b.ok('teacher/set', { id: p.id, to: 'accept' });
    expect((await home(p.b)).code).toHaveLength(6);
    expect((await home(p.b)).applicants).toBeNull(); // the right is not passed on
    const q = await apply('stranger');
    await t.b.ok('teacher/set', { id: q.id, to: 'reject' });
    expect((await q.b.ok<{ me: Me | null }>('me')).me).toBeNull();
    const { log, teachers } = await a.ok<AdminHome>('admin');
    expect(log.map((l) => `${l.actor} ${l.action}`)).toEqual(
      expect.arrayContaining(['owner allowAccept', 'first acceptTeacher', 'first reject']),
    );
    expect(teachers.filter((x) => x.canAccept).map((x) => x.username)).toEqual(['first']);

    // not the rest of the admin's work, nor letting in again somebody who is blocked
    for (const to of ['block', 'reset', 'allow', 'disallow'])
      await t.b.refused('teacher/set', { id: t2.id, to }, 403, 'role');
    await t.b.refused('teacher/set', { id: t2.id, to: 'reject' }, 409, 'gone');
    await t.b.refused('admin', undefined, 403, 'role');
    await t.b.refused('admin/students', undefined, 403, 'role');
    await a.ok('teacher/set', { id: t2.id, to: 'block' });
    await t.b.refused('teacher/set', { id: t2.id, to: 'accept' }, 409, 'gone');

    // taken back: at once, and by blocking too
    const r = await apply('another');
    await a.ok('teacher/set', { id: t.id, to: 'disallow' });
    await t.b.refused('teacher/set', { id: r.id, to: 'accept' }, 403, 'role');
    expect((await home(t.b)).applicants).toBeNull();
    await a.ok('teacher/set', { id: t.id, to: 'allow' });
    await a.ok('teacher/set', { id: t.id, to: 'block' });
    await a.ok('teacher/set', { id: t.id, to: 'accept' });
    await t.b.ok('login', { username: 'first', secret: PASS });
    expect((await home(t.b)).applicants).toBeNull();
  });

  it('a student joins one class at most, and asks only after the teacher accepts', async () => {
    const a = await admin();
    const t = await teacher(a, 'first');
    const t2 = await teacher(a, 'second');
    const s = await student(`${t.code.slice(0, 3)}-${t.code.slice(3).toLowerCase()}`, 'Nimali');
    expect((await s.ok<{ me: Me }>('me')).me).toMatchObject({
      classStatus: 'pending',
      canAsk: false,
    });
    await s.refused('ask', Q, 403, 'class');
    await s.refused('join', { code: t2.code }, 409, 'oneclass');
    // another teacher cannot accept them
    const id = (await s.ok<{ me: Me }>('me')).me.id;
    await t2.b.refused('student/accept', { id }, 404, 'gone');
    await accept(t.b, 'Nimali');
    expect((await s.ok<{ me: Me }>('me')).me).toMatchObject({
      canAsk: true,
      teacherName: 'Teacher first',
    });
    await s.ok('leave', {});
    await s.refused('ask', Q, 403, 'class');
    await s.ok('join', { code: t2.code });
    expect((await t.b.ok<TeacherHome>('teacher')).students).toEqual([]);
  });

  it('under 16: nothing is stored before the teacher has the consent and makes an invite', async () => {
    const t = await teacher(await admin(), 'first');
    const b = new Browser();
    await b.refused('signup/student', pupil(t.code, 'Kasun', true), 403, 'invite');
    expect(await rows("SELECT id FROM users WHERE role = 'student'")).toEqual([]);
    await t.b.refused('invite/new', {}, 400, 'consent');
    const code = await invite(t.b);
    expect((await t.b.ok<TeacherHome>('teacher')).invites).toMatchObject([{ code }]);
    // a name that is taken does not use the code up
    await student(t.code, 'Nimali');
    await b.refused('signup/student', pupil(code, 'nimali', true), 409, 'taken');
    const typed = `${code.slice(0, 4)}-${code.slice(4).toLowerCase()}`;
    await b.ok('signup/student', pupil(typed, 'Kasun', true));
    expect((await b.ok<{ me: Me }>('me')).me).toMatchObject({
      classStatus: 'active',
      canAsk: true,
    });
    const kept = await rows<{ consent_at: string }>(
      'SELECT consent_at FROM users WHERE under16 = 1',
    );
    expect(kept).toEqual([{ consent_at: now.toISOString() }]);
    // once only
    expect((await t.b.ok<TeacherHome>('teacher')).invites).toEqual([]);
    await new Browser().refused('signup/student', pupil(code, 'Amal', true), 404, 'code');
  });

  it('an invite ends after two weeks, when it is cancelled, and with a blocked teacher', async () => {
    const a = await admin();
    const t = await teacher(a, 'first');
    const t2 = await teacher(a, 'second');
    const gone = (code: string) =>
      new Browser().refused('signup/student', pupil(code, 'Amal', true), 404, 'code');
    const cancelled = await invite(t.b);
    await t2.b.ok('invite/cancel', { code: cancelled }); // not theirs: nothing happens
    expect((await t.b.ok<TeacherHome>('teacher')).invites).toHaveLength(1);
    await t.b.ok('invite/cancel', { code: cancelled });
    await gone(cancelled);
    const blocked = await invite(t2.b);
    await a.ok('teacher/set', { id: t2.id, to: 'block' });
    await gone(blocked);
    const old = await invite(t.b);
    now = new Date(now.getTime() + 15 * 86_400_000);
    await gone(old);
  });

  it('only an accepted teacher makes invites, and not without end', async () => {
    const t = await teacher(await admin(), 'first');
    const s = await student(t.code, 'Nimali');
    await s.refused('invite/new', { consent: true }, 403, 'role');
    await new Browser().refused('invite/new', { consent: true }, 401, 'signin');
    for (let i = 0; i < 60; i++) await invite(t.b);
    await t.b.refused('invite/new', { consent: true }, 429, 'invites');
  });

  it('under 16 in a new class: the new teacher needs the letter too', async () => {
    const a = await admin();
    const t = await teacher(a, 'first');
    const t2 = await teacher(a, 'second');
    const b = new Browser();
    await b.ok('signup/student', pupil(await invite(t.b), 'Kasun', true));
    await b.ok('leave', {});
    await b.refused('join', { code: t2.code }, 403, 'invite');
    const r = await b.ok<{ me: Me }>('join', { code: await invite(t2.b) });
    expect(r.me).toMatchObject({ classStatus: 'active', teacherName: 'Teacher second' });
  });

  it('five wrong PINs lock the name for 15 minutes, for the right PIN too', async () => {
    const t = await teacher(await admin(), 'first');
    await student(t.code, 'Nimali');
    const b = new Browser();
    for (let i = 0; i < 5; i++)
      await b.refused('login', { username: 'nimali', secret: '111222' }, 403, 'login');
    await b.refused('login', { username: 'Nimali', secret: '402918' }, 429, 'locked');
    now = new Date(now.getTime() + 16 * 60_000);
    await b.ok('login', { username: 'NIMALI', secret: '402918' });
  });

  it('a name locked by a stranger: its owner can still change the PIN on their own phone', async () => {
    const t = await teacher(await admin(), 'first');
    const own = await student(t.code, 'Nimali');
    const b = new Browser();
    for (let i = 0; i < 5; i++)
      await b.refused('login', { username: 'nimali', secret: '111222' }, 403, 'login');
    await own.ok('password', { old: '402918', secret: '593024' });
    // and guessing the old PIN there has its own limit
    for (let i = 0; i < 5; i++)
      await own.refused('password', { old: '111222', secret: '402918' }, 403, 'login');
    await own.refused('password', { old: '593024', secret: '402918' }, 429, 'locked');
  });

  it('a PIN reset and a blocked teacher sign every device out', async () => {
    const a = await admin();
    const t = await teacher(a, 'first');
    const s = await student(t.code, 'Nimali');
    const id = await accept(t.b, 'Nimali');
    const { secret } = await t.b.ok<{ secret: string }>('student/reset', { id });
    expect((await s.ok<{ me: Me | null }>('me')).me).toBeNull();
    await s.ok('login', { username: 'Nimali', secret });
    await a.ok('teacher/set', { id: t.id, to: 'block' });
    expect((await t.b.ok<{ me: Me | null }>('me')).me).toBeNull();
    await t.b.refused('login', { username: 'first', secret: PASS }, 403, 'blocked');
    await s.refused('ask', Q, 403, 'class');
  });

  it('stores no PIN, password or session in the clear', async () => {
    const t = await teacher(await admin(), 'first');
    const s = await student(t.code, 'Nimali');
    const all = JSON.stringify([
      await rows('SELECT * FROM users'),
      await rows('SELECT * FROM sessions'),
    ]);
    expect(all).not.toContain('402918');
    expect(all).not.toContain(PASS);
    expect(all).not.toContain(s.jar.pg_ask);
  });

  it('refuses a post from another site, and unknown paths', async () => {
    const b = new Browser();
    const r = await b.send('logout', {}, { origin: 'https://evil.test' });
    expect(r.status).toBe(403);
    expect((await b.send('constructor', {})).status).toBe(404);
    expect((await b.send('toString')).status).toBe(404);
  });
});

describe('the admin', () => {
  it('needs a longer password, and can set a new one with the setup code', async () => {
    const b = new Browser();
    const form = { username: 'owner', code: 'setup-code' };
    await b.refused('setup', { ...form, password: 'thirteen char' }, 400, 'form');
    await b.ok('setup', { ...form, password: PASS });
    // forgotten: the code and the same username; every other device is signed out
    const other = new Browser();
    await other.ok('setup', { ...form, password: 'another long password' });
    expect((await b.ok<{ me: Me | null }>('me')).me).toBeNull();
    await b.refused('login', { username: 'owner', secret: PASS }, 403, 'login');
    await b.ok('login', { username: 'owner', secret: 'another long password' });
    // without the code on the server, nobody can
    env = { ASK_DB: db, ASK_PEPPER: 'pepper' };
    await other.refused('setup', { ...form, password: PASS }, 403, 'code');
  });

  it('a stranger who keeps guessing cannot lock the owner out', async () => {
    const a = await admin();
    const stranger = new Browser();
    for (let i = 0; i < 5; i++)
      await stranger.refused('login', { username: 'owner', secret: 'guess' }, 403, 'login');
    await stranger.refused('login', { username: 'owner', secret: PASS }, 429, 'locked');
    a.forget('pg_ask');
    await a.ok('login', { username: 'owner', secret: PASS });
    // but the known browser is limited as well
    a.forget('pg_ask');
    for (let i = 0; i < 5; i++)
      await a.refused('login', { username: 'owner', secret: 'guess' }, 403, 'login');
    await a.refused('login', { username: 'owner', secret: PASS }, 429, 'locked');
  });

  it('can close asking for everybody; reading stays open', async () => {
    const a = await admin();
    const t = await teacher(a, 'first');
    const s = await student(t.code, 'Nimali');
    await accept(t.b, 'Nimali');
    await t.b.refused('pause', { on: true }, 403, 'role');
    await a.ok('pause', { on: true });
    expect((await a.ok<AdminHome>('admin')).paused).toBe(true);
    expect((await s.ok<{ me: Me }>('me')).me.paused).toBe(true);
    await s.refused('ask', Q, 403, 'paused');
    expect(await board()).toEqual([]);
    await a.ok('pause', { on: false });
    await s.ok('ask', Q);
  });

  it('sees who has waited longest, and where students get stuck', async () => {
    const a = await admin();
    const t = await teacher(a, 'first');
    await teacher(a, 'second');
    const s = await student(t.code, 'Nimali');
    await accept(t.b, 'Nimali');
    const asked = now.toISOString();
    await s.ok('ask', Q);
    await s.ok('ask', { ...Q, step: 7 });
    now = new Date(now.getTime() + 3 * 86_400_000);
    await s.ok('ask', { ...Q, step: 7 });
    const [first] = (await t.b.ok<TeacherHome>('teacher')).questions;
    await t.b.ok('question/publish', { id: first!.id, text: Q.text, answer: 'Because.' });
    // the admin's sign-in lasts one day only
    await a.ok('login', { username: 'owner', secret: PASS });
    const home = await a.ok<AdminHome>('admin');
    expect(home.totals).toEqual({ students: 1, asked: 3, answered: 1, sharing: 0 });
    expect(home.teachers.map((x) => [x.username, x.waiting, x.oldest, x.answered])).toEqual([
      ['first', 2, asked, 1],
      ['second', 0, null, 0],
    ]);
    expect(home.stuck[0]).toMatchObject({ exp: 'exp26', step: 7, questions: 2 });
    expect(home.teachers[0]!.lastDay).toBe('2026-12-22');
  });
});

describe('questions', () => {
  let a: Browser, t: Awaited<ReturnType<typeof teacher>>, s: Browser;
  const queue = async () => (await t.b.ok<TeacherHome>('teacher')).questions;
  beforeEach(async () => {
    a = await admin();
    t = await teacher(a, 'first');
    s = await student(t.code, 'Nimali');
    await accept(t.b, 'Nimali');
  });
  const publish = async (answer = 'So that its temperature stays the same.') => {
    await s.ok('ask', Q);
    const id = (await queue()).find((x) => x.status === 'waiting')!.id;
    await t.b.ok('question/publish', { id, text: Q.text, answer });
    return id;
  };

  it('nothing is public before the teacher publishes it; then anyone reads it, without a name', async () => {
    await s.ok('ask', Q);
    expect(await board()).toEqual([]);
    const id = (await queue())[0]!.id;
    await t.b.ok('question/publish', {
      id,
      text: 'Why boil the water?',
      answer: 'To keep θ steady.',
    });
    const got = await board(); // a browser that never signed in
    expect(got).toEqual([
      {
        id,
        exp: 'exp26',
        stage: 'heat',
        step: 3,
        text: 'Why boil the water?',
        answer: 'To keep θ steady.',
        votes: 0,
        voted: false,
      },
    ]);
    expect(JSON.stringify(got)).not.toContain('Nimali');
  });

  it('another class’s teacher cannot see or touch the question', async () => {
    const other = await teacher(a, 'second');
    await s.ok('ask', Q);
    const id = (await queue())[0]!.id;
    expect((await other.b.ok<TeacherHome>('teacher')).questions).toEqual([]);
    await other.b.refused('question/publish', { id, text: 'Hello there', answer: '' }, 404, 'gone');
    await s.refused('question/publish', { id, text: 'Hello there', answer: '' }, 403, 'role');
  });

  it('one doubt counts once per student, and orders the unanswered ones', async () => {
    const s2 = await student(t.code, 'Kasun');
    await accept(t.b, 'Kasun');
    const first = await publish('');
    now = new Date(now.getTime() + 1000);
    const second = await publish('');
    await s2.ok('vote', { id: second });
    await s2.ok('vote', { id: second });
    expect((await board(s2)).map((q) => [q.id, q.votes, q.voted])).toEqual([
      [second, 1, true],
      [first, 0, false],
    ]);
    expect((await queue()).map((q) => q.id)).toEqual([second, first]);
    await new Browser().refused('vote', { id: first }, 401, 'signin');
    await s2.ok('vote', { id: second, on: false });
    expect((await board(s2))[0]!.votes).toBe(0);
  });

  it('a report hides a post until an adult has looked, once', async () => {
    const id = await publish();
    const anyone = new Browser();
    await anyone.ok('report', { id, reason: 'unsafe' });
    expect(await board()).toEqual([]);
    expect((await a.ok<AdminHome>('admin')).questions.map((q) => q.reports)).toEqual([['unsafe']]);
    await t.b.ok('question/keep', { id });
    expect(await board()).toHaveLength(1);
    await anyone.ok('report', { id, reason: 'unsafe' });
    expect(await board()).toHaveLength(1); // seen again by the teacher, but it stays up
    expect((await queue())[0]!.reports).toEqual(['unsafe']);
    await t.b.ok('question/remove', { id });
    expect(await board()).toEqual([]);
  });

  it('"this is wrong" does not hide the answer, and a correction settles it', async () => {
    const id = await publish();
    await s.ok('report', { id, reason: 'wrong' });
    expect(await board()).toHaveLength(1);
    await t.b.ok('question/publish', { id, text: Q.text, answer: 'A better answer.' });
    expect((await queue())[0]!.reports).toEqual([]);
    expect((await board())[0]!.answer).toBe('A better answer.');
  });

  it('refuses contact details from students and teachers alike', async () => {
    await s.refused('ask', { ...Q, text: 'Call me on 077 123 4567 please' }, 422, 'phone');
    await s.ok('ask', Q);
    const id = (await queue())[0]!.id;
    await t.b.refused(
      'question/publish',
      { id, text: Q.text, answer: 'Join my telegram class' },
      422,
      'social',
    );
  });

  it('limits how much one student can send', async () => {
    for (let i = 0; i < 5; i++) await s.ok('ask', Q);
    await s.refused('ask', Q, 429, 'waiting');
  });

  it('a worrying question goes first, and to the admin', async () => {
    await s.ok('ask', Q);
    now = new Date(now.getTime() + 1000);
    expect(await s.ok('ask', { ...Q, text: 'I want to die, nothing works' })).toMatchObject({
      urgent: true,
    });
    expect((await queue())[0]!.urgent).toBe(true);
    expect((await a.ok<AdminHome>('admin')).questions).toHaveLength(1);
  });

  it('a declined question tells the student why, and nobody else', async () => {
    await s.ok('ask', Q);
    const id = (await queue())[0]!.id;
    await t.b.refused('question/decline', { id, reason: 'your fault' }, 400, 'form');
    await t.b.ok('question/decline', { id, reason: 'duplicate' });
    const { questions } = await s.ok<{ questions: MyQuestion[] }>('mine');
    expect(questions[0]).toMatchObject({ status: 'declined', reason: 'duplicate' });
    expect(await board()).toEqual([]);
  });

  it('deleting the account leaves no trace of the student', async () => {
    const id = await publish();
    await s.ok('ask', { ...Q, text: 'My own words, not published' });
    await s.ok('vote', { id });
    const uid = (await s.ok<{ me: Me }>('me')).me.id;
    await s.ok('delete', {});
    expect((await s.ok<{ me: Me | null }>('me')).me).toBeNull();
    expect(await board()).toHaveLength(1);
    const left = JSON.stringify([
      await rows('SELECT * FROM users'),
      await rows('SELECT * FROM questions'),
      await rows('SELECT * FROM votes'),
      await rows('SELECT * FROM sessions'),
    ]);
    expect(left).not.toContain(uid);
    expect(left).not.toContain('Nimali');
    expect(left).not.toContain('My own words');
  });

  it('writes down what teachers and the admin do', async () => {
    const id = await publish();
    await t.b.ok('question/remove', { id });
    const { log } = await a.ok<AdminHome>('admin');
    expect(log.map((l) => [l.actor, l.action])).toEqual([
      ['first', 'remove'],
      ['first', 'answer'],
      ['first', 'accept'],
      ['owner', 'acceptTeacher'],
    ]);
  });
});

describe('shared results and feedback', () => {
  let a: Browser, t: Awaited<ReturnType<typeof teacher>>, s: Browser, id: string;
  beforeEach(async () => {
    a = await admin();
    t = await teacher(a, 'first');
    s = await student(t.code, 'Nimali');
    id = await accept(t.b, 'Nimali');
  });
  const result = (n: number, at = now) => ({
    id: `attempt-${n}`,
    exp: 'exp26',
    finishedAt: at.toISOString(),
    mode: 'practice',
    scores: { readings: 0.5, viva: 1 },
  });
  const view = () => t.b.ok<StudentView>(`student?id=${id}`);
  const earlier = () => new Date(now.getTime() - 86_400_000);
  const comment = { good: 'Careful readings.', next: 'Now try the graph again.' };

  it('nothing is kept unless the student switched sharing on', async () => {
    await s.refused('results', { results: [result(1)] }, 403, 'share');
    expect((await view()).results).toEqual([]);
    expect((await t.b.ok<TeacherHome>('teacher')).students[0]!.results).toBeNull();
    await t.b.refused('feedback/send', { id, ...comment }, 403, 'share');
  });

  it('shares from now on, and earlier results only when the student says so', async () => {
    await s.ok('share', { on: true });
    await s.ok('results', { results: [result(1), result(2, earlier())] });
    await s.ok('results', { results: [result(1)] }); // sent twice, kept once
    expect((await view()).results.map((r) => r.id)).toEqual(['attempt-1']);
    await s.ok('share', { on: true, earlier: true });
    await s.ok('results', { results: [result(2, earlier())] });
    expect((await view()).results.map((r) => r.id)).toEqual(['attempt-1', 'attempt-2']);
    expect((await t.b.ok<TeacherHome>('teacher')).students[0]!.results).toBe(2);
  });

  it('switching off, or leaving the class, deletes what was shared', async () => {
    for (const stop of ['share', 'leave']) {
      await s.ok('share', { on: true });
      await s.ok('results', { results: [result(1)] });
      expect(await rows('SELECT * FROM results')).toHaveLength(1);
      await s.ok(stop, { on: false });
      expect(await rows('SELECT * FROM results')).toEqual([]);
    }
    expect((await s.ok<{ me: Me }>('me')).me.shareFrom).toBeNull();
  });

  it('only the class teacher sees the results', async () => {
    await s.ok('share', { on: true });
    const other = await teacher(a, 'second');
    expect((await other.b.send(`student?id=${id}`)).status).toBe(404);
    expect((await s.send(`student?id=${id}`)).status).toBe(403);
    expect((await new Browser().send(`student?id=${id}`)).status).toBe(401);
    await other.b.refused('feedback/send', { id, ...comment }, 404, 'gone');
  });

  it('the admin sees every student, and the results of those who share', async () => {
    const other = await teacher(a, 'second');
    const quiet = await student(other.code, 'Ruwan');
    await s.ok('share', { on: true });
    await s.ok('results', {
      results: [
        result(1),
        { ...result(2), mode: 'exam', scores: { readings: 1, viva: 0 } },
        { ...result(3, new Date(now.getTime() + 1000)), exp: 'exp21i', scores: { graph: 0.25 } },
      ],
    });
    await t.b.ok('feedback/send', { id, ...comment });
    const seen = await a.ok<AdminStudents>('admin/students');
    expect(seen.active).toBe(1);
    expect(seen.practicals).toEqual([
      { exp: 'exp21i', students: 1, results: 1, exams: 0, skills: { graph: 0.25 } },
      { exp: 'exp26', students: 1, results: 2, exams: 1, skills: { readings: 0.75, viva: 0.5 } },
    ]);
    expect(seen.students).toMatchObject([
      { username: 'Nimali', teacher: 'Teacher first', classStatus: 'active', results: 3 },
      { username: 'Ruwan', teacher: 'Teacher second', classStatus: 'pending', results: null },
    ]);
    // nothing of the PIN or its hash
    expect(JSON.stringify(seen)).not.toMatch(/secret|\$/);
    const one = await a.ok<StudentView>(`student?id=${id}`);
    expect(one.results).toHaveLength(3);
    expect(one.feedback).toMatchObject([comment]);
    // only the admin; and through it only students
    for (const b of [t.b, s, quiet])
      expect(await b.send('admin/students')).toEqual({ status: 403, body: { error: 'role' } });
    expect((await new Browser().send('admin/students')).status).toBe(401);
    expect((await a.send(`student?id=${t.id}`)).status).toBe(404);
    // switched off: the admin's view is empty too
    await s.ok('share', { on: false });
    expect(await a.ok<AdminStudents>('admin/students')).toMatchObject({
      active: 0,
      practicals: [],
      students: [{ results: null }, { results: null }],
    });
    expect((await a.ok<StudentView>(`student?id=${id}`)).results).toEqual([]);
  });

  it('refuses results that are not well-formed', async () => {
    await s.ok('share', { on: true });
    for (const bad of [
      { ...result(1), scores: { readings: 7 } },
      { ...result(1), exp: '<b>' },
      { ...result(1), mode: 'cheat' },
      null,
    ])
      await s.refused('results', { results: [bad] }, 400, 'form');
    await s.refused('results', { results: Array(26).fill(result(1)) }, 400, 'form');
    expect(await rows('SELECT * FROM results')).toEqual([]);
  });

  it('feedback needs both halves, no contact details, and the admin can read it', async () => {
    await s.ok('share', { on: true });
    await t.b.refused('feedback/send', { id, good: comment.good, next: '' }, 400, 'form');
    await t.b.refused(
      'feedback/send',
      { id, good: comment.good, next: 'Call me on 0771234567' },
      422,
      'phone',
    );
    await t.b.ok('feedback/send', { id, ...comment });
    expect((await s.ok<{ me: Me }>('me')).me.newFeedback).toBe(1);
    const { feedback } = await s.ok<{ feedback: Feedback[] }>('feedback');
    expect(feedback).toMatchObject([{ ...comment, teacher: 'Teacher first', seen: false }]);
    await s.ok('feedback/seen', {});
    expect((await s.ok<{ me: Me }>('me')).me.newFeedback).toBe(0);
    expect((await a.ok<AdminHome>('admin')).feedback).toMatchObject([
      { ...comment, student: 'Nimali' },
    ]);
  });

  it('a teacher cannot delete feedback the student has shown to the admin', async () => {
    await s.ok('share', { on: true });
    await t.b.ok('feedback/send', { id, ...comment });
    const f = (await view()).feedback[0]!.id;
    await s.ok('feedback/report', { id: f });
    await t.b.refused('feedback/settle', { id: f, remove: true }, 403, 'reported');
    await t.b.refused('feedback/settle', { id: f }, 404, 'gone');
    expect((await a.ok<AdminHome>('admin')).feedback[0]!.reported).toBe(true);
    await a.ok('feedback/settle', { id: f, remove: true });
    expect((await s.ok<{ feedback: Feedback[] }>('feedback')).feedback).toEqual([]);
  });

  it('deleting the account deletes the results and the feedback', async () => {
    await s.ok('share', { on: true });
    await s.ok('results', { results: [result(1)] });
    await t.b.ok('feedback/send', { id, ...comment });
    await s.ok('delete', {});
    expect(await rows('SELECT * FROM results')).toEqual([]);
    expect(await rows('SELECT * FROM feedback')).toEqual([]);
  });
});

describe('safety checks', () => {
  it('finds ways to reach somebody', () => {
    for (const s of ['0771234567', '077 123 4567', '077-1234567', '+94 77 123 4567', '94771234567'])
      expect(findContact(`my number ${s}`), s).toBe('phone');
    for (const s of ['see www.x.y', 'https://a.b', 'tuition.lk', 'me@mail.com', 'I am @nimali_99'])
      expect(findContact(s), s).toBe('link');
    for (const s of ['add me on WhatsApp', 'my insta', 'වට්ස්ඇප් කරන්න', 'ටෙලිග්‍රෑම් එකට එන්න'])
      expect(findContact(s), s).toBe('social');
  });

  it('leaves physics alone', () => {
    for (const s of [
      'L = 3.39 × 10⁵ J kg⁻¹, so why is mine 3.12?',
      'I read 28.0, 31.5, 34.0, 36.5 and 38.0 °C',
      'n = 1.5168 at 38.6° and A = 60°',
      'E = 1.0832 V and 0.0012345 A',
      'Readings: 10 20 30 40 50 60 70 80 90 100',
      'S = 385 J kg-1 K-1. Is it copper?',
      'θ₁ සහ θ₂ අතර වෙනස අඩු වන්නේ ඇයි?',
    ])
      expect(findContact(s), s).toBeNull();
  });

  it('knows a weak PIN, a phone number as a name, and a Sinhala name', () => {
    expect(['000000', '123456', '987654', '12345', 'abcdef'].every(badPin)).toBe(true);
    expect(badPin('402918')).toBe(false);
    expect(['ab', '0771234567', 'a@b.com', 'x'.repeat(21), '<b>hi</b>'].every(badUsername)).toBe(
      true,
    );
    expect(['නිමාලි', 'ශ්‍රී', 'Kasun 07', 'star_girl'].some(badUsername)).toBe(false);
    expect(looksUrgent('මට මැරෙන්න හිතෙනවා')).toBe(true);
    expect(looksUrgent('Why does the current die away?')).toBe(false);
  });
});
