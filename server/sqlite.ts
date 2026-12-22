/** Cloudflare D1's few calls over Node's own SQLite, for the tests and scripts/ask-dev.mjs. */
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { Db, Stmt } from './ask.ts';

export function openDb(file = ':memory:'): Db {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON'); // as D1 does
  const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
  const dir = new URL('../migrations-ask/', import.meta.url);
  const files = readdirSync(dir).sort();
  for (const f of files.slice(user_version)) db.exec(readFileSync(new URL(f, dir), 'utf8'));
  db.exec(`PRAGMA user_version = ${files.length}`);
  const stmt = (sql: string, v: SQLInputValue[]): Stmt => ({
    bind: (...values) => stmt(sql, values as SQLInputValue[]),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...v).changes) } }),
    first: async <T>() => (db.prepare(sql).get(...v) as T | undefined) ?? null,
    all: async <T>() => ({ results: db.prepare(sql).all(...v) as T[] }),
  });
  return {
    prepare: (sql) => stmt(sql, []),
    batch: async (list) => {
      db.exec('BEGIN');
      try {
        for (const s of list) await s.run();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
