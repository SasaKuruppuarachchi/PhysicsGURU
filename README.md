# PhysicsGURU

A free, offline-first 3D virtual physics lab for Sri Lankan G.C.E. A/L students, Sinhala first.
By default buttons and game words are in everyday English and all teaching is in Sinhala
("සිංහල + English"); full Sinhala and English are in Settings. See `docs/LANGUAGE.md`.
All 16 practicals of the sheets are built, each with a short theory film and a longer animation. It is
an installable PWA that works in airplane mode after one online visit.

**Using the app, and how accounts work: [docs/GUIDE.md](docs/GUIDE.md)** (සිංහල: [docs/GUIDE.si.md](docs/GUIDE.si.md)).

## Setup

Needs Node 22+ and pnpm (`npm i -g pnpm`).

```sh
pnpm install
pnpm dev          # development server, also on your LAN (--host)
```

## Scripts

| command                                       | what it does                                              |
| --------------------------------------------- | --------------------------------------------------------- |
| `pnpm dev`                                    | Vite dev server on `0.0.0.0:5173` (no service worker)     |
| `pnpm build`                                  | type-check and build the production PWA into `dist/`      |
| `pnpm preview`                                | serve `dist/` on `0.0.0.0:4173` (with service worker)     |
| `pnpm lint`                                   | ESLint + Prettier check                                   |
| `pnpm format`                                 | Prettier write                                            |
| `pnpm test`                                   | Vitest unit tests (physics, instruments, scoring, flow)   |
| `pnpm test:e2e`                               | Playwright tests against the build (run `pnpm build` 1st) |
| `pnpm icons`                                  | regenerate PWA icons from `branding/logo.png`             |
| `node scripts/perf.mjs http://localhost:4173` | fps / draw calls, with 4× CPU throttle (needs preview)    |
| `node scripts/screenshot.mjs <url> <out.png>` | one screenshot                                            |

Before every commit: `pnpm lint && pnpm test && pnpm build`.

## Try it on a phone (and offline)

1. Put the phone and the computer on the same Wi-Fi.
2. On the computer: `pnpm build && pnpm preview`. Vite prints a `Network:` address such as
   `http://192.168.1.20:4173`.
3. Open that address in Chrome on the phone and wait a few seconds: a "ready to work offline"
   message appears when everything is cached.
4. Optional: install it (Chrome menu → _Install app_ / _Add to Home screen_; on iPhone use
   Safari → Share → _Add to Home Screen_).
5. Turn on airplane mode and open the app again: the home screen and the whole experiment work.

Note: browsers only allow service workers on `https://` or `localhost`. On a plain LAN address
some phones refuse to install or cache the app. If so, either use Chrome on Android with
`chrome://flags/#unsafely-treat-insecure-origin-as-secure` set to the LAN address, or connect the
phone by USB and use port forwarding (`chrome://inspect` → _Port forwarding_ 4173 →
`localhost:4173`), so the phone opens `http://localhost:4173`.

To see the frame rate on a phone, open the app with `?debug=1` (fps, frame time and draw calls
appear in the corner). The same flag shows the developer panel: skip to any stage, auto-fill a
stage, camera and speed controls. Add `&seed=123` for a repeatable attempt.

## How it fits together

- `src/sim/` — pure TypeScript physics (deterministic from a seed, fixed 0.05 s step), instruments,
  calculation and both error formulas, mistakes, scoring. No React, three or DOM.
- `src/engine/` — shared lab machinery: stage contract and flow, session slice, lab shell, driver,
  experiment registry.
- `src/apparatus/` — shared 3D apparatus with named moving parts (swappable for glTF models).
- `src/experiments/exp26/` — stages, scene layout, config, Sinhala/English text.
- `src/ui/`, `src/app/`, `src/storage/`, `src/i18n/` — HTML UI, screens, IndexedDB + export, text.

All words are HTML (no text inside WebGL), so Sinhala is shaped by the browser. Rendering reads
the simulation; it never owns physics values. Details: `docs/ARCHITECTURE.md`; choices and
reasons: `docs/DECISIONS.md`; questions for the teacher: `docs/OPEN_QUESTIONS.md`; measured
performance and bundle size: `docs/PERFORMANCE.md`.

## Add a new experiment

The full guide, with the review checklist every experiment must pass, is
[`docs/EXPERIMENT_PLAYBOOK.md`](docs/EXPERIMENT_PLAYBOOK.md). In short:

1. Write its model in `src/sim/` (pure TS, seeded, fixed step) with accuracy tests in
   `tests/unit/` (the result must come out right for an ideal procedure, and each mistake must
   push it the physically expected way).
2. Create `src/experiments/<id>/`: `content.ts` (config, questions), `locales/si.json` (master
   keys, drafted strings marked `"_review": true`) and `en.json`, a scene layout that reuses
   `src/apparatus/` components, and one `StageModule` per stage (see
   `src/engine/stages.ts`), each with an `autoFill` for tests.
3. Register it in `src/engine/registry.ts` and add a card on the home screen; it is loaded as
   its own chunk, so the home screen stays small.
4. Name its apparatus groups `part:<id>` and declare `LAYOUT_RULES`; give every stage a
   `useWaitingFor` and an `autoFill`. `tests/e2e/review-rules.spec.ts` then checks it
   automatically; add its own flows in `tests/e2e/`.

## Hosting

Cloudflare Pages static hosting by direct upload (`pnpm build && npx wrangler pages deploy dist`),
with `wrangler.toml` and `public/_headers`. The first deploy (Phase 0 runs on pages.dev), updates,
rollback and how to share the app with testers: `docs/DEPLOY.md`. Phase 1 adds Workers + D1 for
class codes and sync.

## Privacy

No accounts, analytics or trackers. The only network call is a 🐞 tester report, sent when the
tester taps Send (Phase 0 tests, D64; it waits on the device while offline). Results stay on the
device (IndexedDB) until the student exports them.
