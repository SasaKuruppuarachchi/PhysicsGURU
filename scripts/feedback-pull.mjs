#!/usr/bin/env node
/**
 * Pull tester reports (the 🐞 button, D64) from the D1 database and summarise them.
 *
 *   node scripts/feedback-pull.mjs [--since 2026-12-21] [--local]
 *
 * Writes feedback/<date>.json (all reports in full; the folder is git-ignored because reports
 * hold testers' own words) and feedback/<date>.md (grouped by experiment and step), and prints
 * the summary. --local reads the database of `wrangler pages dev` instead of the live one.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const local = args.includes('--local');
const si = args.indexOf('--since');
const since = si >= 0 ? args[si + 1] : '1970-01-01';
if (!/^\d{4}-\d{2}-\d{2}/.test(since)) throw new Error(`--since wants a date, got ${since}`);

const sql =
  'SELECT id, received_at, kind, text, nickname, app_version, lang, screen, exp, stage, report ' +
  `FROM feedback WHERE received_at >= '${since}' ORDER BY received_at`;
const out = execFileSync(
  'npx',
  [
    '-y',
    'wrangler@latest',
    'd1',
    'execute',
    'physicsguru-feedback',
    local ? '--local' : '--remote',
    '--json',
    '--command',
    sql,
  ],
  { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit'] },
);
const rows = JSON.parse(out)[0]?.results ?? [];
const reports = rows.map((r) => ({ ...r, report: JSON.parse(r.report) }));

const day = new Date().toISOString().slice(0, 10);
mkdirSync('feedback', { recursive: true });
writeFileSync(`feedback/${day}.json`, JSON.stringify(reports, null, 2));

const ICON = { bug: '🐞', confusing: '😕', idea: '💡' };
const groups = new Map();
for (const r of reports) {
  const key = r.exp ? `${r.exp} · ${r.stage ?? '?'}` : `(${r.screen})`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(r);
}
const count = (k) => reports.filter((r) => r.kind === k).length;
const lines = [
  `# Tester reports since ${since} (${local ? 'local' : 'live'})`,
  '',
  `${reports.length} reports: 🐞 ${count('bug')} · 😕 ${count('confusing')} · 💡 ${count('idea')}` +
    ` · ${new Set(reports.map((r) => r.nickname).filter(Boolean)).size} named testers` +
    ` · builds: ${[...new Set(reports.map((r) => r.app_version))].join(', ')}`,
  '',
];
for (const [key, list] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
  lines.push(`## ${key} (${list.length})`, '');
  for (const r of list) {
    const w = r.report.where ?? {};
    const at = [
      w.step ? `step ${w.step}/${w.steps}` : '',
      w.mode ?? '',
      w.seed !== undefined ? `seed ${w.seed}` : '',
      w.feedback ? `feedback ${w.feedback}` : '',
    ]
      .filter(Boolean)
      .join(', ');
    lines.push(
      `- ${ICON[r.kind] ?? r.kind} ${r.text.replace(/\s+/g, ' ')}` +
        `  _(${r.nickname ?? 'anon'}, ${r.received_at.slice(0, 16)}, ${r.app_version}` +
        `${at ? '; ' + at : ''}; ${r.report.viewport}; id ${r.id})_`,
    );
  }
  lines.push('');
}
const md = lines.join('\n');
writeFileSync(`feedback/${day}.md`, md);
console.log(md);
console.log(`\nfull reports: feedback/${day}.json`);
