# PhysicsGURU — conventions for Claude sessions

Free, offline-first 3D virtual physics lab for Sri Lankan G.C.E. A/L students (Sinhala first).
Phase 0 = Experiment 26 (specific heat capacity of a solid, method of mixtures). The full brief is
`docs/phase0-BREIF.md`; the original Sinhala lab sheet is `refarances/Scan document.pdf` (git-ignored).

## Stack

pnpm · Vite · React 19 · TypeScript (strict, 6.0.x — typescript-eslint does not support TS 7 yet) ·
three + @react-three/fiber + drei · zustand · idb · vite-plugin-pwa (Workbox) · Vitest · Playwright ·
ESLint + Prettier. Ask before adding any other major dependency. No analytics, trackers or runtime
network calls, except the 🐞 tester report sent when the tester taps Send (D64) and the "Ask a
teacher" board when somebody opens it (D77); links to other sites open only on a tap, outside the app
(D94); fonts are self-hosted via @fontsource.

## Folder rules

- `src/sim/` — **pure TypeScript only** (ESLint enforces: no React, three, DOM or app-layer imports).
  Deterministic from a seed, fixed timestep. Every physics value lives here.
- `src/engine/` — generic stage state machine and experiment registry (shared by all experiments).
- `src/apparatus/` — shared 3D apparatus components. Each takes props, exposes named moving parts,
  and can be swapped for a glTF model without touching game logic.
- `src/experiments/<id>/` — per-experiment content, stages, scene layout, scoring config, locales.
  Each stage is a `StageModule` (`src/engine/stages.ts`) with an `autoFill` for tests; the game
  store (`game.ts`) holds the attempt, the run store (`run.ts`) the lab and apparatus state.
- `src/ui/` — shared HTML UI (panels, number pad, SVG graph, toasts, theory intro player).
- `src/experiments/<id>/theory/` — the 3D theory intro (D72; exp26 is the example) and its detailed,
  self-paced version `study.tsx` (D78), listed in `src/engine/studies.ts`.
- `src/experiments/<id>/curious/` — "Still curious?" (D94; exp26 is the example): a page from everyday
  life to open questions, with "What if…?" tests on the practical's bench; listed in
  `src/engine/curious.ts`, shown by `src/ui/CuriousView.tsx`.
- `src/sound/` — effect sounds calculated in code (D83): `synth.ts` (waveforms, pure), `player.ts`,
  `film.ts`. A practical's cues are in its `sounds.ts` and `theory/sounds.ts`; exp26 is the example.
  Nothing is told by sound alone.
- `src/storage/` — typed, versioned attempt record (= future sync payload), IndexedDB, export.
  Add fields only; bump `ATTEMPT_SCHEMA` and extend `migrate()` for a change of meaning.
- `src/i18n/` — tiny typed translator; `si.json` is the master key set.
- `src/debug/` — `?debug=1` tools, loaded only when the flag is set.
- `src/feedback/` + `functions/api/feedback.ts` + `migrations/` — the 🐞 tester report (D64): panel,
  offline outbox, shared payload checks, the Pages Function and its D1 table.
- `src/ask/` + `server/ask.ts` + `functions/api/ask/` + `migrations-ask/` — "Ask a teacher" (D77):
  accounts and the moderated question board, behind `?ask=1` until it is opened. Checks that both
  sides need are in `src/ask/shared.ts`. **Every practical, its results and all answers stay open
  without an account**; no messages between people; no email or real name of a student.
- Tests: `tests/server` (the server on real SQLite), `tests/unit` (Vitest), `tests/e2e` (Playwright, runs against `pnpm build` output).

## Hard rules

- **The 3D view carries the lesson** (D67): fly the camera into the eye, eyepiece or scale; never
  swap the scene for a drawing.
- **No text inside WebGL.** All words are HTML/React overlays (Sinhala needs the browser's shaper).
  Instrument scale markings are canvas textures with digits only.
- **Rendering reads simulation state; it never owns physics values.**
- Time compression (fast-forward) only changes how many fixed sim steps run per frame.
- i18n: every visible string goes through `t()`. New Sinhala strings drafted by Claude get
  `"_review": true`. Use the glossary in `src/i18n/glossary.json` exactly. English is the fallback
  and dev language; `ta` is a placeholder.
- The default language is `sien` (සිංහල + English): app words in English, all teaching in Sinhala.
  Rules in `docs/LANGUAGE.md`; new app-chrome strings also get a short label in `sien.json`.
- Touch targets ≥ 44 px, body text ≥ 15 px at the default size (Settings → Text size, D65), never convey information by colour alone.
- Performance budgets: 30 fps on a low-end Android phone (check with Chrome 4× CPU throttle),
  DPR capped at 1.5 (1.0 in lite mode), lite mode = no shadows / fewer effects, few draw calls
  (reuse materials, merge static geometry), home screen does not load three.js.

## Commands

`pnpm dev` (LAN via --host) · `pnpm build` · `pnpm preview` · `pnpm lint` · `pnpm test` ·
`pnpm test:e2e` (after `pnpm build`) · `pnpm icons` (regenerate PWA icons from branding/logo.png) ·
`node scripts/demo/exp26.mjs <dir>` + `scripts/video.sh <in.webm> <out.mp4>` (demo video) ·
`node scripts/demo/register.mjs <dir>` (captioned videos: how a teacher and a student register) ·
`node scripts/screenshot.mjs <url> <out.png> [w h]` · `node scripts/scene-shots.mjs <url> <dir> [w h]
[click:<text>|tid:<testid>|wait:<ms>|shot:<name>]…` · `node scripts/perf.mjs <url>` ·
`node scripts/check-links.mjs` (do the links of "Still curious?" still open) ·
`node scripts/ask-dev.mjs` (after `pnpm build`: the app with the "Ask a teacher" server, locally).
`?debug=1` (+ `&seed=N`, `&theory=1` plays the intro) shows fps and the dev panel (skip to stage, auto-fill); it is a lazy chunk.
Stop only preview servers you started, by PID (a `pkill -f` pattern also matches your own shell).

## New experiments and review rounds

Follow `docs/EXPERIMENT_PLAYBOOK.md`: folder layout, workflow, and the **review checklist**
(the owner's review comments as rules; it is the definition of done). After each review round,
fix what was reported, add or sharpen the matching checklist rule, and automate it where a test
can see it (`tests/e2e/review-rules.spec.ts` runs for every experiment on the home screen).
Before the second experiment copies anything from exp26, extract it first (playbook section 7).

## Docs

`docs/ARCHITECTURE.md` (modules, stage machine, sim equations and parameters), `docs/DECISIONS.md`,
`docs/DEPLOY.md` (Cloudflare Pages deploy, sharing with testers, the later domain),
`docs/OPEN_QUESTIONS.md` (teacher), `docs/PERFORMANCE.md` (measured fps, bundle size),
`docs/EXPERIMENT_PLAYBOOK.md` (how to build and review an experiment), `docs/EXPERIMENTS_PLAN.md`
(the sheets for 21–37, shared pieces, build order). The brief
`docs/phase0-BREIF.md` is the user's file: never reformat it (it is in `.prettierignore`).

## Commits

`pnpm lint && pnpm test && pnpm build` must pass before every commit. Small, clear messages in the
imperative, prefixed with the area, e.g. `sim: add cooling correction fit`. Record notable choices
in `docs/DECISIONS.md` (dated; amend by adding a new entry that names the old one).
