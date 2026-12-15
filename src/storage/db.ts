/**
 * IndexedDB attempt store (idb). Finished attempts stay on the device; in Phase 1 the same records
 * are queued and synced. All functions swallow storage errors (private mode, quota) and report
 * them as false / empty so the experiment never breaks because saving failed.
 */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { migrate, type AttemptRecord } from './attempt';

interface PgDB extends DBSchema {
  attempts: { key: string; value: AttemptRecord; indexes: { startedAt: string } };
}

const DB_NAME = 'physicsguru';
const DB_VERSION = 1;
let dbp: Promise<IDBPDatabase<PgDB>> | null = null;

function db(): Promise<IDBPDatabase<PgDB>> {
  dbp ??= openDB<PgDB>(DB_NAME, DB_VERSION, {
    upgrade(d) {
      const s = d.createObjectStore('attempts', { keyPath: 'id' });
      s.createIndex('startedAt', 'startedAt');
    },
  });
  return dbp;
}

export async function saveAttempt(r: AttemptRecord): Promise<boolean> {
  try {
    await (await db()).put('attempts', r);
    return true;
  } catch {
    return false;
  }
}

/** Newest first. */
export async function listAttempts(): Promise<AttemptRecord[]> {
  try {
    const all = await (await db()).getAll('attempts');
    return all
      .map(migrate)
      .filter((x): x is AttemptRecord => x !== null)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  } catch {
    return [];
  }
}
