# Architecture

```
src/
  app/          shell: screens (home, settings, history), settings store, PWA hooks, install card
  i18n/         typed translator, si.json (master keys), en.json, ta.json (placeholder), glossary
  sim/          pure TS physics, instruments, calculation, error formulas, mistakes, scoring
  engine/       shared by all experiments: StageModule, flow (createFlow), session slice, LabShell,
                fixed-step driver, PerfProbe, experiment registry
  apparatus/    shared 3D apparatus (thermometer, balance, heater, calorimeter, …) + effects
  experiments/
    exp26/      content (config, viva, formulas), stages/, scene/, ui/, locales/, game & run stores
  ui/           shared HTML UI: number pad, SVG graph, stars, controls, sounds, styles
  storage/      attempt record (schema 1), IndexedDB store, JSON export
  debug/        ?debug=1 panel (lazy chunk, loaded only with the flag)
```

Data flow: **sim → stores → views**. `MixturesLab` (sim) is the only owner of physics values.
`useRun` (zustand) holds the lab and the apparatus state the student controls (placement, riders,
lid, pouring, stopwatch); `useGame` holds the attempt (stage, readings, mistakes, graph, calc,
viva, record). The 3D scene reads both every frame; HTML panels subscribe to them.

## Simulation (`src/sim`, pure TypeScript)

Deterministic from a 32-bit seed (mulberry32 with named sub-streams, `rng.fork(label)`), fixed step
`DT = 0.05 s` of simulated time, explicit Euler. Fast-forward only runs more steps per frame.

### Bodies and equations

| Body                    | Symbol | Equation                                                                      |
| ----------------------- | ------ | ----------------------------------------------------------------------------- |
| Heater water            | T_hw   | burner on: rises at 0.3 °C/s up to T_steam; off: relaxes to T_room (τ 1500 s) |
| Sample (in heater)      | T_s    | dT_s/dt = (T_hw − T_s)/τ_h                                                    |
| Sample thermometer bulb | T_th   | dT_th/dt = (0.5·T_hw + 0.5·T_s − T_th)/τ_th                                   |
| Chute                   | —      | T_s ← T_s − k_x·(t_pour + t_fall); fast pour may splash water                 |
| Sample (in water)       | T_s    | m_s·S·dT_s/dt = −K·(T_s − θ)                                                  |
| Calorimeter + water     | θ      | C·dθ/dt = K·(T_s − θ) − h·(θ − T_room) − P_evap + P_rad                       |

C = m_w·S_w + m_c·S_c·(0.6 + 0.4·wetted fraction); K = m_s·S/τ_mix when just stirred, decaying
to K/6 with τ 8 s after the last stir; P_evap = e·(θ − T_room + 4) with e = 0.03 W/K (lid on) or
0.25 W/K (lid off), and the evaporated mass P_evap/L is removed from the water;
P_rad = 1.6 W while the burner is on and the asbestos screen is missing. T_steam = 100 − altitude/300.

### Parameters (see `params.ts`, `materials.ts`; every value is labelled brief / textbook / estimated)

| Parameter                                        | Value                                   | Source                                        |
| ------------------------------------------------ | --------------------------------------- | --------------------------------------------- |
| S of copper, aluminium, brass, iron, lead, glass | 385, 900, 380, 450, 128, 840 J kg⁻¹ K⁻¹ | brief                                         |
| S_w, S_c (copper calorimeter)                    | 4200, 385 J kg⁻¹ K⁻¹                    | brief                                         |
| Room temperature                                 | 29 ± 1 °C                               | brief                                         |
| Tap water                                        | 1–2.5 °C below room                     | estimated                                     |
| τ_h (heater)                                     | 60–120 s by material                    | estimated                                     |
| τ_mix (stirred)                                  | 20–24 s                                 | estimated                                     |
| k_x chute loss                                   | 0.35 °C/s, fall 0.4 s                   | estimated (brief: 3 s ≈ 1–2 °C)               |
| h heat loss                                      | 0.33–0.48 W/K                           | estimated (brief: 0.5–1.5 °C fall in 4–5 min) |
| Calorimeter                                      | 50–80 g, 62 mm × 75 mm inside           | brief / estimated                             |
| Sample mass                                      | 70–480 g by material (m·S ≈ 50–95 J/K)  | estimated, see D9                             |
| Thermometers                                     | 0–110 °C / 0.5 °C, 0–50 °C / 0.1 °C     | brief                                         |
| Balance                                          | 0.01 g, 799.99 g                        | brief / estimated                             |

### Accuracy (ideal scripted procedure, 200 seeds per material)

