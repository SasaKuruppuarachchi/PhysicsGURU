# Performance and size (end of Phase 0, 2026-12-16)

Measured with `scripts/perf.mjs` against the production build (`pnpm build && pnpm preview`):
Chromium via Playwright, phone viewport 412 × 915 CSS px, device pixel ratio 2.625 (the app caps
rendering at 1.5, lite 1.0), worst-case scene: everything placed, burner lit, heater boiling with
steam, simulation at ×30. Each figure is the mean of five 1-second samples after 3 s settling;
"worst p95" is the worst 95th-percentile frame time of those samples. The 60 fps ceiling is the
display refresh (rAF), not the app.

| setup                                    | view       | fps | mean frame ms | worst p95 ms | draw calls | triangles | DPR |
| ---------------------------------------- | ---------- | --- | ------------- | ------------ | ---------- | --------- | --- |
| GPU, no throttle, full                   | overview   | 60  | 16.7          | 16.8         | 81         | 7684      | 1.5 |
| GPU, no throttle, full                   | zoom steam | 60  | 16.7          | 16.8         | 25         | 3588      | 1.5 |
| GPU, CPU 4×, full                        | overview   | 60  | 16.7          | 17.3         | 81         | 7684      | 1.5 |
| GPU, CPU 4×, full                        | zoom steam | 60  | 16.7          | 17.4         | 25         | 3588      | 1.5 |
| GPU, CPU 4×, lite                        | overview   | 60  | 16.7          | 17.3         | 61         | 5348      | 1   |
| GPU, CPU 4×, lite                        | zoom steam | 60  | 16.7          | 17.2         | 7          | 1256      | 1   |
| SwiftShader (software GPU), CPU 4×, full | overview   | 47  | 21.2          | 45.5         | 81         | 7684      | 1.5 |
| SwiftShader (software GPU), CPU 4×, full | zoom steam | 31  | 32.0          | 64.3         | 24         | 3586      | 1.5 |
| SwiftShader (software GPU), CPU 4×, lite | overview   | 60  | 16.7          | 17.2         | 60         | 5336      | 1   |
| SwiftShader (software GPU), CPU 4×, lite | zoom steam | 60  | 16.7          | 17.3         | 6          | 1254      | 1   |

GPU = NVIDIA RTX 3090 through ANGLE/OpenGL: this shows the **CPU** side under the 4× throttle
(the brief's test) but says nothing about a phone GPU. SwiftShader renders on the CPU and is a
pessimistic stand-in for a weak phone GPU: full mode is at the 30 fps budget when zoomed, lite
mode is comfortably inside it. Lite mode is suggested automatically when frame time is poor.

**Not tested:** a real low-end Android phone (no device here). Please try one: open the app
with `?debug=1` to see fps, frame time and draw calls in the corner.

Start-up (Pixel 5 emulation, GPU, cold cache, local server): home interactive 152 ms (CPU 1×) /
234 ms (CPU 4×); tap "Start" → first measured 3D frame 1.55 s / 1.60 s (this includes up to 1 s
of the perf probe's sampling window, so the real time is shorter).

## Bundle (gzip)

| file                    | raw      | gzip     | loaded                                     |
| ----------------------- | -------- | -------- | ------------------------------------------ |
| index (app shell)       | 250.0 kB | 78.9 kB  | at start (React, zustand, idb, i18n, home) |
| Exp26 (three, R3F, lab) | 1072 kB  | 286.9 kB | on "Start" (prefetched on hover/focus)     |
| CSS (shell + Exp26)     | 15.6 kB  | 4.8 kB   |                                            |
| debug panel             | 2.1 kB   | 0.9 kB   | only with `?debug=1`                       |
| fonts (woff2, 4 files)  | 97.7 kB  | —        | Sinhala + Latin, 400 and 700               |

The home screen does not load three.js (checked: no `WebGLRenderer` in the index chunk).
Service-worker precache: 25 entries, 1.42 MB; after one online visit everything works offline
(Playwright test `tests/e2e/offline.spec.ts`).

Earlier numbers (milestone 3, same method): `docs/perf-milestone3.md`.
