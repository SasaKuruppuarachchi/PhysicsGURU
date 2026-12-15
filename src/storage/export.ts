/** "Export my results (JSON)": a stand-in for teacher sync. Runs fully offline (Blob download). */
import { ATTEMPT_SCHEMA, type AttemptRecord } from './attempt';

export interface ExportFile {
  format: 'physicsguru-attempts';
  schema: typeof ATTEMPT_SCHEMA;
  appVersion: string;
  exportedAt: string;
  attempts: AttemptRecord[];
}

export function exportPayload(attempts: AttemptRecord[]): ExportFile {
  return {
    format: 'physicsguru-attempts',
    schema: ATTEMPT_SCHEMA,
    appVersion: __APP_VERSION__,
    exportedAt: new Date().toISOString(),
    attempts,
  };
}

export function exportFileName(date = new Date()): string {
  return `physicsguru-results-${date.toISOString().slice(0, 10)}.json`;
}

export function downloadJson(name: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