| material  | mean error | min    | max    | mean rise |
| --------- | ---------- | ------ | ------ | --------- |
| copper    | −2.8 %     | −4.5 % | −0.8 % | 6.4 °C    |
| aluminium | −3.1 %     | −4.5 % | −1.5 % | 7.4 °C    |
| brass     | −2.9 %     | −4.3 % | −0.8 % | 6.3 °C    |
| iron      | −3.0 %     | −4.5 % | −1.6 % | 6.2 °C    |
| lead      | −3.0 %     | −4.9 % | −0.7 % | 5.0 °C    |
| glass     | −3.4 %     | −4.8 % | −2.1 % | 7.0 °C    |

The systematic ~−3 % comes from the sheet's (θ₁ + θ₂)/2 correction under-correcting a fast rise
and from the chute loss (D8). Mean effect of each mistake (paired with the ideal run, 90 attempts):

| mistake                                   | mean shift in S |
| ----------------------------------------- | --------------- |
| no cooling correction                     | −2.8 %          |
| early transfer (1 min after boiling)      | −7.1 %          |
| stopwatch 10 s late                       | −0.2 %          |
| poor stirring (every 60 s)                | −4.5 %          |
| lid off                                   | −1.6 %          |
| slow transfer (5 s)                       | −2.0 %          |
| no asbestos screen                        | +1.7 %          |
| overfilled to the rim (spill)             | +11.8 %         |
| fast dump 0.1 s (splash on most attempts) | +2.8 %          |
| parallax, eye 25° above, on θR            | +1.9 %          |

Model checks in `tests/unit/sim.accuracy.test.ts`: energy balance after mixing closes within 0.5 %;
running at DT/4 changes the true θ by < 0.02 °C and S by < 0.5 %.

### Calculation (`calc.ts`)

θ₁ = observed maximum; θ₂ = least-squares cooling line at t = 0; θm = (θ₁ + θ₂)/2;
S = [(m₂ − m₁)·S_w + m₁·S_c]·(θm − θR) / [(m₃ − m₂)·(θ_s − θm)].
Error formula behind `errorFormula: "sheet" | "corrected"` (default `corrected`, D11).
Hand-worked example used in the tests: m₁ = 60, m₂ = 160, m₃ = 260 g, θR = 28.0, θs = 100.0,
θm = 33.0 °C → C = 443.1 J/K, S = 330.67 J kg⁻¹ K⁻¹; corrected ΔS/S = 0.0494, sheet ΔS/S = 0.0087.

## 3D scene (`src/apparatus`, `src/experiments/exp26/scene`)

- **Apparatus** (shared): Thermometer, Heater (Nicholson, with chute and stopper), Burner (flame),
  Tripod + gauze, AsbestosScreen, Calorimeter (water, lid, stirrer, ghost level line), Balance
  (four beams, riders, pointer, pan), Stopwatch, Beaker (tilt + stream), Room (bench, wall, shelf,
  chart — one merged mesh), ClampStand, Effects (steam sprites, splash, instanced sample pieces).
- Each reads a **view** object (`views.ts`); the experiment's `ViewBinder` fills views from the
  simulation every frame. glTF replacements must expose the node names in `PART_NAMES`.
- **Textures** (`textures.ts`) are drawn in code with digits and ticks only: thermometer scales in
  tiles (≤ 2048 px each, 20–36 px per division), stopwatch face, beam markings, gauze, sprites.
- **Parallax** is real: the scale plane sits `scaleGapMm` behind the thread, and the reading view
  moves the eye up/down; the sim's `parallaxShift` uses the same geometry.
- **SimDriver** advances the sim in fixed 0.05 s steps (real time × speed 1/10/30).
- **CameraRig**: presets per stage (`cameras.ts`) fit a w × h region to any aspect, smooth
  exponential transitions, and a zoomed reading view that follows the thread top.
- **PerfProbe** publishes fps, p95 frame time and draw calls on `window.__pgPerf` and suggests lite
  mode after 3 slow seconds (> 40 ms per frame). Measured numbers: `docs/perf-milestone3.md`
  (`node scripts/perf.mjs`).

## Stage machine (`src/engine/stages.ts`, `flow.ts`, `session.ts`; exp26 binding: `exp26/flow.ts`)

An experiment is an ordered list of `StageModule`s:

