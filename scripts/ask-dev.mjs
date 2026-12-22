#!/usr/bin/env node
/**
 * The built app together with the "Ask a teacher" server (D77) on this computer, to try the board
 * and for its browser tests. Nothing leaves the computer.
 *
 *   pnpm build && node scripts/ask-dev.mjs [--port 4320] [--memory] [--lan]
 *
 * Open http://localhost:4320/?ask=setup once to make the admin account; the setup code is printed.
 * Accounts and questions are kept in .ask-dev/ (git-ignored); --memory keeps nothing. --lan also
 * lets phones on the same Wi-Fi in, without encryption: use made-up names and PINs only.
 */
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleAsk } from '../server/ask.ts';
import { openDb } from '../server/sqlite.ts';

const args = process.argv.slice(2);
const memory = args.includes('--memory');
const port = args.includes('--port') ? Number(args[args.indexOf('--port') + 1]) : 4320;
const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const data = join(root, '.ask-dev');
if (!existsSync(join(dist, 'index.html'))) throw new Error('no dist/: run pnpm build first');

let secrets = { pepper: 'only-for-tests', code: 'setup' };
if (!memory) {
  mkdirSync(data, { recursive: true });
  const file = join(data, 'secrets.json');
  if (!existsSync(file)) {
    const fresh = { pepper: randomBytes(32).toString('hex'), code: randomBytes(6).toString('hex') };
    writeFileSync(file, JSON.stringify(fresh), { mode: 0o600 });
  }
  secrets = JSON.parse(readFileSync(file, 'utf8'));
}
const env = {
  ASK_DB: openDb(memory ? ':memory:' : join(data, 'ask.sqlite')),
  ASK_PEPPER: secrets.pepper,
  ASK_SETUP_CODE: secrets.code,
};

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  if (url.pathname.startsWith('/api/ask/')) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const r = await handleAsk(
      new Request(url, {
        method: req.method,
        headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'),
        ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
      }),
      env,
    );
    // several cookies are several headers: a plain object would keep one of them
    res.writeHead(r.status, {
      ...Object.fromEntries(r.headers),
      'set-cookie': r.headers.getSetCookie(),
    });
    return res.end(await r.text());
  }
  const path = join(dist, normalize(decodeURIComponent(url.pathname)));
  const file = path.startsWith(dist) && existsSync(path) && statSync(path).isFile() ? path : null;
  const send = file ?? join(dist, 'index.html');
  res.writeHead(200, {
    'content-type': TYPES[extname(send)] ?? 'application/octet-stream',
    'cache-control': 'no-cache',
  });
  res.end(readFileSync(send));
}).listen(port, args.includes('--lan') ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`http://localhost:${port}/?ask=1`);
  console.log(`first time: http://localhost:${port}/?ask=setup  setup code: ${secrets.code}`);
});
