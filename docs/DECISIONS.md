# Decisions

Short records of choices and why. Newest at the bottom. To change a decision, add a new entry that
names the one it replaces.

## D1 — 2026-12-15 — TypeScript 6.0.x, not 7.0

TypeScript 7 (native compiler) is `latest`, but typescript-eslint 8.x supports only `<6.1`.
We use 6.0.x so type-aware linting works. Revisit when typescript-eslint supports TS 7.

## D2 — 2026-12-15 — Own tiny typed i18n instead of i18next

~60 lines, no runtime dependency (saves ~15 KB gzip). Sinhala JSON is the master key set, so keys
are type-checked. Entries may be `{ text, _review: true }`, which gives the teacher a review list
straight from the files. Fallback: selected language → English → key.

## D3 — 2026-12-15 — idb instead of Dexie

We store one object type (attempts) with a couple of indexes; idb is ~1 KB and enough.

## D4 — 2026-12-15 — No router library

A handful of screens held in a zustand store. The app is always served from `/`, which keeps the
service-worker navigation fallback trivial and works offline.

## D5 — 2026-12-15 — Service worker: prompt for updates, but claim clients on first install

`registerType: 'prompt'` so a new version waits for the student to tap "reload" (never reloads
mid-experiment). `clientsClaim: true` so the very first visit is already controlled: without it a
student who goes offline before reloading could not load the lazily loaded experiment chunk.

## D6 — 2026-12-15 — Fonts: only the Sinhala and Latin subsets, weights 400 and 700

Fontsource ships many subsets; importing only `sinhala-400/700` and `latin-400/700` keeps the
precache at ~100 KB of fonts (woff2).

## D7 — 2026-12-15 — The lab sheet scan stays out of git

`refarances/` is git-ignored at the user's request. The brief's section 6–8 is the source of truth;
the scan was read to confirm terminology, the procedure and the precautions list.