| field             | meaning                                                                       |
| ----------------- | ----------------------------------------------------------------------------- |
| `camera`          | camera preset to move to on entry                                             |
| `titleKey` …      | instruction, hint (i18n keys in the experiment bundle)                        |
| `enter()`         | set up the stage (speed, positions, draw viva questions, build the record)    |
| `useWaitingFor()` | hook: what Next still waits for (an i18n key shown beside it), or null        |
| `beforeNext(c)`   | last checks; may ask `c('key')` (practice: a real question; exam: always yes) |
| `autoFill()`      | ideal actions, synchronous (debug skip-to-stage, unit and e2e tests)          |
| `review(et)`      | answers given, right values and reasons, shown after an exam only (D86)       |
| `Panel`           | the stage's controls in the bottom sheet / side panel                         |
| `Overlay`         | optional HTML over the 3D area (graph, lab notebook); the 3D view then pauses |
| `fullScreen`      | the Panel fills the screen (results)                                          |

Exp26 stages: `setup → m1 → m2 → heat → transfer → mix → m3 → graph → calc → viva → results`.
On entry a snapshot of lab + run + game state is stored; practice-mode "restart step" restores
it. `nextStage()` runs `beforeNext`, tags reading mistakes (outside one division, parallax eye
angle) and collects the lab's own mistake tags (splash, spill, early transfer, …), once per tag.

Hints after a wrong step (practice only, D87, D88): `ladder.ts` (tries, marks, unlocking), `stepHelp.ts`
(`createHelp`, one `help.ts` per practical), drawn by `ui/HelpedSteps.tsx`; `ui/Formulas.tsx` shows a
relation from its step's second hint on. The tries are kept when a step is started again (`flow.ts`).

Scores (`exp26/scoring.ts`, weights in `content.ts`): procedure = 1 − tag penalties − hints;
readings = share within tolerance; graph = 1 − graph tag penalties − wrong first θm;
calculation = share of the six steps right at the first check; viva = right answers / 5.
Stars 3/2/1 at ≥ 90/70/40 %; XP = 100 + 300·total + 50 for the precision badge.

## Attempt record and storage (`src/storage`)

`AttemptRecord` (schema 1, about 3 KB as JSON) is the Phase 1 sync payload: ids and versions, mode,
language, seed, altitude, the hidden truth (material, true S, masses, room and steam
temperature), every entered reading with its eye-level truth and eye angle, procedure timings,
graph choices, calculation entries and first-check result, viva answers, scores, stars, XP,
badge, mistakes (tag, stage, detail), hints, restarts, timestamps. It is saved to IndexedDB
(`physicsguru` → `attempts`) on the results screen; History lists it; "Export my results" writes
`{format: "physicsguru-attempts", schema, appVersion, exportedAt, attempts[]}` as a file.
Add fields only; bump `ATTEMPT_SCHEMA` and extend `migrate()` when the meaning must change.

## Tester reports (`src/feedback`, `functions/api/feedback.ts`, D64)

`FeedbackButton` (in `App`, fixed top right) opens the panel. While a lab is open, `LabShell`
registers a probe in `useFeedback` (experiment, step, mode, seed from the binding's `run` store,
hints, restarts, current keys, and the game and run stores for `pruneToJson`) and pauses the
scene while the panel is open. `outbox.ts` keeps reports in localStorage until
`POST /api/feedback` stores them (2xx, or a permanent 4xx); it retries on `online` and at start.
The Function checks the same `validateReport` and writes one D1 row per report id.

## Adding an experiment

1. `src/experiments/<id>/`: content/config, locales (si master keys), stage modules, scene
   layout reusing `src/apparatus` components (add new apparatus there, with named moving parts).
2. A sim model in `src/sim/` (pure TS, seeded, fixed step) with accuracy tests in `tests/unit`.
3. Register it in `src/engine/registry.ts` and add a home card; it loads as its own chunk.
4. Give every stage an `autoFill` so `?debug=1` skip-to-stage and the e2e run work.

The full guide and the review checklist: `docs/EXPERIMENT_PLAYBOOK.md`.

## Layout check (`src/apparatus/layoutCheck.ts`)

Top-level apparatus groups are named `part:<id>` (a nested part, e.g. the balance pan, sets
`userData.part`). With `?debug=1`, `<LayoutProbe>` publishes `window.__pgLayout()`: oriented boxes
for every mesh, and for every piece of a merged mesh (`mergeColored` keeps them in
`geometry.userData.pieces`), are tested pairwise, except pairs declared in the experiment's
`LAYOUT_RULES.touching`; each part must rest on one of its `supports` (bench, another part's top
or an inner floor marked `userData.floor`, or `held`), on its `userData.base` meshes if it has any; nothing may reach below the bench.
Non-solid effects carry `userData.noCollide`. `tests/e2e/review-rules.spec.ts` runs it in the
tray, half set up, and in every stage.
