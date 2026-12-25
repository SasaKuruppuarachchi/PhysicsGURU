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

## D8 — 2026-12-16 — Sim parameters tuned within the brief's realism limits

Pass rules were fixed before tuning (brief §6). First runs gave a −4.5 % mean bias (glass −6 %),
failing ±5 %. Bias budget: the sheet's (θ₁+θ₂)/2 correction under-corrects by ~3.5 % (the rise is
fast, ~80 s to the peak, so most heat is lost near the peak excess, while the correction adds only
half the extrapolation), and the chute loss gives ~1.4 %. Changes, all still inside the brief:
chute loss 0.35 °C/s (3 s + 0.4 s fall ≈ 1.2 °C), heat-loss coefficient 0.33–0.48 W/K (median fall
0.6 °C over 4.5 min), tap water 1–2.5 °C below room, glass mixing τ 24 s (small pieces are
water-film limited, not conduction limited), larger samples (5–7 °C rise). Result: mean −2.8 to
−3.4 %, worst −4.88 % over 1200 ideal runs. The ~3 % low bias is a real feature of the sheet's
method and is listed in OPEN_QUESTIONS.md as a teaching point. Slower mixing made it worse.

## D9 — 2026-12-16 — Sample masses: larger than the brief's example range

The brief says "e.g. 60–150 g". Lead (S = 128) needs 320–480 g to give a 5 °C rise that a 0.1 °C
thermometer can measure well; copper/brass 140–240 g; aluminium/glass 70–110 g. The four-beam
balance therefore reads up to 799.99 g (100 g beam 0–700 g).

## D10 — 2026-12-16 — Thermometer bulb leads the sample bulk while heating

The sample thermometer reads between the steam-heated tube and the pieces (weight 0.5, τ 8 s). So
before steady state the thermometer reads higher than the pieces, and an early transfer gives a
too-low S, as the brief expects. At steady state both equal the steam temperature.

## D11 — 2026-12-16 — Corrected error formula: factor-by-factor worst case

ΔS/S = ΔC/C + ΔR/R + ΔM/M + ΔF/F with R = θm − θR, F = θs − θm, ΔR = 2·0.1 °C,
ΔF = 0.5 + 0.1 °C, ΔW = ΔM = 2·0.01 g, ΔC = S_w·ΔW + S_c·Δm. This is the method A/L students use
(sum of relative errors), and it equals the partial-derivative worst case because θm's terms
1/R + 1/F appear in both. The sheet formula is kept literally behind `errorFormula: "sheet"`.

## D12 — 2026-12-16 — No drei for now

The scene needs only basic geometry, a hand-written camera rig and its own perf probe, so
@react-three/drei was removed (it was unused). Re-add it if a later feature needs it.

## D13 — 2026-12-16 — Scene architecture

Apparatus components read mutable view objects (`src/apparatus/views.ts`) inside `useFrame`; a
binder copies simulation state into them every frame, so animation never re-renders React and
the 3D layer never owns physics values. Moving parts are named groups (`PART_NAMES`) so a glTF
model with the same node names can replace any component. Static props are merged into one
vertex-coloured mesh per prop. The camera uses a view offset so the subject stays in the part of
the screen the stage panel does not cover (bottom 40 % in portrait, right 38 % in landscape).
The react-hooks immutability rule is off for 3D folders, since R3F mutates objects in useFrame.

## D14 — 2026-12-16 — Stage engine and stage panel

Each stage is a `StageModule` (`src/engine/stages.ts`): camera preset, title/instruction/hint
keys, `enter`, `useCanAdvance`, `beforeNext(confirm)`, `autoFill` (debug and tests) and a React
`Panel`. On entering a stage a snapshot of the lab, run and game state is stored, so practice
mode can "restart this step". Practice-mode confirmations ("you have not placed the screen —
continue?") are safety nets that teach; in exam mode every confirmation answers yes and the
mistake is simply recorded. Mistakes are recorded once per tag (first stage and detail kept).
The panel is a bottom sheet (40 % height) in portrait and a side panel (38 % width) in
landscape, matching the camera view offset (D13). On narrow panels (container query < 470 px)
the hint and restart buttons show icons only (with translated aria-labels), and the stage
instruction can be folded away so the controls fit on short landscape screens.

## D15 — 2026-12-16 — Procedure and readings scores

Procedure score = 1 − Σ per-tag penalties (CONFIG.procedurePenalty, each tag once) − hints used
× 0.02 (at most 0.1), clamped to 0..1. Readings score = share of readings within tolerance:
masses balanced and within 0.01 g, scale readings within one division of an eye-level reading
(0.5 °C steam, 0.1 °C calorimeter). A missing m₁/m₂/m₃ or θR counts as wrong. The penalty
values are estimates for the teacher to review (OPEN_QUESTIONS Q2).

## D16 — 2026-12-16 — Graph, calculation, viva and results (stages 8–10)

- **Everything is checked against the student's own numbers.** The graph uses the entered θ–t
  readings; the calculation checker computes the expected value of each step from the entered
  m₁, m₂, m₃, θR, θs and the student's accepted θm. A careful calculation on poor readings is
  marked right; poor readings are scored under "readings".
- **Graph:** tap θ₁ (must be a highest reading), then ≥ 2 cooling points; least-squares line,
  extrapolated to t = 0 → θ₂ (2 d.p.); the student then enters θm = (θ₁ + θ₂)/2 (± 0.06 °C).
  Entering θ₁ itself tags `no_cooling_correction`. In practice mode wrong picks/entries are
  tagged and the student tries again; in exam mode they are accepted and carried on.
  θ₁/θ₂ values are shown in the legend, not on the plot, so labels never hide points.
- **Calculation:** six steps (sample mass, water mass, fall, rise, S, ΔS). Tolerances: masses
  ± 0.006 g, temperature differences ± 0.06 °C, S ± 1 %, ΔS ± 5 % (rounding of many terms).
  Only the first "Check" counts for the score (share of steps right); later checks only help.
- **Shown result:** S ± ΔS on the results screen is computed correctly from the student's own
  readings and θm (not their typed S), so an arithmetic slip costs calculation stars but does not
  hide what the experiment measured. The typed values are kept in the record (`calc.entered`).
- **Viva:** 8 questions written from the sheet's precautions; 5 drawn per attempt by seed
  (forked RNG stream, so the physics draws do not change).
- **Results** is a full-screen stage; the attempt record is built on entry and saved to
  IndexedDB (`physicsguru` / `attempts`, keyPath id). Export = Blob download of
  `{format, schema, appVersion, exportedAt, attempts[]}`; no network. The 3D view stops
  rendering (`frameloop="never"`) while the graph, notebook or results cover it.
- Maths notation (formulas, units, symbols) is not translated; it is the same in every language.

Check (engineering): 300 auto-filled attempts through the UI logic path (`tests/unit`
probe; readings → graph fit → θm → calculation) give S error mean −2.7 %, range −4.6 % to −0.8 %
(per material means −2.5 to −3.1 %), consistent with the sim-only test. With the corrected ΔS
formula the precision badge is earned in 274/300 perfect runs; with the sheet formula
(ΔS/S ≈ 0.9 %) it would almost never be (OPEN_QUESTIONS Q1).

## D17 — 2026-12-16 — Polish (game feel)

- Sounds are synthesised with WebAudio (`src/ui/sound.ts`): no audio files, nothing to
  precache. OFF by default; turning them on in Settings plays a sample cue. Cues: right/wrong
  feedback, new stage, results fanfare.
- Stage panel content slides in on each stage; results stars pop in one category after
  another, then the precision badge; XP counts up. `prefers-reduced-motion` turns all of it off
  (global CSS rule; the XP counter shows the final value at once).
- Total XP is shown on the home screen (from IndexedDB) and opens the history.
- The "new version — reload" toast is not shown during an experiment (a reload would lose the
  attempt); it appears on the next visit to home/settings/history. Information-only toasts
  ("ready to work offline") have `pointer-events: none` so they never block a tap.
- The install card also appears on the results screen, where "installing keeps your results
  safe" matters most (it hides itself once installed or dismissed).
- Exam mode (stub): a header chip shows it; hints, restarts, practice confirmations, viva
  explanations and retry-on-wrong are off.

## D18 — 2026-12-16 — Look-around camera, thermometer look button, floating calorimeter fix

Feedback from the first PC test:

- **Camera:** the stage's preset stays the home view; the student adds an offset
  (`src/apparatus/viewControls.ts`): drag = orbit, right-/Shift-drag or two fingers = pan,
  wheel/pinch = zoom towards the pointer, double-click/double-tap or ⟲ = back to the preset.
  Speeds use the visible part of the canvas (the stage panel covers the rest); limits: yaw ±69°,
  never below bench level, zoom 0.25–2.4×, look-at point kept over the bench. A new stage resets
  the offset. Dragging an apparatus in set-up claims the pointer first; a drag that ends on the
  burner is not a tap. No new dependency (own ~200 lines instead of OrbitControls, which would
  fight the preset transitions and the apparatus drags).
- **Reading the thermometer:** a "🔍 Look at the thermometer" button is always available in the
  heating, transfer and mixing stages (before, the scale could only be seen when a reading was
  due). In practice mode an approximate live value in whole degrees is shown next to it (hidden
  while a reading is being entered, hidden in exam mode); the exact value must still be read
  off the scale. Note: the steam thermometer's tolerance is one 0.5 °C division, so in practice
  mode this hint makes its readings easy — a teacher question (OPEN_QUESTIONS Q13).
- **Floating calorimeter:** the carry animation added a fixed lift every frame while the
  calorimeter was > 2 cm from its target; at 60 fps that lift balanced the smoothing ~2.5 cm
  above the tripod and never settled (at 30 fps it did, so the software-rendered screenshots
  looked right). The lift is now a function of the remaining horizontal distance (arc), exactly
  zero on arrival at any frame rate. Checked on a GPU at 60 fps.
- Heater and overview presets were raised so the whole steam thermometer (top ≈ 0.61 m) fits
  below the header in portrait, landscape and desktop windows.

## D19 — 2026-12-16 — Taps only reach objects that are drawn

- Bug (reported): in set-up, a tap anywhere on the bench placed the Bunsen burner, then tried
  the Nicholson heater. Cause: each apparatus has a hidden highlight box whose size was only
  set while it was visible, so when hidden it stayed a 1 m unit cube; three.js ray-tests hidden
  meshes, and the burner's cube was the nearest hit.
- Fix: the highlight is sized from the start, and the Canvas uses an event filter
  (`src/apparatus/pickFilter.ts`) that drops hits on objects that are hidden or inside a hidden
  group. Any future hidden helper mesh is covered too.
- Regression test: e2e "taps on empty parts of the bench place nothing" (fails on the old build).
- The look-around hint now spans the canvas width in portrait (it had shrunk to a round blob),
  uses 16 px text, and hides while an app toast occupies the same spot.

## D20 — 2026-12-16 — Default language "සිංහල + English" (sien)

- Request: everyday English for app words, teaching in the selected language.
- Evidence (docs/research/sinhala-english-ui.md): low-English smartphone users asked for English
  keywords and native-language instructions (Karusala et al., CHI 2018); Google's Indian-language
  playbook says avoid formal "academic" translations and mixed scripts within a string; Sri
  Lankan users borrow English IT terms widely; mother-tongue science teaching is supported. No
  study of Sinhala UI labels exists, so this is a design choice to test (Q14).
- Implementation: a new language `sien`, first and default. Its bundles (`src/i18n/sien.json`,
  `src/experiments/exp26/locales/sien.json`) hold only English labels and two re-worded Sinhala
  sentences; lookup is sien → si → en → key. `<html lang>` stays `si`; `enLang()` marks English
  labels `lang="en"`. Rules in docs/LANGUAGE.md, enforced by tests/unit/sien.test.ts.
- Settings persist version 1 → 2: stored `si` (the old default) becomes `sien`. Pure Sinhala is
  still available; a student who picks it keeps it.
- Symbols added in components for shorter labels (▶ Start, 📊 My results, ⚙️ Settings, 🏠 Home).
  "Precision badge" and "Try again" were split into a label key and a Sinhala sentence key.
  Removed the doubled ✓ in the "reading accepted" feedback.

## D21 — 2026-12-16 — Compact bottom sheet, number pad, balance tilt, pouring

- Feedback: the bottom panel hid controls below the fold, the number pad did not fit, "place"
  should be a move symbol with a green tick, the calorimeter should move with the balance, and
  the water seemed to spill.
- Bottom sheet (portrait): a 44 px grab bar on its top edge: swipe up to expand (header stays
  visible), down to collapse, tap to toggle; it collapses on each new stage. In the collapsed
  sheet the instruction is clamped to 3 lines (a tap expands). While a reading is typed the sheet
  grows to fit the pad. Tighter padding, 1rem titles, 44 px buttons, one line per balance beam.
  Body text stays at 16 px and touch targets at 44 px (CLAUDE.md hard rules).
- Number pad: 4 × 3 keys (7 8 9 ⌫ / 4 5 6 . / 1 2 3 0) with the value and ✕ in one row, so the
  value, every key and Confirm are on screen at once (e2e test).
- Setup list: a four-way-arrow move icon (aria-label "තබන්න") and a green ✓ once placed.
- Balance: the beams tipped the wrong way (pan heavier → pan up, pointer down), contradicting
  "pointer up = pan heavier". Fixed the sign; the calorimeter now rides on the pan.
- Pouring: the beaker lip was 3.6 cm from the calorimeter axis with a 3.1 cm inner radius, so the
  stream fell outside the wall, and the lid was still on. The lip is now over the water, clear of
  the thermometer and stirrer (unit test), and the lid is set aside on the bench during step 3.

## D22 — 2026-12-16 — Cross-sections with eye buttons; fading water marker

- Feedback: show a cross-section of the Nicholson heater and the calorimeter when the sample is
  ready to be released, so the student sees the transfer; a floating eye button next to each
  part where that view helps; fade the water-level marker in and out.
- Cross-section: one world clipping plane per apparatus (keeps the half nearer the default
  camera's back, z ≤ axis), swept in over about a second. Each apparatus clones its own
  materials (double-sided so the inner walls show) so other objects are never clipped. Inside
  the heater: the open sample tube, a funnel and the jacket water, drawn only while cut.
- Eye buttons are HTML (no text in WebGL), placed beside the part by projecting a 3D anchor
  each frame and written straight to the DOM (no React re-render). Steps: heater in step 4
  (heat), both in step 5 (transfer), calorimeter in step 6 (mix). Taking the lid off in step 5
  turns both on; the buttons turn them off. Hidden while a reading is being typed.
- The pieces now visibly leave the tube, slide down the chute and fall into the water; they
  are shown in the heater only while it is cut. Rendering only; the sim is unchanged.
- The water-level ghost ring fades (≈ 0.25 s) instead of popping.
- Transfer auto-fill does nothing once the sample is already in the calorimeter (debug skip
  after a manual transfer threw "sample already transferred").

## D23 — 2026-12-16 — "Physicsගුරු" in the Sinhala modes; interim logo

- Feedback: the "GURU" of the app name should be Sinhala in the Sinhala modes.
- New key `app.guru`: si "ගුරු" (sien inherits it), en "GURU". The home title is
  "Physics" (lang="en") + `app.guru`; the tab title and the install card use the same name
  (`install.title` takes `{{app}}`, so the sien string stays a plain English label).
  The web-app manifest name stays "PhysicsGURU": it is static and has one language.
- Logo (interim, "for now"): the project owner's image, cropped to its circle with a transparent
  outside, kept at branding/logo.png (outside public/, so the 230 KB source is not precached).
  `pnpm icons` builds the PWA icons from it into public/icons (black background for the
  maskable and Apple icons); the 56 px home-header copy is public/icons/logo-128.webp (webp is
  now precached). Replaces the teal SVG logo of the first milestone.
- Tagline: "අතථ්‍ය විද්‍යාගාරය" becomes "Virtual Labs" in the sien mode (feedback). The tagline is
  now `app.subject` + `app.labs`, so the English words are a separate label (lang="en") and no
  sien string mixes scripts. Pure Sinhala keeps "අතථ්‍ය විද්‍යාගාරය"; en reads "A/L Physics Virtual Labs".
- The debug panel also shows the steam thermometer's true reading (`steam=`), for demos.

## D24 — 2026-12-16 — Stopwatch beside the beaker with a 2D face; stirrer turned; About screen

- Feedback: the beaker and the stopwatch overlapped; show the stopwatch running at the side
  after the release; the stirrer went through the heater's chute outlet; add an (i) About with
  creator credits and a portfolio link.
- Stopwatch moved right of the beaker (centres 11 cm apart, both 3.2 cm in radius). While it
  runs (until the graph step) a small 2D face (SVG, 60 s per turn, as on the bench stopwatch)
  with mm:ss.s digits sits at the top right of the 3D view; it replaces the header chip.
- Stirrer: the user suggested turning the calorimeter about 15°, but the outlet axis was 0.8 mm
  from the rod and the chute radius is 12 mm, so 15° moves the rod only 4.4 mm. The rod is turned
  65° towards the back (only the stirrer: the body is round and the lid has no holes; the
  thermometer stays in its clamp). Unit test: rod-to-chute-axis distance > chute + rod radius
  - 3 mm (now 4.5 mm).
- About screen from an (i) button on the home header: app name and tagline, "Created by" with the
  creator's portfolio photo (256 px webp, round crop in CSS, bundled: no runtime network call)
  linking to the portfolio (opens in a new tab only when tapped), a no-tracking line and the
  main libraries. The creator's name stays in Latin letters until a Sinhala spelling is given.

## D25 — 2026-12-16 — Concept credit and the creator's Sinhala name (amends D24)

- The creator's name in Sinhala is "සසංක කුරුප්පු ආරච්චිගේ" (given by the creator; replaces the
  Latin-letters placeholder of D24 in the si and sien modes).
- New About section "Concept & Educational Content" (si: "සංකල්පය සහ අධ්‍යාපනික අන්තර්ගතය"):
  Ranjan Jayarathna (රන්ජන් ජයරත්න), linking to his Facebook page; shown above "Created by".
- Photo: the requested Facebook photo is behind a login wall and could not be downloaded, so the
  portrait from the logo stands in (public/credits/concept.webp, cropped to the inner disc).
  Replace that file with the real photo (square, 256 px) when it is available.

## D26 — 2026-12-16 — Real photo for the concept credit (amends D25)

- The About screen lists "Created by" first, then "Concept & Educational Content", as compact
  cards (64 px round photo beside heading, name and link) so the whole screen fits a phone.
- The concept credit now uses the photo supplied by the owner (source kept at
  branding/ranjan.jpg, cropped around the face to public/credits/concept.webp, 256 px),
  replacing the logo portrait stand-in of D25.

## D27 — 2026-12-16 — Step 3 without the marker ring; calorimeter drag (amends D22)

- Owner: the yellow water-level ring is not needed in step 3. Practice mode now states the
  level to fill to now (in cm below the rim), and the level line turns red with "⚠ too much
  water" (text as well as colour) when the level would end less than 1 cm below the rim once
  the sample is in, and shows "✓ level is right" (weigh button highlighted) inside 1–1.5 cm.
  Exam mode shows neither. The Calorimeter apparatus keeps its optional ghost line, unused.
- Next in step 3 still opens only once m₂ is weighed: the step records that mass. A line under
  the level now says so, because a correct level with a disabled Next looked like a fault.
- The calorimeter could only be tapped into place in set-up; a mouse drag on it orbited the
  camera. It now shares the drag-to-place code of the other set-up items.

## D28 — 2026-12-16 — What to do after an overflow in step 5

- Owner asked what a student should do after "water overflowed" in step 5. Before, nothing
  said, and "Restart step" could not help: the step 3 level was still too high, so the same
  transfer overflowed again.
- Now an explanation follows the warning. Practice mode: the masses and heat balance are wrong;
  refill from step 3, or carry on and see the error in the results; a button "Fill the water
  again (from step 3)" (with a confirm) restores the attempt as it was on entering step 3 (the
  real lab redo: the sample is wet, so it is heated again too). It counts as a restart; the
  overflow is not kept as a mistake, since that run's masses are thrown away. Exam mode: the
  overflow is recorded as a mistake; carry on.
- For this the game store keeps the snapshot taken on entering each stage (`snapshots`), not
  only the current one; `redoFrom(id)` in `flow.ts` restores one.

## D29 — 2026-12-16 — A system for the next experiments: playbook, checks, shared pieces

- Owner: "develop a layout and a system so that when new experiments come you can implement them
  well in accordance with the comments you got from me with regard to reviews".
- `docs/EXPERIMENT_PLAYBOOK.md`: folder layout, workflow, the stage contract, and a review
  checklist with one rule per owner comment (where it came from, how it is checked), demo-video
  rules and the way to grow the checklist after each review round.
- Engine: `useCanAdvance(): boolean` is replaced by `useWaitingFor(): Waiting` (an i18n key or
  null); the panel shows the reason beside a disabled Next, so Next can no longer be blocked
  silently. Exp26 got a reason for every stage (`wait.*`; this replaces the step 3 line of D27).
- `src/apparatus/placement.ts` (`usePlaceDrag`): one drag/tap-to-place for every set-up item.
- `src/apparatus/layoutCheck.ts` + `LayoutProbe`: intersections, floating and sinking checked on
  the real meshes (oriented boxes per piece) against each experiment's `LAYOUT_RULES`. Its first
  run found, and this entry fixes: the heater's chute through the bench and the asbestos screen
  in the tray (the heater now waits turned, chute back, leaning on its chute tip), the
  calorimeter tripod's tray spot on the stopwatch (moved forward), the stopwatch 5 mm into the
  bench (raised), the balance pan's fixed stem poking through the heavy pan (the stem now moves
  with the pan), and the opened stopper dropping into the calorimeter beside the thermometer (it
  is now lifted aside).
- `tests/e2e/review-rules.spec.ts`: for every experiment on the home screen and every stage:
  layout clean, touch targets ≥ 44 px, text ≥ 15 px in paragraphs and ≥ 12 px in labels (the
  sizes in use after the owner asked for a smaller UI; CLAUDE.md's 16 px body rule is stricter,
  open question for the owner), nothing wider than the panel, no silent disabled Next. Checked
  that it fails when the stopwatch is put back into the bench.
- Demo video tooling is in the repo: `scripts/demo/lib.mjs`, `scripts/demo/exp26.mjs`,
  `scripts/video.sh`.
- Not done yet, on purpose: moving exp26's panel, flow and shell into shared code. With one
  experiment the seams would be guesses; the playbook (section 7) lists what to extract first
  when the second experiment starts.

## D30 — 2026-12-18 — Shared lab pieces moved out of exp26 (playbook section 7)

Before the second experiment, the generic parts of exp26 moved to `src/engine` and `src/ui`:
`createFlow` (enter, next, restart, redo, hint, start, skip), a session slice that each
experiment's game store spreads (`sessionDefaults`), the `LabShell` with a `LabBinding` passed by
React context, the generic `StagePanel`, the fixed-step `createDriver`, `PerfProbe` with a small
`useLabView` store (view reset, lite suggestion), `ReadingEntry`, `EyeStrip`, `StopwatchHud`,
`useScreenAnchors`, and `lab.css`. Panel and shell strings moved to the common bundle.
Why a slice in the experiment's own store, not a second store: every exp26 component that reads
`useGame((s) => s.stage)` keeps working, and one snapshot covers both parts. Mistakes, readings
and the attempt record stay per experiment for now (their shape differs by experiment).

## D31 — 2026-12-18 — Attempt records per experiment; home screen by section

`AttemptRecord` is now a union of per-experiment branches (`Exp26Attempt`, …) over a shared
`AttemptBase` (ids, mode, language, seed, scores, stars, XP, mistakes, hints, times), told apart
by `experimentId`, which every record already had. Existing records keep their meaning, so
`ATTEMPT_SCHEMA` stays 1 (this amends the "becomes 2" in `docs/EXPERIMENTS_PLAN.md` 3.2). History
shows the experiment number and the per-experiment result line by narrowing on `experimentId`.
The home screen and the router are driven by `src/engine/registry.ts`: built experiments by
section (light, heat, electricity, in syllabus order), then one folded "coming soon" list of the
planned sheets with their titles as printed (Sinhala drafts marked `_review`). Section names stay
Sinhala in the mixed mode: they are physics topics, not app words.

## D32 — 2026-12-19 — Ice model for sheet 28 (latent heat of fusion), built with questions open

The owner asked to start building while the teacher's answers (Q15–Q19) and the numbering choice
are open, with each choice easy to change. `src/sim/iceLab.ts` (parameters labelled in
`src/sim/iceParams.ts`) follows the teacher's sheet: warm water (≈ 40 °C) cooled by stirring to
about room + 5 °C, blotted pieces added one at a time and pushed under, stop near room − 5 °C so
the heat from the room cancels. NIE 2017 no. 27 starts at room temperature instead; that is the
procedure option `startAbove: 0`, and the tests show it gives L about 10 % low, which is why the
sheet balances the range. Choices made in the model:

- Each piece stays at 0 °C and melts at h·A·θ. h·A = 1.5 W/K for a 2 g piece (forced convection
  h ≈ 1500 W m⁻² K⁻¹ over ≈ 10 cm², ≈ 50 s to melt at 30 °C). A first value of 0.75 W/K gave
  ≈ 100 s per piece; the water then sat longer below room than above it and L came out ≈ 5 %
  low. The value was changed because 100 s is too slow for a stirred piece, not to pass a test.
- Water on an unblotted piece (4–8 % of its mass) enters at 0 °C with no latent heat (L low);
  a piece let go above 1 cm may splash out a few drops (L high); a floating piece takes heat
  from the air; dew forms on the outer wall below the dew point (Magnus formula, room humidity
  55–70 %) and dries above it.
- The ideal procedure gives L within −3.1 % … +2.7 % (100 seeds); the remaining bias is the room
  exchange that the ±5 °C range does not cancel exactly, and evaporation between m₂ and m₃.
- Evaporation uses exp26's lid coefficients, so the same calorimeter behaves the same way.

## D33 — 2026-12-19 — More shared lab pieces before the second experiment

Before sheet 28 copies anything from exp26 (playbook section 7), these moved out too: the
balance rider controls and mass button, the thermometer read and look buttons, the zoomed
thermometer controls, the calculation-steps panel, the viva stage (`createVivaStage`), the
results cards, the camera rig with its preset maths, and the set-up `Placeable`. Their words
moved into a shared lab bundle, `src/i18n/lab/`, which each experiment's translator merges
under its own keys (`createExpTranslator`); exp26's calls did not change. `createFlow` takes an
optional `next(stage)` for repeated trials, and the panel header shows a note from the binding
(`useStageNote`, e.g. the trial number). An attempt's scores and stars are per category the
experiment has (`Partial` in `AttemptBase`; exp26 still has all five), so an experiment without
a graph has no graph star instead of a zero.

## D34 — 2026-12-19 — Sheet 28 built with the teacher's answers still open

Sheet 28 (latent heat of fusion of ice) is a playable experiment, built on the D32 model and
the D33 shared pieces, so that the teacher's answers become small edits. Every open choice is
one value, listed in OPEN_QUESTIONS Q20: the number of trials and the error method, the
temperature range around room temperature, and the number shown on the home screen. Choices
made for the build:

- Stages: set-up, room temperature θ, m₁, then per trial m₂ → θ₁ → ice (θ₂) → m₃, then the
  calculation, viva and results. The trial loop is the flow's `next` hook (D33). θ and m₁ are
  measured once.
- The calorimeter needs its wooden supports first (as the burner tripod does in exp26). Without
  them, the model's bench exchange makes L low (`missing_supports`).
- Pieces are handled one at a time: take with the tongs, blot on the filter paper (optional, a
  mistake to skip), and hold "lower" until the piece reaches the water. Letting go higher may
  splash. Practice mode asks before a piece goes in while the last one is still melting, and
  before θ₂ is read while ice remains.
- The lid stays on and lifts only while a piece goes in. Evaporation therefore stays small, and
  `lid_off` exists for a later option.
- No graph, so the attempt has four categories: procedure, readings, calculation and viva.
- A test now checks that every literal text key in an experiment's code exists in its English
  bundle or in the lab bundle (`tests/unit/locale-keys.test.ts`). The header title was missing
  in the first build: the screen showed the bare key "title".

## D35 — 2026-12-20 — Sheet 28: notices between trials, stopping after two, 1× after the melt

The owner asked for three changes, and that the app keep young students' attention so the
teaching lands:

- Between trials, a short notice over the scene: "✅ Trial 1 done · Starting trial 2", with
  progress dots (● done, ○ to do) and the star sound. It is passive (taps go through) and fades
  after 4.5 s. The shell shows it for any experiment (`notifyIn` in `src/engine/session.ts`).
- After trial 2 the student chooses: "Do trials 3–4" or "Go to the calculation". Stopping plans
  two trials (`procedure.trials`), and the calculation, the steps' score and ΔL (mean deviation
  over two) follow. There is no penalty, and the record keeps the choice
  (`procedure.trialsChoice`). The question says why more trials help (a more reliable mean and
  ΔL). The panel's yes/no question takes the experiment's own button words for a choice
  (`askChoiceIn`), without the ⚠. "Skip to" in the debug panel and the tests does all four.
- When the last piece in the water has melted, fast-forward goes back to 1× and a notice says
  so ("💧 All the ice has melted · Time is back to 1×: watch for the lowest temperature θ₂").
  From here the temperature turns, and θ₂ is its minimum, easy to miss at 30×. At 1× only the
  melt is told.

## D36 — 2026-12-20 — Sheet 30: the dew-point model and its checks

- **Vapour pressure:** one formula for the whole app, Buck (1996) over water [textbook]. It is
  within 0.05 % of the steam tables from 0 to 50 °C. `src/sim/vapour.ts` holds `svp`, its
  inverse and the table students read (0.1 °C rows, 3 decimals, 10–40 °C).
  `environment.dewPoint` now uses it too, so sheets 28 and 30 agree. The teacher's own table
  (Q21) can replace `svpTable` without touching the model.
- **Hidden air:** room temperature 29 ± 1 °C, drifting up 0–0.8 °C an hour. The vapour pressure
  is fixed by a humidity of 60–80 %, so the dew point is fixed and the room's RH falls a little
  as it warms. The "true RH" on the results is taken at the mean of the true room temperatures
  at the two θ readings.
- **Wall and film:**
  - The wall follows a lagged steady temperature between the water and the room, with an air
    film (stirred and still water, fan on and off).
  - The film grows or evaporates at a rate proportional to (vapour pressure − svp(wall)), and
    it shows once it is above a visible mass.
  - The appear and clear crossings are logged with the water temperature (the truths for T₂
    and T₁).
  - Breath adds a short-lived film when the student leans in without the glass sheet. Every
    parameter in `src/sim/dewParams.ts` is labelled [sheet] / [textbook] / [estimated].
- **Checks** (`tests/unit/dew.accuracy.test.ts`; pass rules written first, then two changed
  openly):
  - Energy balance within 0.5 %, and dt/4 within 0.05 °C. Determinism, and a hand check of the
    RH calculation.
  - Ideal procedure: the first rule was "T within ±0.3 °C of the dew point for all seeds", and
    97 of 100 seeds passed (worst −0.32, mean −0.17). It is now "≥ 95 within ±0.3, all within
    ±0.4, mean bias between −0.25 and 0". The bias is physical: cooling is faster than warming,
    so the wall lags more on the way down.
  - The ideal script had added pieces at 70 % melt. It now waits for the full melt plus 10 s of
    stirring, as the sheet says. The fan tag fired on the ideal run because the fan is on at the
    start, so the test switches it off first.
  - The fan and no-stirring rules now say "estimate lower" (and "or never reached in 2 h"), not
    "appears lower".
  - The app's own auto-filled run (`exp30.flow.test.ts`, 20 seeds): T within ±0.5 °C, R_H
    within ±3 points of the true value, full marks, no mistakes. Seen: T within 0.25 °C and R_H
    within 1 point on the first six seeds.
- **Procedure:**
  - The fan is on when the student comes in. They switch it off themselves; more than 10 s of
    fan with water in the calorimeter is `fan_on`.
  - The dry reference calorimeter and the glass sheet are optional. Leaving out the reference
    is asked about in practice and tagged `no_reference`. Without the sheet, leaning in close
    breathes on the wall.
  - T₂ read before the film is there is `film_not_yet`, or `breath_fog` if it was breath.
    Practice says so and does not keep the reading. More than 25 s after the true moment is
    `film_late` / `clear_late`.
  - Four trials. After the first, the student may go on to θ₂ (as sheet 28's offer, D35).

## D37 — 2026-12-20 — Teen tester, round 1 (sheet 28): what changed for every experiment

A subagent played sheet 28 as a 16–17-year-old student (memory: one tester per experiment).
What it found and what was done:

- **Controls under the footer:** the stage panel now scrolls its own part between the header
  and the footer, so no button sits under the footer line, with a soft shadow where there is
  more to scroll. The sheet has three heights (low, half, full); a tap on the instruction opens
  it half way.
- **Balance:**
  - The rows are a grid. The styles had been in `exp26.css`, so sheet 28's balance had none:
    they are now in `src/ui/lab.css`.
  - The pointer state and the riders' total Σ stay in view.
  - Holding + or − keeps stepping.
- **Fast-forward vs stirring:** while time runs faster than 1× with the thermometer in the
  water, the stirrer keeps stirring by itself, and the panel says so. A tap could not keep up
  at ×60, and the student was then marked for floating ice and poor stirring without warning.
  Sheets 28 and 30 only; sheet 26's stirring is unchanged.
- **θ₁ overshoot (sheet 28):**
  - At fast-forward, time goes back to 1× about 1 °C above the θ₁ target, with a notice.
  - The warnings say which way the student is off.
  - The θ₂ target now mirrors the student's own θ₁: θ − (θ₁ − θ). Starting a little low is no
    longer a dead end, and that symmetry is what the method needs.
  - θ₂ is checked against its target with the same tolerance as θ₁.
- **Viva:**
  - The right answer was the longest option in 23 of 24 questions. The wrong options in sheets
    26, 28 and 30 were rewritten as plausible misconceptions of similar length.
  - The options are shown in a seeded shuffled order (`optionOrder`).
  - `tests/unit/viva-balance.test.ts` keeps both rules: right ≤ 1.2 × the longest wrong, and the
    longest in at most half of the questions.
- **Calculation:** the number pad's row with the step's number and name stays in view, the pad
  has ✕, and it scrolls into view when opened.
- **Notices:** a tap dismisses them (one covered the notebook).
- **Thermometer view:** it looks a little to the right of the thread, so the scale and its
  numbers sit left of centre, clear of the eye control and the tip.
- **Words:**
  - "රසදිය කඳ" (mercury) became "ද්‍රව කඳ", because the column is drawn red (Q21 asks which).
  - The camera hint says "double-tap" in English too.
  - "Export … (JSON)" became "Save my results as a file".
  - The history shows L as (3.39 ± 0.08) × 10⁵ with "true value …", and no stray "·".
- **Motivation:** each home card shows the best score with stars, and the results have a "Next:
  Experiment N →" button.
- **Scene:** the lid now rides straight up the thermometer and stirrer stems instead of tilting
  in mid-air. The sheet 28 set-up and ice cameras are closer.
- **Not done yet:**
  - An L value after each trial: it would give away the calculation.
  - A built-in calculator.
  - "Auto-do" for repeated steps.
  - Phrasing mistake advice from the student's own result.
  - The pouring beaker "through the rod": it is behind the rod, seen through the glass.

## D38 — 2026-12-20 — Sheet 33: circuit platform, straight-line graph and the metre bridge

- **Circuit solver (`src/sim/circuit.ts`):**
  - Nodal analysis. Cells are Norton sources; resistors and keys are conductances. Every node
    has a 1e-12 S leak, so an unconnected part does not make the matrix singular.
  - Power balance (delivered = dissipated) holds to 3e-10 relative on 50 random bridges.
  - The first run missed the 1e-9 rule by a factor of 2.6. The cause: the jockey's two wire
    pieces had a 1e-7 Ω floor, which made the matrix stiff. Now, when a piece would be under
    1 µΩ, the jockey sits on the nearer node instead (a shift of at most 5e-5 cm). The rule was
    not changed.
- **Bridge model (`src/sim/bridgeLab.ts`):**
  - A wire of 100 one-centimetre segments, with end resistances of 0.2–1.2 cm of wire [estimated].
  - Dragging the jockey wears the segments it covers.
  - The Leclanché cell polarises while k₂ is closed and recovers with τ = 90 s [estimated].
  - The galvanometer needle is a damped oscillator (1.2 s period) with stop pins at 1.1 × full
    scale. A first touch with a target above 2 × full scale counts as a slam.
- **Checks (`tests/unit/bridge.accuracy.test.ts`, pass rules written first):**
  - The bisection balance matches the end-corrected formula within 0.01 cm (100 seeds × 3 R′).
  - The ideal procedure over 100 seeds:
    - every reading within 0.069 cm of the balance (rule: 0.15);
    - R from the least-squares graph within 3.72 % (rule: 4 %);
    - R with the true end corrections within 0.47 % (rule: 0.5 %).
      So the bias is the end corrections and nothing else.
  - Needle at dt and dt/4 within 0.05 division.
  - The ΔG hand value in the test was first written wrong (Σres² 0.107, not 0.1); the code was
    right.
- **Straight-line graph (`src/ui/LineGraph.tsx`, shared):**
  - The axes start at the origin, so the intercept is visible.
  - The student drags two handles, P₁ and P₂, which snap to a fiftieth of a tick. A tenth of a
    tick was tried first: the snap alone then gave up to 3 % gradient error on a short rise.
  - Score: full marks within 2 % of the least-squares gradient, none from 10 %. Practice mode
    asks before keeping a line more than 5 % off.
- **Sheet 33 flow:**
  - set-up: the box must go in the left gap, else `swapped_gaps`, refused;
  - wiring on a diagram (tap two terminals). Equivalent circuits pass: k₂ on either side of the
    cell, and G and the protective resistor in either order and either way round. The first
    problem is named against the circuit the student seems to be building;
  - for each R′, "set R′" then "balance and read l", repeated 6 times (the offer to go on comes
    after 4). The galvanometer dial and a magnified scale under the jockey stay in view;
  - a table where the student works out the first row; the notebook fills in the rest;
  - graph, then the calculation: G and C from the handles, R = 100 G, ΔR = (ΔG/G)·R;
  - viva and results.
  - After the first balance, the notice gives R ≈ R′(100 − l)/l so that the next R′ values keep
    l near the middle.
- **Mistakes, live in practice mode:**
  - the needle slamming (k₁ closed far from balance);
  - the jockey dragged;
  - k₂ closed for over 120 s;
  - k₁ closed at the first touch after a new R′ (`no_protection`);
  - a balance outside 30–70 cm;
  - a reading away from the balance.
- **Review rule added:** `review-rules.spec.ts` now fails on any page error. A selector that
  returned a new array every call crashed the set-R′ step (React #185), and a blank page passed
  every other rule.
- Shared pieces for sheets 32–37: `src/ui/circuit.tsx` (dial, plug box, key, jockey strip,
  magnified scale, wiring board), `src/apparatus/MetreBridge.tsx`, `src/ui/RepeatButton.tsx`
  (moved out of the balance controls).

## D39 — 2026-12-20 — Teen tester, round 2 (sheet 30): what changed

A subagent played sheet 30 as a 16–17-year-old student (memory: one tester per experiment).
What it found and what was done:

- **Fast-forward and the dew:**
  - Time no longer drops to 1× when each piece of ice melts, and there is no toast. The tester
    needed 18 pieces in one trial, so the toast came 18 times and kept undoing ×60.
  - Instead, time goes back to 1× once per stage, with a notice, when the wall is about to
    change: while cooling when the film from the air reaches 30 % of the visible amount and is
    growing; while warming when it falls below twice the visible amount and is shrinking.
    This only happens at fast-forward, so the notice never tells a careful student at 1× when
    to read; the student still has to see the film and read T₂ or T₁.
  - New option "Auto: next piece when the last has melted" (after the first piece by hand). It
    follows the sheet's one-piece-at-a-time rule and stops once the film is visible.
  - This replaces the exp30 part of D37's "back to 1× once the ice has melted". Sheet 28 keeps
    it: there the melt is the event the student waits for.
- **Room drift capped at 1 °C** (`roomDriftMax` [estimated]). Uncapped, a long ×60 wait let
  the room drift several degrees. Open question Q21.12.
- **Dew look:** a thin film first dulls the shine of the polished wall; the white frost look
  appears only once the film is heavy (`Calorimeter.tsx`). The tester saw "instant heavy dew".
- **Vapour table on a phone:**
  - The table scrolls in its own box, both ways, at up to half the screen height, with the
    °C column and the tenths row kept in view.
  - The notebook can no longer grow wider than the panel (`min-width: 0`). It had been 578 px
    wide on a 390 px phone and hid the T₁ column.
  - A tap on a value marks its row and column and shows "26.4 °C → 3.44 kPa" above the table
    (a reading aid only, nothing is recorded).
  - The notebook table styles moved to `src/ui/lab.css` (sheets 28 and 33 use them too;
    rule T2).
- **Number pad in the calculation:** it now scrolls so that its end (Confirm) is in view. The
  value row with the step's name is sticky, so it stays in view too.
- **Overlays:** the reading tip over the zoomed thermometer goes away after 6 s; ℹ️ brings it
  back (every experiment). Set-up items left in the tray are hidden after the set-up stage
  (the dry reference had stood in front of the walls close-up).
- **Habits:** in practice mode, Next in set-up asks when the glass sheet is missing or the fan
  is still on. Switching the fan off shows a short "Good: still air" notice.
- **Not done:** the mistakes list does not say which trial a mistake came from; the fan's
  effect on T₂ stays small (open question Q21.11).

## D40 — 2026-12-20 — Teen tester, round 3 (sheet 33): what changed

A subagent played sheet 33 as a 16–17-year-old student. It found the balance without help and
liked the needle, the wiring board and the graph handles. What it found and what was done:

- **Feedback out of sight:** a ⚠ or ✓ line sits above the stage's controls, so after a tap on
  a control further down nothing seemed to happen. New feedback is now scrolled into view
  (every experiment). Each new stage starts scrolled to the top (the R′ step had opened
  half-way down, with R′ hidden).
- **The sheet keeps its size from stage to stage.** It used to drop back on every stage: 12
  pulls in a six-point trial loop. This replaces the "drops back on each new stage" rule of
  the stage panel.
- **Notices over the needle:** while instruments are shown over the scene (the galvanometer
  and the scale), notices and the "drag to look around" hint sit below them. The notice about
  the needle had covered the needle.
- **k₂ notice after k₂ was opened:** a bug. The watch used the longest stretch so far, which
  stays over the limit, and its "already said" flag was cleared on every stage, so the notice
  came again on later stages (even in the viva). It now uses the stretch k₂ is closed now and
  fires while it is closed. The 120 s limit is unchanged.
- **How near is "near the balance":** the hint and the slam notice now say to close k₁ within
  about 1 cm, where the needle hardly moves with k₁ open. With k₁ closed the needle pins about
  1.8 cm from balance. That is the model's sensitivity [estimated], left as it is.
- **Table:** a value right but rounded too far (0.026 for 0.02625) is told "give 3 significant
  figures" instead of "divide 1 by l". After a wrong first check, "Right!" also says that the
  score counts the first check. Before, "All correct" in the calculation stood beside a 67 %
  calculation score that came from the table.
- **Results:** when the end resistances explain most of the gap (the end-corrected R is at
  least twice as close), the result says so positively: the line is good, and the gap is a
  real effect of the bridge.
- **Smaller fixes:**
  - The galvanometer's digits no longer touch: the dial sweeps ±62° instead of ±45°.
  - The graph handles are hollow, so a point under one stays visible.
  - Notebook table cells are wider.
  - The viva's "Next question" sticks to the bottom of the panel.
- **Not done:**
  - The cell's wire drawn across the − terminal in the schematic.
  - A live "how good is my line" rating.
  - A speed-run badge.
  - The 0.3 cm difference between the coarse (k₁ open) and fine zero. This is the needle's
    small swing with the protective resistor in, not a different balance point; the model has
    one balance point.

## D41 — 2026-12-20 — Sheet 32 (internal resistance and emf of a dry cell) as built

- **Circuit:** the cell, the tap key k, the milliammeter, R₁ = 10 Ω and the rheostat in one
  loop; the millivoltmeter across the rheostat (A to the slider C), as in figure 32.1. Wired by
  taps on the shared board (`src/ui/circuit.tsx`). Every equivalent circuit is accepted: any
  order round the loop, either end of the rheostat with its slider, and the meters the right
  way round (`exp32/wiring.ts`). A meter wired backwards stops at the pin and is a mistake.
- **Meters:** analogue, with two ranges each (ammeter 0–50 / 0–200 mA, voltmeter 0–500 /
  0–2000 mV). The needle has a little inertia (period 0.8 s), so the student waits for it. Both
  dials and a zoomed strip sit in view while reading (frozen "as seen" while the pad is open).
  Readings are judged to half a division; more than 3 divisions off gives one more look.
- **The cell is not ideal:** with the key held down the emf drops (polarisation) and r rises
  (heating), and both recover with the key up (`sim/viParams.ts`, [estimated]). Holding the key
  for more than 8 s is the mistake `key_held`, and the notice comes at 5 s. This is why the sheet
  says to press the key only to read.
- **Δr:** the exact ΔG/G², not the sheet's r·ΔG/G, which is smaller by r/(r + R₁), about 17
  times for r ≈ 0.6 Ω (`CONFIG.drFormula`, Q23).
- **ΔG and ΔC:** the least-squares errors, with a floor from the reading resolution (half a
  division on each meter, the V part carried through the gradient). Six readings to half a
  division can lie exactly on a line (seed 17), which made Δr = 0 before the floor.
- **Steps:** the sheet's 25 mA steps do not always fit (I can only reach E/(r + R₁), about
  130–150 mA). A step under 12 mA or over 40 mA is `uneven_steps`; a first reading above
  60 mA is `start_low_R` (the sheet starts with a small current).
- **Engine:** `skipTo` now compares the entry snapshot, so a trial loop of one stage (`read`
  repeated six times) is not taken as a stage that refuses to finish.
- **Checks:** 20 seeds by the auto run: worst |Δr| 0.167 Ω (rule 0.2 Ω), worst E 0.58 % (rule
  1 %); the sim alone, with ideal readings, 0.081 Ω and 0.31 %.

## D42 — 2026-12-20 — Teen tester, round 4 (sheet 32): what changed

A subagent played sheet 32 by hand on a phone, as a 16–17-year-old student, with six deliberate
mistakes. It liked holding k and watching the needles settle, reading the zoomed scales to half a
division, and the warnings for overload and for holding k. Its r and E came within the error bars
of the true cell. What it found and what was done:

- **Raw key in a notice:** the reversed-meter notice showed "term.voltmeter". Words that go
  into a placeholder are now translated first (playbook T17, with a unit test).
- **"Circuit correct" with a meter backwards:** in practice mode the check now names the meter
  and asks for its + to face the cell's +. In exam mode it says only that the wires are
  connected. A circuit that is right gives a "circuit complete" notice with a sound (T14).
- **The swap button appeared only while k was held:** it now stays from the first backwards
  kick until the leads are swapped. It sits below k, so k no longer moves under the finger (T15).
- **Hidden next point:** after a reading the panel says "Press Next → for point n". A misread
  point shows ⚠ and names the meter, and practice mode offers to read it again. The mistake
  stays recorded (T16).
- **Wrong wire blamed:** a rheostat joined by A and B without its slider now gets its own
  message (use one end and C).
- **ΔE marked wrong after a slip in E:** an error worked from the right r or E now counts as
  well as one worked from the student's own value.
- **Smaller fixes:** the instruction says "the circuit diagram above" instead of figure 32.1,
  which is not shown; the rheostat slider is in the app's colour.
- **Not done:**
  - Polarisation is too small to see (about 2 mV for an 8 s hold). A larger value would also
    move the ideal readings beyond the accuracy rule, so it stays [estimated] until the teacher
    answers Q23.
  - The read camera does not show the key and the cell.
  - The zoom strip's ticks are finer than the dial's.
  - A streak for clean first-try readings; drag-to-place in setup.

## D43 — 2026-12-20 — Sheet 34 (α with a metre bridge and a water bath) as built

- **Rig:** sheet 33's bridge with the coil's lead block in the **left** gap and the box R on
  the right (`BridgeConfig.boxGap: 'right'`). The coil hangs in a beaker of water on a tripod
  over a Bunsen burner, with a ring stirrer and a 0–100 °C thermometer (`AlphaLab` in
  `src/sim/alphaLab.ts`; `WaterBath` and `LeadBlock` in `src/apparatus/`).
- **Readings:** θR, then 30, 40, 50, 60 and 70 °C rising and 70 down to 30 °C falling
  (11 balances, 6 columns). This follows the sheet's calculation table (6 columns), not its
  readings table (9, up to 100 °C), so that the bath never boils. Even so, the ideal run is about 87 minutes of lab
  time (5233 s, seed 5); the ×10–×60 speeds on the bath step shrink that to minutes. After 8 balances the student may stop the falling readings (Q24).
- **Bath model:** lumped water with a flame of off, hold or full power. Hold matches the heat
  loss, so the temperature stays put. Unstirred water layers, warm on top where the
  thermometer is. The insulated coil follows the water with a time constant of 20 s when
  stirred and 120 s when still. All values are [estimated] in `src/sim/alphaParams.ts`.
- **Tagged readings:** `coil_lagging` (coil more than 0.5 °C from θ at the balance),
  `temp_changing` (more than 1 °C/min), and `poor_stirring` (60 s of heating without stirring).
- **Table:** each column gives mean l when R was the same for l and l′, otherwise the mean of
  the two Rθ values. The student works out one column and the notebook does the rest.
- **Graph:** Rθ against θ with the θ axis from 0 °C (`LineGraph` gained `yFrom`), so C = R₀
  is read off directly; α = G/C and Δα = α(ΔG/G + ΔC/C). ΔG and ΔC have a floor set by the
  reading resolution (Δl = 1 mm, Δθ = 0.5 °C).
- **Engineering check** (`tests/unit/exp34.flow.test.ts`, pass rules written first): over
  20 seeds the auto run has no mistakes, all 11 readings in 30–70 cm, worst α error 2.96 %
  (rule 5 %), true α inside α ± Δα in 15/20 (rule ≥ 14). The ideal procedure on its own
  (`alpha.accuracy.test.ts`) reaches 2.74 % at worst.
- **Home screen:** a control scrolled into view now stops above the fixed bottom nav
  (`scroll-padding-bottom`). With seven cards, a start button scrolled into view ended up
  under the nav, which also stalled the review-rules e2e test.

## D44 — 2026-12-20 — Teen tester, round 5 (sheet 34): what changed

A subagent played sheet 34 on a phone as an A/L student, with six deliberate mistakes, through
all 11 readings in about 35 minutes. Its α came within +0.4 % (inside its Δα). Fun 7/10,
clarity 6/10. It liked the balance hunt, the ×10 heating and the hold flame. What was done:

- **R for falling readings:** the box tip now says "use the same R as on the way up at
  this temperature", and auto-fill does it. The hand-worked table column is one with the same R,
  so the mean l means something (Q24 item 3 stays open for the teacher).
- **"Rounded too far"** (sheets 33 and 34) is said only when the answer is the right value
  rounded or cut (`src/engine/rounding.ts`). The message echoes the student's value, not the
  answer (T18).
- **Graph handles** show 4 figures, as in the calc notebook (sheets 32–34; T19).
- **Key switches** keep one size: both notes are laid out with one hidden, and a closed key
  has a thicker edge from an inset shadow, not a wider border (T20). Most of the 144 px jump the
  tester saw came from its own driver: Playwright scrolls a half-hidden button into view before
  clicking. The e2e test scrolls first, then measures.
- **The bath panel** now says, for as long as it applies: "Hold the flame now" near the
  temperature on Full, "past it: let it cool", "wait until it stops changing", and "stir while
  you heat". "At the temperature" now needs the bath steady too (T21, T22).
- **Speed:** near the target, ×1 only while heating on Full; cooling or holding drops to ×10.
  The notice names the new speed.
- **Readout:** shows whole degrees (≈ 49 °C), so θ is read from the thermometer's scale. A
  misread balance in practice mode offers "read l and θ again" (the mistake stays recorded).
- **Smaller fixes:**
  - the Δα hint says where ΔG and ΔC are;
  - the thermometer zoom is labelled every 2 °C;
  - the Off flame icon showed a missing glyph;
  - the wrong-gap warning stays until the gaps are right;
  - "wired wrong" is now "checked before it was right" (sheets 32–34);
  - a double ✓ and a stray space before "ට" are gone;
  - a sheet pulled all the way up comes down on a new stage (half-way stays, for the trial
    loops).
- **Not done:**
  - toasts still take taps where they sit;
  - the burner model (same as sheet 26) and its flame look;
  - the bath is small in the set-up view;
  - balancing straight after reaching a temperature is accepted when the coil is in fact within
    0.5 °C, which is the sim's rule, not a bug.

## D45 — 2026-12-20 — The potentiometer rig and sheet 35 (compare two emfs) as built

- **One rig for sheets 35 and 37** (`PotentiometerLab` in `src/sim/potLab.ts`, parameters in
  `potParams.ts`, all [estimated] unless the sheet gives them). A 4 m board: four 1 m wires in a
  zig-zag with A and B on the left, about 20 Ω in all, end corrections 1–6 mm. The circuit is a
  lumped netlist solved by `src/sim/circuit.ts`; with the jockey lifted an exact shortcut is used
  (a test checks it against the solver), so a sheet-37 run takes 3.5 s instead of 16 s.
- **Cells:** E₁ = Leclanché (1.45–1.55 V, r 1.5–3 Ω), E₂ = Daniell (1.07–1.10 V, r 2–5 Ω),
  driver accumulator 2.02–2.08 V. The sheet names E₁ the Daniell cell, but circuit (b) and the
  graph need E₁ > E₂, so the app swaps them (Q25). Cells polarise slowly while current flows
  and recover; the accumulator drains a little.
- **Galvanometer:** 25 µA per division, ±30 divisions, with the sheet's 1000 Ω protective
  resistor and its shorting key k₂. A slam counts only when unprotected and the needle would go
  past twice full scale. Dragging the jockey wears the wire where it drags.
- **Sheet 35 route** (`src/experiments/exp35/flow.ts`): wire circuit (a) → balance l₁, l₂ →
  rewire for (b) (series opposing) → l₁′, l₂′ → E₁/E₂ by (a) and (b) with Δ from Δl = 0.5 mm →
  for each R₀ in 0, 5, 10, 15, 20 Ω in series with the driver: balance l₁″ and l₂″ → graph
  l₂″ against l₁″ → E₁/E₂ = 1/(1 − G). The student may stop after 3 pairs.
- **Driver for the graph:** with the accumulator, R₀ = 10 Ω already pushes l₁″ off the 4 m wire,
  so the graph method uses a 4 V power pack (the sheet mentions one; Q25).
- **Wiring check:** names a reversed cell by its join and refuses circuit (b) wired aiding. If
  both ends of the wire send the needle the same way, a notice says there is no balance point
  and why.
- **Engineering check** (pass rules written first, `tests/unit/pot.sim.test.ts` and
  `exp35.flow.test.ts`): balance point against the hand formula within 0.01 cm; taps within
  0.1 cm; over 20 seeds the auto run has no mistakes and every ratio is within 0.5 % (worst
  (a) 0.09 %, (b) 0.24 %, graph 0.31 %). A 4× smaller time step gives identical lengths. The
  badge is the shared precision badge on the graph ratio (true value inside ± in 12/20).
- **Shared code:** `JockeyStrip` takes `rows` for a zig-zag wire; `ScaleZoom` takes `max` and
  `reversed`; `Potentiometer.tsx` holds the board, accumulator, Daniell cell, two-way key and
  power pack.

## D46 — 2026-12-20 — Sheet 37 (internal resistance of a cell) as built

- **Rig:** the potentiometer of D45 (`PotentiometerLab`, kind `internal`). The Leclanché cell
  (E 1.45–1.55 V, r 1.5–3 Ω [estimated], Q18) has + at A; the box R (coils 1, 2, 2, 5, 10, 10,
  20 Ω: 0–50 Ω) and the load key k₁ in series across it; the driver key is k₃ as on the sheet.
- **Route:** wire → set R → balance, six times (R = 10, 15, 20, 25, 30, 35 Ω, the sheet's
  table; any distinct R ≥ 5 Ω is accepted), the offer to stop after 4 → table (one row of 1/R
  and 1/l by hand) → graph → calc (G, C, r = G/C, Δr) → viva → results.
- **1/l in 10⁻³ cm⁻¹:** 1/l is about 0.004 cm⁻¹, so the table and the graph give it as 1000/l.
  G and C carry the same factor, which cancels in r. The graph's 1/R axis starts at 0 so C is
  read there.
- **k₁ only while balancing:** a k₁ timer shows how long the cell has delivered current. A
  warning comes at 20 s; past 30 s `cell_left_on` is recorded (the sim's `loadOnS`). Next is
  refused while k₁ is closed (practice). A balance whose last touch was with k₁ open is
  refused, because it is the open-circuit balance. `balancePoint({ load: true })` gives the
  true balance with k₁ closed without changing the sim state.
- **Engineering check** (`tests/unit/exp37.flow.test.ts`, pass rules written first): over
  20 seeds the auto run has no mistakes and r is within 1.19 % of the cell's true r at the start
  (rule 5 %), mean 0.45 % (rule 2 %); the true r lies inside r ± Δr in 9/20 (reported, not
  required: Δr comes from the reading error only). Hand check, seed 7: the line through
  (0.029, 3.64) and (0.1, 4.09) gives G ≈ 6.3 and C ≈ 3.46, so r ≈ 1.82 Ω (shown: 1.815 Ω, true:
  1.822 Ω).

## D47 — 2026-12-20 — Teen tester, round 6 (sheet 35): what changed

A subagent played sheet 35 on a phone as an A/L student in about 21 minutes. Fun 6/10,
clarity 7/10. What was done (sheet 37 shares most of it):

- **Far-off balances:** practice refuses a balance read more than `redoFromCm` (1 cm) from the
  balance point and says to read again (T24). The tester had a reading 12 cm off accepted. The
  ✓ on the balance step shows only for a good reading.
- **The balance point belongs to the circuit:** `PotLab.balancePoint()` now solves with the
  driver key closed whatever its state now, so the checks hold after the keys are opened.
- **Keys:** going back to the wires (and to the driver or the box) opens k₁/k₂ (k₃/k₁/k₂ on
  sheet 37) by itself, with a notice once per attempt (T29).
- **Sliding the jockey:** a finger that moves more than 0.5 cm lifts the jockey; it touches down
  where the finger leaves it, as a tap. A slide never reads the needle (T29).
- **Graph (sheet 35):** the line is fitted through the origin, as the hint says, and the origin is
  plotted. The x axis starts at 0 (T26).
- **Ratios and table:** a reopened step on the number pad is replaced by the first digit typed.
  Δ worked from the right ratio counts too. In practice, fields that lock with a value still
  wrong show the right values (T27).
- **Wiring:** the instruction points to the 💡 hint (no diagram is shown apart from the board). A
  cell or the accumulator the wrong way round, cells aiding in (b), or the Daniell cell left as
  in (a) are named in physics terms (T28).
- **Stop offers:** they list only the R₀ values not used yet, and "stop" is the main button (T25).
- **The step counter** shows the furthest step reached, so it never counts down on a loop (T23).
- **Results:** the error is shown to one significant figure, and the value to the same decimal
  place.
- **Sheets with many controls** (the balance steps) open half way. The camera frames the bench
  above the sheet at its height (`useLabView.sheet`, `insetFor(…, sheet)`; T30).
- **Text:**
  - the mistake text for a misread balance names the balance length, not a thermometer;
  - `E = k·l` is shown in symbols, with a translated line for k;
  - the power-step instruction says why the larger driver is needed;
  - the viva question with "NOT" is now positive;
  - two English instructions left in `sien` were removed;
  - the four-row jockey strip's tick labels are 12 px.
- **Not done:**
  - the lite-mode prompt can still appear mid-experiment (app level);
  - 14 balances stay the sheet's count, with the stop offer after the first pairs;
  - the galvanometer and zoom-scale overlays still cover part of the wire's left end in the
    half-way view.

## D48 — 2026-12-20 — The optical bench and sheets 22(i) and 22(ii) as built

- **One folder, two cards:** `src/experiments/exp22/` serves both sheets (`exp22i`: convex lens,
  `exp22ii`: concave lens). `setVariant()` picks the stage list, the viva set and the text: a
  locale key with an `@ii` twin is used for 22(ii) (`i18n.ts` `keyFor`). Each card has its own
  attempt record (`Exp22Attempt`, `experimentId` `exp22i` | `exp22ii`).
- **Rig:** `src/apparatus/OpticalBench.tsx` (rule, lens on its holder, standing and hanging pins,
  mirror stand, backing screen, card screen, eye marker). The sim is `src/sim/lensBench.ts`
  (345a5df); parameters with their sources in `src/sim/lensParams.ts`.
- **Route, 22(i):** setup → rough f on a card (the window's image, sharp within 1 cm) → 6 real
  images by no parallax → 2 virtual images with the plane mirror → table → graph → calc → viva
  → results. **22(ii):** setup → 6 virtual images with the mirror → table → graph → calc → viva
  → results. The offer to stop comes after 4 images of a kind.
- **The eye view is an HTML SVG** over the scene, not WebGL: what the eye sees along the axis
  (lens rim, the image's tip, the search pin's tip, the mirror over the upper half, B's image).
  Angles come from `view.ts` `eyeScene()` from the sim state; the slider swings the eye ±3 cm and
  −/+ moves it back (8–60 cm, blurred nearer than 25 cm). Practice refuses a reading before the
  eye has swung both ways, and while the tips move apart.
- **Sign convention** as on the sheets: distances are positive towards the object; u > 0; a real
  image has v < 0; convex f < 0, concave f > 0. 1/v = 1/u + 1/f, so the graph of 1/v against 1/u
  has gradient 1 and intercept C = 1/f. Both axes are in 10⁻² cm⁻¹, so f = 100/C cm and
  Δf = |f|·ΔC/|C|. A virtual image: v = y − x (the text), pin B at 50 − 2x − v on the rule.
- **Suggested positions:** u for the real images is 1.6–2.9 × the rough f; for 22(i)'s virtual
  images 0.55 and 0.65 × f, capped so that pin B stays on the rule (v ≤ 50 − 2x − 3 cm). 22(ii)
  suggests u = 15–40 cm.
- **Shared changes:** the `NumPad` has a ± key when `signed` (1/v, C and f), and shows −; the
  calc steps show − too. Stages may open the sheet half way (`sheet: 'mid'`); the HTML overlay
  then sits above it (`.stage-overlay.over-mid`).
- **Engineering check** (`tests/unit/exp22.flow.test.ts`, pass rules written first: no mistakes
  in the auto run; f within 3 % of the true f (convex) or 4 % (concave), mean 1.5 % or 2 %): over
  20 seeds, convex worst 1.23 %, mean
  0.51 %; concave worst 2.04 %, mean 0.78 %. The true f lies inside f ± Δf in 4/20 (convex) and
  19/20 (concave): reported, not required, because the lens centre's hidden offset (≤ 0.15 cm) is
  a systematic error that Δf does not cover. ΔC is the least-squares error of the intercept,
  floored by the reading resolution (Δ(1/v) = Δv/v²). Hand check, seed 5: u = 27,
  v = −42.8 gives f = −16.56 cm (true −16.55).

## D49 — 2026-12-20 — Teen tester, round 7 (sheet 37): what changed

The tester played a build from before D47, so several findings were already fixed there (the
wiring hint, the results text for a misread l, the half-way sheet, errors to 1 significant
figure). The rest:

- **Number pads:** while any `NumPad` is open, the sheet opens at least half way
  (`useLabView.padOpen`), so all keys show (T31). The pad's label numbers the step by its id.
- **Sheet size per step:** a new step opens at its own size (`StagePanel`). This replaces D47's
  "the half-way size carries over": a step that needs room declares `sheet: 'mid'` (T32).
- **Balance panel:** the k₁ timer is a chip beside the galvanometer on the overlay; the keys'
  notes show only with the sheet all the way up; a half-way step clamps its instruction to 3
  lines until tapped. The keys, three wire strips and the timer now fit together (T33).
- **Results:** within 1 % of the true value but outside the error, sheets 37 and 22 say why
  (the cell's r drifts with current; the lens centre's offset), instead of "outside your error"
  (T34). The lite-mode offer never shows on Results. The app's "ready offline" toast gives way
  to a lab notice in the same place.
- **Mistakes:** a table slip is `table_error`, not `calc_error` (sheets 37 and 22) (T35). The
  R ≥ 5 Ω gate gives its reason in the waiting line.
- **Not done:** exp35's results (two ratios) keep the old text; the "Drag to look around" hint
  still covers part of the bench for its first seconds.

## D50 — 2026-12-20 — Sheet 27 (specific heat capacity of a liquid by cooling) as built

- **Model** (`src/sim/coolLab.ts`, `coolParams.ts`, tests `tests/unit/cool.sim.test.ts`):
  - a lumped body: calorimeter + contents at one mean θ;
  - losses: forced convection over the wetted and dry walls, radiation (polished, ε = 0.05), a
    small conduction to the threads, and evaporation;
  - the fan's speed sets h (4 levels, `fanH`);
  - the room drifts slowly (−0.3 to +0.8 °C/h);
  - an unstirred run forms layers, so the wall and the bulb differ from the mean.
  - The calorimeter is the exp26 one (6.2 cm × 7.5 cm, the shared `PARAMS`). The liquid is
    coconut oil [estimated: s 1950–2100 J kg⁻¹ K⁻¹, ρ 920 kg m⁻³], poured at 78–82 °C.
- **Stages:** set-up (two retort stands with threads, the calorimeter hangs; the fan) → m →
  θ′ → water run → m₁ → liquid run → m₂ → θ″ → graph → calc → viva → results.
- **Readings:**
  - The first 6 readings of each run are the student's own, zoomed and typed, every 30 s.
  - After that, a lab partner may take over and record the true reading at each mark. The
    student watches the curve at up to 60×.
  - Practice refuses to start the stopwatch before the fill is at the mark, the lid is on, the
    stirring is on and the fan is on (at the water's speed in the liquid run).
  - The pour slows over the last 10 % below the mark, so the ±3 % window lasts about 1.4 s
    (found while checking the screens).
- **Graph:** a tangent tool.
  - At each θ′ (65, 58, 51, 44 °C) the student turns a line through the curve's point until it
    just touches, with a slider and ↺/↻ buttons.
  - The line starts clearly off, at 0.45–0.65× or 1.5–1.9× the curve's gradient.
  - t is the time to fall from θ′ + 3 to θ′ − 3 °C along the tangent.
  - The curve's own gradient comes from a fit of ln(θ − θ_R) against t over 9 readings around
    θ′. The fit is exact for an exponential; a quadratic in θ was 0.6 % off.
  - Practice refuses a tangent more than 12 % off and says which way to turn; an exam records
    `tangent_off`.
- **Calculation:** the student works the first θ′: m_w, m_l, t_l/t_w, then s_l, the mean of
  four and Δs_l (the mean deviation, as sheet 28). The app does the other three temperatures.
- **Mistakes:** `not_hanging`, `unequal_volume`, `fan_changed`, `fan_off`, `tangent_off`
  (new), plus `lid_off`, `poor_stirring`, `late_stopwatch` and the reading mistakes.
- **Engineering check** (`tests/unit/exp27.flow.test.ts`). Pass rules, written first: no
  mistakes, full marks; s_l within 4 % worst and 2 % mean over 20 seeds.
  - Result: worst 2.12 %, mean 1.05 %. Every seed is high, by +0.2 to +2.1 %.
  - The bias is found and kept: evaporation under the lid (+0.7 %) and the room warming
    between the runs (+0.3 %).
    - With both switched off, the mean is −0.02 % (spread ±0.6 %).
    - These are real systematic errors of the method, not model faults.
  - The true value lies inside s̄ ± Δs in 4/20 runs. As with sheet 22 (D48), this is reported,
    not required: Δs from the scatter does not cover a systematic error.
  - Readings: water 34–40 (17–20 min), liquid 16–19.
- **Engine:** `afterStage` now receives the stage id (used to check each run as it ends).
- **Found by the checks:**
  - the review-rule layout test caught the stands overlapping the calorimeter and fan in the
    tray (spread out);
  - a zustand selector that built a new object each call looped for ever on the graph step
    (now selects an index).

## D51 — 2026-12-20 — Teen tester, round 8 (sheets 22(i), 22(ii)): what changed

- **Rough f:** in practice a misread distance is not kept, and the pad says how to read it (the
  lens's mark minus the card's) (T36). The card must be within 0.6 cm of the sharp image
  (was 1.0). The suggested object for a real image stays on the rule even after a misread f.
- **Parallax you can see:** the eye view keeps the matched pin (the search pin or B's image) in
  the middle, so only the parallax and the lens's rim move. Its zoom is doubled (K 5200).
  `eyeSideCm` drops from 3 to 2 cm: further out, the ray from the eye to a near real image
  misses the lens, so the image is lost (physics, not a choice). A swing counts from 45 % of the
  slider (was 60 %). A 3 cm error now moves the tips about ±35 units against each other (T39).
- **Which way:** "still separating" now says which way to slide the pin (towards the lens / back
  towards you; pin B away from / towards the mirror) (T37). The real-image hint said the wrong
  way ("away from the lens"); fixed in both languages.
- **Same limit in practice and scoring:** practice now refuses tips more than 0.5 cm apart (the
  `parallax_left` limit; was 1 cm), and an eye nearer than 25 cm (the `eye_too_close` limit, was
  20 cm, now matching the viva and the mistake text) (T38).
- **Signs:** 22(ii)'s table and its sign hint say a virtual image's v is positive; 22(i)'s table
  step says the convex lens's f will come out negative; the calc label is "f = 100/C (with its
  sign)" (T40).
- **Text:** the eye's distance names the pin (search pin, pin B). "Go to the mirror method" is
  Sinhala in the mixed mode (it teaches).
- **Not done:** Δf stays the least-squares error (Q27 item 4: the true f may lie just outside it;
  the results already say why). The 22(ii) mirror readings still offer a stop after 4. The notice
  at the start of the mirror stage still covers the eye view for its few seconds.

## D52 — 2026-12-20 — Teen tester, round 9 (sheet 27): what changed

- **Freeze:** "yes" to the lab partner while the clock waited at a mark did nothing, and the run
  stopped for good. The partner now reads the waiting mark at once and the clock goes on (T41).
- **Clock:** `formatClock` rounds to the tenth before splitting minutes and seconds: 179.96 s is
  03:00.0, never 02:60.0 (all experiments).
- **Next action:** before the stopwatch starts, the waiting line names the next thing to do
  (pour to the mark, lid, stir, fan, start) and the start button comes right after the controls.
  The partner's offer is at the top of the panel (T42). The zoomed thermometer stays open
  between timed readings.
- **Symbols and units:** the readings table says t (min); the tangents are at θ (θ′ and θ″ stay
  the room's) (T43). The room step's button says "read the room temperature".
- **Tangents:** ↺/↻ turn 3 % a tap (was 1 %); in practice "tangent set" says when it touches
  the curve well (within the full-marks band).
- **Text:** "කටට" (rim; was a typo). The live curve sits below the notices.
- **Not done:** the balance's « » coarse steps are not labelled (shared with sheets 26–30); the
  ≈ value beside the thermometer stays (shared `look.approx`); the two eye buttons share one
  aria-label (shared `EyeReadingOverlay`).

## D53 — 2026-12-20 — Sheet 25 as built (the pressure law at constant volume, γV)

- **Shared water bath:** the bath of sheet 34 (flame, stirring, layering, the thermometer's lag)
  is now `src/sim/waterBath.ts`; sheet 34's `AlphaLab` and sheet 25's `GasLab` both use it.
  Sheet 34's ideal run is bit-identical after the move (same md5 of `runIdeal`, seed 3).
- **The model:** a fixed mass of air in a glass bulb (55–70 cm³) whose temperature follows the
  water (τ 40 s stirred, 200 s still), a dead space of 0.35–0.6 cm³ at room temperature (the
  capillary and C above P), the bulb's glass expanding (soda glass, 2.7 × 10⁻⁵ K⁻¹), and the
  mercury levels in C and M solved each frame from the pressure balance. All [estimated] values
  are in `src/sim/gasParams.ts` with their labels.
- **Why the result is low:** the glass (≈ −0.9 %) and the dead space (≈ −0.8 %) make a perfect
  run give γV about 1.9 % below 1/273.15 (20 seeds: mean −1.9 %, worst −2.3 %). The precision
  badge is judged against what this apparatus gives read perfectly (`GasLab.apparatusGamma`, a
  line through hθ at 30 and 80 °C), and the results page shows both values and says why they
  differ. Against 1/273.15 the badge would almost never be won (ΔγV ≈ 0.8 %).
- **Procedure:** θR, then 30 … 80 °C rising and 80 … 30 °C falling (13 readings; the sheet's six
  columns). The bath must be held 2 minutes (lab time) at each temperature before the reading
  (sheet note 1); practice refuses M while the mercury in C is more than 1 mm off P, the air lags
  the thermometer by more than 0.5 °C, or the bath moves faster than 1 °C/min; the exam records
  `off_mark`, `gas_lagging` and `temp_changing`. A warning comes when the mercury in C climbs
  12 mm above P (the capillary is at 25 mm: `mercury_in_capillary`). After 10 readings the
  student may stop the falling ones.
- **Readings:** the barometer and P's mark once (mm), then M on the rule (1 mm) and θ (0.5 °C);
  h = M − P. The table asks for h, h′ and hθ of the first column with both readings.
- **Set-up choices:** the bulb fully under the water (a half-immersed bulb is refused with
  `wrong_placement`) and a set-square check that the manometer is vertical (sheet note 4). The
  sheet's asbestos screen is a plain "heat screen" (තාප වැට) in the app.
- **Symbols:** the sheet's h is both the barometer and a level difference; the app keeps the
  sheet's letters and labels the barometer's h wherever it is used (Q29 item 2).

## D54 — 2026-12-20 — Sheet 25, teen tester round 10

Fixes from the play-test of sheet 25 (amends D53 where it names a value):

- **The intercept C is signed:** its calculation pad has the ± key (C is below zero for every
  seed, so γV was marked wrong after a right answer).
- **Reading at P:** "touching P" is now within 0.5 mm, not 1 mm (a 0.7 mm gap showed in the
  zoom); practice says "not yet" when Read is pressed, before any typing, and the warning goes
  once the mercury touches P. A wrong M brings the pad back to M with its message (it was lost
  when the pad reopened). The M buttons show only arrows: the stand moves 1 mm or 10 mm, the
  mercury in C less.
- **Time:** the near-target brake (×1 on Full, ×10 otherwise) gives the student's speed back when
  the flame goes to Hold, and says so.
- **Cooling:** while the bath cools, the panel warns as soon as the mercury in C is 3 mm above P
  ("lower M"), long before the 12 mm capillary notice.
- **Words and views:** the refused half-in choice shows the bulb half in the water, and its
  mistake says "at first you chose…"; the table says that θ is the mean of the rising and
  falling readings; the thermometer zoom fits beside the two tubes in the level step; the
  manometer's tubing is red (the dark rubber read as mercury); the law reads "P = KT ; Pθ = …".
- **Kept:** the step number stays at the furthest step reached when the temperature step comes
  round again (T23); "Point n/13" beside it counts the readings.

## D55 — 2026-12-20 — Sheet 29 as built (latent heat of vaporisation of water, mixtures)

- **Shared steam generator:** `src/sim/steamGenerator.ts` (heat-up, the steam rate set by the
  flame, the tube and trap warming, wet steam until steady, the water in the pressure tube rising
  as rate², boil-over on a strong flame). Sheet 31 will use it as it is. The 3D parts are
  `src/apparatus/SteamGenerator.tsx` and `SteamTrap.tsx` (trap, jet, stand, jacket, ice box).
- **The model** (`src/sim/steamLab.ts`, values labelled in `steamParams.ts`): the shared small
  calorimeter scaled to 0.8 (inner Ø 49.6 mm, copper 40–55 g) with 90–100 g of water; each gram
  of steam gives L + Sw(100 − θ); room exchange, evaporation and dew; a hot layer under the jet
  that stirring mixes; the thermometer's lag. The jet's height decides where the steam goes:
  far above (lost), high (part lost), just above the surface (all in), spraying (water thrown
  out), under the water. A drop grows on the tip and falls in unless wiped. A careful run gives
  L 1–2 % low (heat lost while the water mixes); the results page says why (T34).
- **Procedure:** set-up (screen, jacket, wedge supports in the jacket, the pressure tube under the
  water, the burner lit) → θ′ → m₁ → m₂ (1–1.5 cm below the rim) → cool in the ice container to
  about θ′ − 5 °C, then onto the supports in the jacket and wait for steady steam → θ₁ → steam
  (the jet lowered by hand, stirring, wiping) until about θ′ + 5 °C (a symmetric stop is the
  default target) → θ₂, the highest temperature → m₃ → calculation → viva. Four trials of m₂ … m₃;
  after two the student may stop (as sheet 28).
- **Steaming runs at ×1:** wiping and stirring are by hand there; time compression only while
  the generator heats and the water cools.
- **Mistakes:** `wrong_placement` (supports before the jacket, a shallow pressure tube, both
  refused), `missing_supports`, `missing_screen`, `wet_steam`, `jet_drops`, `splash`,
  `boil_over`, `poor_stirring`, `unbalanced_range`, `dew_on_wall`, `theta2_early`, `theta2_late`.
- **Calculation:** the sheet's L equation and the mean-deviation ΔL (the sheet's second method);
  the sheet's error formula is shown in the notebook (Q30 item 3).

## D56 — 2026-12-20 — Sheet 29, teen tester round 11

Fixes from the play-test of sheet 29 (amends D55 where it names a behaviour, and T23):

- **Overfilling:** the calorimeter holds no more than its brim (`SteamLab.pourWater` caps the
  water; the panel says the rest runs over). In practice Weigh is refused while the water is
  under 1 cm from the rim ("remove a little first"); exam mode lets it happen and tags
  `overfill` (penalty 0.1).
- **Step counter (shared, amends T23):** inside a trial loop the step is the stage's own, so
  trial 2 runs 4/11 … 9/11 again; the "furthest step" rule stays for loops without a trial note.
- **Readings (shared rule T49):** practice no longer tags a wrong entry that the student puts
  right at once; what is still wrong after the stage is tagged (masses too), so the stars and
  the mistakes list agree. Done for sheets 29 and 31; the other sheets still tag at once.
- **Boil-over** counts at any time of a trial (it was counted only while steaming).
- **Steaming:** once θ passes the stop temperature, the warning is the first line of the panel
  and a notice with a sound comes once.
- **θ₂ entered below the thermometer's value:** "it is still rising; θ₂ is the highest".
- **Balance (shared):** the 0.01 g beam's rows sit in the one grid (they were squeezed into a
  column when the sheet was pulled up); the pointer state is one line and is not sticky in the
  low sheet (it covered the − / + buttons on a phone); a "Reset riders" button.
- **Lite-mode offer (shared)** waits while a number pad is open.
- **Words and views:** the jet's height and the band's meaning ("aim the tip here") are in the
  caption, not on the drawing; "J kg⁻¹" does not break; the notebook labels the room θ′; the
  Sinhala "පූර්ණය" (cancel) is now "තුලනය".
- **Kept:** balancing still takes taps (a reset now helps); the screen still waits standing in the
  tray (every placeable item waits there); the sheet still opens at its own size on each step
  (round 7).

## D57 — 2026-12-20 — Sheet 31 as built (thermal conductivity of a metal, Searle's method)

- **The model** (`src/sim/searleLab.ts`, values labelled in `searleParams.ts`): a copper rod
  (Ø 35–40 mm, four diameters a little different, 0.2 m) as a 41-node finite-difference line, its
  hot end in a steam chamber fed by the shared generator (D55); lagging with a small side loss;
  the last 5 cm in a water coil fed from the constant-level tank (flow ∝ √head). The chamber
  sits at 100 °C and vents the spare steam. The thermometers lag (mercury in the holes, or dry
  and slow and reading low). A careful run gives k 0–4 % low (the lagging loss between the holes
  and the coil).
- **Flow:** about 2 g/s at a 2–3 cm head, so θ₃ − θ₄ ≈ 5 °C is readable on 0.5 °C thermometers.
  The plan's 5–15 g/s (EXPERIMENTS_PLAN) would give about 1 °C; this replaces it.
- **Steady state:** all four trends under 0.1 °C/min with the steam venting, and at least 60 s
  since the head was last changed (`settleS`: a fresh head change is not "steady" before the
  thermometers can show it). About 40 min of sim time the first time, so the waiting steps run
  at up to ×60, and the notice brings time back to ×1.
- **Procedure:** set-up (tank and flow, beaker under the outlet, mercury, then thermometers 1–2
  and 3–4, then the burner) → D at four places (vernier, 0.05 mm) → d (vernier or metre rule) →
  m₁ → steam venting → steady (head 2–3 cm) → θ₁ … θ₄ → collect for about 2 min with the
  stopwatch → m₂ → calculation → viva. Four occasions of steady … m₂, each at a new head
  (2, 2.5, 3, 2.25 cm); after two the student may stop.
- **Phone:** the four thermometers are a row of scale strips over the scene (trend in words and
  an arrow), not four 3D zooms; the vernier is a scrolling HTML strip (`src/ui/VernierZoom.tsx`).
  Instruments over the scene go in the lab's `overlays`: a stage's `Overlay` is the opaque
  notebook layer.
- **Mistakes:** `wrong_placement` (thermometers before mercury, refused in practice), `no_mercury`
  (exam: k high), `not_steady`, `level_falling` (the supply tap off while collecting),
  `head_out_of_range`, `d_metre_rule`, `boil_over`.
- **Calculation:** mean D (mm), A (mm²), the first flow (g/s), k₁ … k₄, mean k and its mean
  deviation; the sheet's propagation formula is shown in the notebook.

## D58 — 2026-12-20 — Sheet 31, teen tester round 12

A teen tester played sheet 31 on a frozen build (seed 11, Pixel 5). Fun 7/10, clarity 7/10;
k −4.0 %, with the badge. The fixes, and the rules they became (playbook T55–T62):

- **Boil-over warning:** shown only while the generator boils over; afterwards a muted note
  "it boiled over earlier" (T55). The mistake is still counted (T54).
- **Thermometers:** a reading must be the nearest 0.5 °C division (it was within one division,
  so 96.0 for 95.5 passed: θ₁ − θ₂ is only about 10 °C, so that is 5 % of k). Each gauge now has
  numbers every 2 °C, the unit in its heading rather than on the ticks, and a line
  "one division = 0.5 °C" under the row (T56). `MeterZoom` takes `edgeLabels` and an empty unit.
- **Vernier:** the least count is in the caption; a wrong D or d says whether the whole
  millimetres or the vernier division is off (T57). d by the metre rule is explained at once in
  practice (T58).
- **Supply tap:** a lasting warning beside the tap while it is off (T59).
- **Panel (shared):** a question opens the sheet at least half way and scrolls its buttons into
  view; the first stage opens at its own `sheet` size (it always opened low) (T60). Step 1 of
  sheet 31 opens half way.
- **Speed:** the steady-state step keeps the speed chosen during the steam step; each new
  occasion's notice gives the new level and says k should come out the same (T61). The tank's
  buttons move on a 2.5 mm grid.
- **Beaker on the balance:** it stood 4 cm off the pan (the beaker's origin is its pouring lip);
  it now stands on the pan's middle, the balance camera looks from higher, and every beaker
  has a rim and a base ring (T62). The set-up camera shows the thermometers' tops.
- **Not changed:** the formula in the calculation's labels (it helps here); the pale rectangle
  over the scene in one screenshot (not reproduced; likely a software-GL frame); the burner flame
  out of the default view.

## D59 — 2026-12-20 — Sheets 21(i) and 21(ii) as built (the spectrometer)

One folder (`src/experiments/exp21`) serves both sheets, as exp22 does: `setVariant` in the
entry component, `@ii` twins for the text that differs, two stage lists over the same modules.

- **Sim** (`src/sim/spectrometer.ts`, pure, seeded): light leaves the collimator along 0°; the
  telescope's angle φ (0 = the direct image), the table's ψ. A vernier reads
  R = C − φ + ψ + e·sin(φ − ψ − β), V₂ = R + 180° − the same eccentricity term, so the mean of the
  two verniers cancels an off-centre circle (e 0.8′–2.5′, shown on the results). The telescope
  cannot pass within 28° of 180° (the collimator). Prism A 59°20′–60°40′, n 1.50–1.65.
- **Images:** reflections off AB and AC, the refracted image (vector Snell's law), and the direct
  image; each is seen only within the 2° field, blurred by the eyepiece, objective and collimator
  settings; a collimator off parallel shifts the images (2.5′ per mm). The view is an HTML/SVG
  circle over the scene (no text in WebGL).
- **Levelling:** screws D, E, F at 240°, 0°, 120° in the table's frame, so the sheet's order
  (at P turn F then E, at Q turn D then E) converges; within 6′ counts as level. 21(ii) starts
  levelled for the refracting position (it was levelled in 21(i)).
- **21(i):** θ′ = θ₁ − θ₃, θ″ = θ₂ − θ₄ (+ 360° when a vernier passes 0°; the scale's offset makes
  V₁ pass it in about half the attempts), A = (θ′ + θ″)/4. A least-count stage first (0.5°, 30
  divisions over 29, 1′).
- **21(ii):** A is given to the minute (the true A rounded, as if from 21(i)). The table turns the
  prism; a small graph traces the deviation as the student turns, and the image's turning back
  is cheered. d₁, d₂ (+ 360°), d_m = (d₁ + d₂)/2, n = sin((A + d_m)/2)/sin(A/2).
- **Readings:** main scale first (practice checks the half degree at once), then the vernier
  line; practice compares with the unrounded reading (either of two equally good lines is
  right). Angles are typed as 60°22 on the number pad (a ° key).
- **Mistakes:** `crosswires_blurred`, `telescope_unfocused`, `not_parallel`, `slit_wide`,
  `table_not_level`, `crosswire_off`, `not_min_deviation` (exam: n comes out high), with
  `reading_error` and `calc_error`.
- **Badge:** A within 1′ (i); n within 0.0005 (ii). Unit test: 16 seeds each, all with the badge.
- **Layout check (shared):** a part may stand on an inner floor marked `userData.floor` (exp29's
  wooden supports stand on the jacket's floor, 4 mm up; the check only knew the jacket's top).
- **Viva balance test:** now covers VIVA_I / VIVA_II and their `@ii` twins.

## D60 — 2026-12-20 — Sheets 21(i) and 21(ii), teen tester round 13

A teen tester played both sheets on a frozen build (seed 11, Pixel 5). Fun 6/10, clarity 6/10
for each; A within 0.4′ and n within 0.0001, with the badge both times. The fixes, and the rules
they became (playbook T63–T68):

- **Slit:** the waiting lines for a wide and a closed slit had each other's advice (T63).
- **Check ✗:** a least count still wrong is a mistake (`calc_error`); practice asks before Next
  while the least count or a calculation step is ✗ (T64).
- **Search:** the arrow points at the image the step wants (the one not yet found while
  levelling; the refracted one at minimum deviation; P's or Q's while reading); ◀◀ ▶▶ turn 3° (under the 4° field, so no image is jumped over); a
  line says that holding a button keeps turning (T65).
- **Focus:** blur eases off far from focus instead of stopping at a cap, so every turn shows;
  the − + steps are 0.25 mm (objective, collimator) and 0.1 mm (eyepiece) (T66).
- **Free to move:** the telescope is unclamped on entering P; the table is free when the prism
  is placed in 21(ii). Clamping the table before the image turns back says so at once (and at
  minimum deviation it is cheered). A given in 21(ii) is "the angle of this prism", not "from
  21(i)" (each sheet has its own prism) (T67).
- **Results:** A is shown to 0.1′, the value compared with the true one (T68).
- **Smaller:** every stage with controls opens half way; the levelling rows appear once their
  image has been found; the trace graph leaves room past the minimum; the tree's inversion is
  explained in the hint; the formulas carry symbols only; the notebook's "add 360°" note is
  practice only; 21(ii)'s viva asks why minimum deviation is used (instead of repeating 21(i)'s
  distant-object question).
- **Not changed:** the scale digits on the near side read upside down from the student (they are
  oriented for both verniers; the magnified vernier is what is read); the telescope view can
  cover the collimator in some camera views; 21(ii) repeats the adjustments (the sheet asks for
  them; a "set up already" shortcut is an idea for later); P and Q keep the sheets' labels.

## D61 — 2026-12-20 — Sheet 29: two layout faults the review rules found

- At m1 the ice box reached 2.6 cm into the balance pan (ice box at x 0.145 m, radius 5.6 cm;
  pan from x 0.175 m). The ice box moves to x 0.13 m and the balance to x 0.40 m (9 mm clear);
  the balance and ice cameras follow.
- At θ₁ the calorimeter's thermometer is inside the jacket (the jacket's open wall counts as
  its box): declared as touching, like the calorimeter and the jacket.
- Both are the same on every seed and in a build of the commit before this change. Two earlier
  review-rules runs passed at m1, and why is not explained (nothing in exp29 had changed).
  Treat a pass of this test as one run, not proof; the layout probe per stage is the check.

## D62 — 2026-12-20 — Hosting for the Phase 0 human tests

- What: Cloudflare Pages (free plan) by direct upload with `npx wrangler pages deploy dist`, custom
  domain `physicsguru.org` bought at Cloudflare Registrar; steps in `docs/DEPLOY.md`. The test
  build sends `X-Robots-Tag: noindex` (remove at launch) and the Settings version line carries the
  commit and build date, so a tester's report names its build. Wrangler stays out of
  `package.json` (run through npx).
- Why: direct upload means the owner chooses each build the testers get and a push never deploys
  by itself; frozen rounds go to preview branches (`round1.physicsguru.pages.dev`). Cloudflare
  now steers new projects to Workers static assets; Pages stays free and simpler for a static
  PWA, and a Pages project cannot switch from direct upload to Git later, so Phase 1 (Workers +
  D1) is the point to revisit this. Cloudflare Access was rejected: it needs email logins and its
  expiring sessions break the installed app offline.
- Source: Cloudflare Pages limits and direct-upload docs (checked 2026-12-20).

## D63 — 2026-12-21 — Phase 0 tests on pages.dev; domain chosen before Phase 1 (amends D62)

- What: the Phase 0 human tests use the free `physicsguru.pages.dev` address; no domain is bought
  now. D62's `physicsguru.org` is taken. Preferred names for Phase 1: `physicsguru.lk` (LK Domain
  Registry, DNS on Cloudflare free), then `.app`, then `.net`. Rejected: `.org.uk` (reads as a UK
  site, long to type), `.cc` and `.science` (abuse history, distrusted by some filters).
- Why: six testers need no domain and the tests can start at once; the name is hard to change
  later (a new origin leaves installed apps and saved results behind), so it is chosen calmly
  before the pilot class. Owner's decision.
- Source: owner, this session; steps in `docs/DEPLOY.md` sections 3 and 8.

## D64 — 2026-12-21 — 🐞 tester reports for the Phase 0 tests (amends the "no network calls" rule)

- What: a 🐞 button, top right on every screen, opens a report panel (kind: problem, confusing,
  idea; text; optional nickname). From a lab it attaches the experiment, step, mode, seed, hints,
  restarts, the current feedback/notice/question keys and a pruned JSON of the game and run
  stores (≤ 16 KB). The lab pauses while the panel is open. Reports go to a Pages Function
  (`functions/api/feedback.ts`) that validates them (`src/feedback/payload.ts`, shared with the
  app) and stores them in D1 (`physicsguru-feedback`, `migrations/`). Offline, a report waits in
  localStorage and is sent when the browser is online or the app starts; resends are stored
  once (client id, INSERT OR IGNORE). `scripts/feedback-pull.mjs` pulls and groups them. Switch:
  `FEEDBACK_ENABLED` in `src/feedback/store.ts`.
- Rule change: CLAUDE.md's "no runtime network calls" now has this one exception: a report the
  tester chose to send, nothing in the background, no analytics. The server keeps no IP address
  or cookie; a global cap of 600 reports an hour keeps a flood inside the free plan.
- Why: the owner wants testers to report the moment they meet a problem, with the state
  attached, so fix rounds start from replayable reports instead of recollection. D1 needs no
  payment card and is the store Phase 1 plans anyway; localStorage (not IndexedDB) for the
  outbox avoids a database version bump for a few small items.
- Not done: screenshots in reports (the 3D canvas needs preserveDrawingBuffer or a capture
  frame, and images would outgrow D1 rows); Turnstile or per-device limits (would need a
  third-party call or an identifier).
- Source: owner's request, this session.

## D65 — 2026-12-21 — Text size setting; default 15 px (amends the 16 px body-text rule)

- What: Settings → Text size offers 14, 15, 16, 18 and 20 px (the root font size; every rem
  size follows, buttons keep their fixed ≥ 44 px targets). The default drops from 16 to 15 px at
  the owner's request. Five fixed 16 px text styles (next-why, planned, gauge head, vapour-
  pressure table, zoom captions) became 1rem so they follow the setting; instrument and graph
  labels drawn at fixed pixel sizes stay fixed.
- Rule change: CLAUDE.md's "body text ≥ 16 px" becomes "≥ 15 px at the default size"; the
  review-rules test already checked paragraphs at ≥ 15 px and labels at ≥ 12 px, and does so at
  the new default. 14 px is the student's own choice.
- Why: the owner prefers a smaller default; 15 px keeps the tested readability floor for
  Sinhala on small phones, and a student who wants larger (or smaller) text can choose it.
- Found by the tests at 15 px and fixed: `.muted` (0.95rem → 1rem, the same 15 px it had) and
  `small` (a 12 px floor) fell under the paragraph and label floors; button-size checks in the
  e2e specs now allow 0.05 px of rounding (43.95), as review-rules already did. One full run
  also showed exp31 m1 "beaker floating 3 mm over the pan" once, not seen in the next two runs:
  the D61 settling-timing question, not a text-size effect.
- Source: owner's request, this session.

## D66 — 2026-12-21 — A 13 px text size (amends D65)

- What: Settings → Text size also offers 13 px, so the choices are 13, 14, 15, 16, 18 and 20 px.
  The default stays 15 px; 13 px is only an option. The `small` 12 px floor (D65) still holds.
- Layout: the six buttons share one row equally (46 px wide on a 360 px phone, 48 px tall). The
  chosen button's ✓ moved from before the letters to a small corner mark, because inline it
  overflowed the 20 px button; the choice is still shown by the ✓, not by colour alone. The
  e2e test checks one row and no overflow at 15 and 20 px.
- Why: the owner asked for one more smaller size as an option.
- Source: owner's request, this session.

## D67 — 2026-12-21 — The 3D view carries the lesson: fly into the eye, the eyepiece, the scale

- What: sheets 21 and 22 no longer cut to flat drawings. A shared "view through something"
  (`CameraRig` `pov`) flies the 3D camera into the student's eye behind the lens, behind the
  telescope's eyepiece, up to the card, or over the rule or vernier, and back out. While the view
  is close, the whole apparatus stays on screen as a second live 3D view (`InsetView`), so every
  slide, turn and ray is seen moving; a tap on it steps back to the bench.
- Sheet 22: the lens's and mirror's images are 3D pins standing where the simulation puts them,
  cut out by the lens rim and mirror edge (stencil); the camera is the eye, so parallax comes
  from the real perspective, not from a drawing. The rays run from the object pin through the
  lens; they stop short until the image is found, then meet in it (practice only, so the exam and
  the search itself give nothing away). The card's picture is on the 3D card.
- Sheet 21: the view through the telescope is laid on the 3D eyepiece and grows out of it; the
  camera turns with the telescope. Light runs along the beams, seen from above in the inset.
- Readings: the magnified scale is a loupe joined by a line to its mark on the 3D scale.
- Cost: two views a frame (28 draw calls in sheet 22 against 20); what the stage panel covers is
  not drawn. Not yet measured on a real phone.
- Also: pins now have a pointed coloured end at the axis (the old bead floated above the tip).
- Why: owner: "the transition from 3D to 2D helper views are too abrupt and confusing … the 3D
  view should always animate with every change".
- Source: owner's request, this session.

## D68 — 2026-12-21 — One WebGL question, and src/feedback in git

- What: the lab asks once whether the browser can draw 3D and gives that test context back. Before,
  it asked on every render; a browser keeps about 16 contexts and drops the oldest, so the lab's
  own view went blank after a few taps on the sheet (the version on the site has this fault).
  Test: `tests/e2e/webgl-context.spec.ts`.
- What: `.gitignore` had `feedback/` for the downloaded reports, which also hid `src/feedback/`:
  commits f056457 to bf6fe1c do not build from a fresh clone. Now `/feedback/`.
- Source: found by the UI study (three studies and a checker), confirmed by hand.

## D69 — 2026-12-21 — How the app speaks: natural Sinhala for touch and instructions

- What: every Sinhala string (3,097) was read beside its English by one agent and checked by a
  second; 643 were changed. "තට්ටු කරන්න" is gone: an object is chosen (තෝරන්න), a button pressed
  ("…" ඔබන්න), a pin moved (ගෙන යන්න). The table and rules are in `docs/LANGUAGE.md`;
  `tests/unit/wording.test.ts` keeps them. All stay `_review: true` until a teacher has read them.
- The mixed mode keeps English for short app words only: sentences and apparatus names went back
  to Sinhala (amends D20's word lists for sheets 21, 25, 29, 31, 34 and the tester report).
- Corrected on the way: "three halves" for two thirds (30), "sharpen the wires" (21), the literal
  `{list}` (35, 37), and the viva answer on the mean of T₁ and T₂ (30), which was wrong physics.
- For the teacher: ධ්‍රැවණය, වාෂ්පීභවනය, වෙසෙසි අංක, නක්ෂත්‍ර දුරේක්ෂය, පුඩුව, and the new viva answer.
- Source: owner: "'thattu karanna' for touch is awkward, find more of these instances and improve".

## D70 — 2026-12-21 — Home is a door to the virtual lab; the phone's Back works

- What: home shows one large entry, "Virtual lab", with a picture of the real bench; behind it is
  the list of the 16 practicals (picture, number, what is found, the method, the symbol, best
  stars) with tabs for light, heat and electricity. After the first result home also shows the
  next practical and the XP. No three.js on either screen; the 17 pictures are 66 kB, offline.
- Later kinds of material: a second door beside this one (the design study tested two equal
  cards). Nothing is promised on screen before it exists.
- Every screen is an entry in the browser's history: Back goes practical → list → home. Leaving
  an unfinished practical asks first, by the button and by Back; a finished practical is not a
  place to come back to (the next screen takes its entry). A reload still starts at home.
- Why: owner: "the home screen should start with a virtual lab entry … this will allow us to
  design and deploy other types of educational material along with practicals". Back used to
  leave the site and lose the attempt (UI study).
- Rejected: a shelf with an "added later" tile (half the first screen empty or a promise) and a
  map of 16 numbers (means nothing to a new student).
- Source: owner's request; design study with three mockups, this session. Short titles are drafts.

## D71 — 2026-12-21 — A lean step panel: the controls first

- What: when a step opens, the panel shows the title on one line, two lines of instruction with
  "More", and then the controls; the waiting line stands beside Next (a tap shows all of it). A
  half-way sheet is as tall as its content, up to 62 %, and the 3D view gets the rest. Before, 29
  of 38 steps on a 360 × 640 phone opened with no control in sight (UI study).
- An answer to an action takes the instruction's place instead of coming in above the controls,
  which moved them under the finger; a click counts only on the button where the press began.
- A hint is brought into view and says that it costs 2 %.
- Balance views (26–29, 31) are framed from the pan to the pointer. Water stops at the brim in
  26, 28 and 30, as it did in 29. Notices use the width of the screen; sliders have the app's
  colour. Sheet 21 turns the telescope to a wall and then to a window with a far tree in 3D.
- Left for later, from the same study: saving an unfinished run with "Continue", splitting long
  instructions, the finished circuit diagram in 32–34 (before one of them is tested), a closer
  view of long benches, fewer identical readings (ask the teacher).
- Source: UI study (student walkthrough, design review, checker), this session.

## D72 — 2026-12-21 — A theory intro in the practical's own 3D scene

- What: before its first step a practical can play a short film in its own scene. Sheet 26 has
  the first: the sample is heated, rides down the chute, the student guesses the final
  temperature (90, 64 or 35 °C), heat flows until the temperatures are equal, the two sides of
  m S (θs − θm) = (m_w S_w + m_c S_c)(θm − θR) rise from the things they describe, the unknown S is
  picked out, and the camera flies to the practical's own first view.
- Length: 17.5 s, plus up to 4 s for the guess (the owner asked for 10–15 s; both judges found 15 s
  too short to read the captions and the equation).
- It plays by itself on the first visit only; then a "Theory" button in step 1. Skip is always one
  tap; holding a finger on the scene pauses; reduced motion gives stills and Next. Never with
  `?debug=1` (unless `&theory=1`).
- How it was chosen: three working prototypes (a flight through the lab; inside the particles; the
  student does it), filmed and scored by a student and a teacher view. Both chose the flight, with
  the guess from the third. Rejected: particles (heat drawn as flying objects, S ringed on one
  atom) and a bar picture (leaves the 3D view, a new code to learn).
- Checked physics: energy balances at every moment (`tests/unit/theory26.test.ts`); the values in
  the film are an example (200 g, S = 386), not the student's hidden sample; "no heat is lost to
  the surroundings" is stated, as the practical corrects for it later.
- Pieces for the next sheets: `src/engine/theory.ts` (types), `src/ui/TheoryPlayer.tsx`; an
  experiment adds `theory/` with a story (camera keys, apparatus as functions of time), a stage and
  its words. Each new one needs about as much work as a stage of a practical.
- Not measured on a real phone. The Sinhala words are drafts for the teacher.
- Source: owner's request ("a short 10–15 second quick theory explanation before the practical with
  3D animation … do multi-agent design study"), this session.

## D73 — 2026-12-22 — Every practical gets a theory intro; one kit, one set of rules

- What: the owner asked for an intro in every practical before the next deploy. The parts of sheet
  26's film that every sheet needs are shared (`film.ts`, `FilmSet.tsx`); the recipe is section 8
  of the playbook; `tests/unit/theory.test.ts` and `scripts/theory-film.mjs … check` hold every film
  to the same rules (length, reading time, one right guess, last frame = first view, no word
  over another).
- Sheet 22: the rays from the object pin meet in the image; the eye swings behind the bench and the
  tips part, the pin slides, and they stay together. (ii) the same with the concave lens's virtual
  image and pin B's image in the plane mirror. Then 1/v − 1/u = 1/f with f picked out.
- The other 13 were built by six agents to the recipe, each film reviewed here (story, physics,
  Sinhala). What each one shows: 21(i) two beams off the prism, 2A; (ii) the deviation shrinks,
  stops, grows; 25 molecules on the bulb's wall, M raised at constant volume; 27 the same
  calorimeter twice; 28 ice stays at 0 °C while it melts; 29 condensing gives +9 °C, cooling +1 °C;
  30 places for vapour fill as the air cools; 31 heat through every section, 50 W; 32 E shared out in
  three parts; 33 needle left, right, zero, equal heights; 34 inside the wire, then the balance point
  moves; 35 height = potential, E₁ and E₂ as bars; 37 the bar gets shorter when the cell gives current.
- `tests/unit/theoryPhysics.test.ts` checks the relations and balances inside the films.
- Changed from the brief: 32 shows more current, less V, because the sheet's voltmeter is across the
  rheostat (with the key open it reads 0, not E). 33 uses the notebook's R′/l = R/(100 − l).
- Shared for circuits: `filmWires.ts`, `FilmCircuit.tsx`, `FilmPot.tsx`.
- Found on the way in the practicals: 27's fan blew away from the calorimeter; 34's water bath stood
  half inside the back wall; the waiting line was one word wide in the side panel of a phone held
  sideways. All fixed.
- For the teacher: the simplifications (exaggerated ion shaking and molecules, one step after the
  other in 28 and 29, r = 2.5 Ω in 32, height as potential) and every new Sinhala line.
- Not done: a real phone; the camera shifts a little at the handover in 31 and 21, whose first sheet
  opens taller than the film expects.
- Source: owner, this session ("yes and keep iterating until all have this").

## D74 — 2026-12-22 — The wiring steps of 32, 33 and 34 show the finished circuit diagram

- What: the step opens on the finished diagram; "Connect the wires" goes to the board, and a
  "Circuit diagram" button beside "Check" brings it back (free: the printed sheet shows it too).
  The instruction no longer points to a figure that is not on the screen.
- Why: the text said "as in the circuit diagram above" and only loose symbols were there (UI study
  no. 13).
- One source: the diagram draws the sheet's own wire list (`SHEET_WIRES`), which the check and
  auto-fill use. `tests/unit/circuitFigure.test.ts` holds each to a circuit the check accepts.
- Sheet 32: parts where figure 32.1 has them, signs as in step 1 of the method (cell + to ammeter +);
  the printed figure has the cell the other way round (Q23.5).
- Also fixed: on phones under 750 px tall the sheet (never under 300 px) covered the bottom row of
  every wiring board and the foot of the graphs, because the overlay ended at 40 %. It now ends at
  the sheet. The boards of 32–34 are lower, so they fit a 360 × 640 screen with 44 px terminals;
  35 and 37 scroll there. `tests/e2e/wiring.spec.ts` checks all five.
- Check and the diagram button sit above the wire list, so a long list does not push them away.
- Shared: `src/ui/circuitSymbols.tsx`, `circuitFigure.ts`, `CircuitDiagram.tsx`, `WiringPanel.tsx`,
  `BridgeWiring.tsx` (33 and 34 had the same drawing twice).
- Not done: 35 and 37 still point to the 💡 hint instead of a diagram. Not tried on a real phone.
- Source: owner ("Fix the 3 and then push"), this session.

## D75 — 2026-12-22 — The finished circuit diagram in 35 and 37 too

- What: the same as D74, which left these two pointing to the 💡 hint. Sheet 35 has two diagrams:
  (a) for the wiring step and (b) for the rewiring step, which also opens on its diagram.
- 35 keeps E₁ = the Leclanché cell (Q25); the printed figures name the Daniell cell E₁.
- Parts stand where figures 35.1, 35.2 and 37.1 have them. The unit test holds all six diagrams to a
  circuit the check accepts.
- The boards of 35 and 37 are lower too, so all five fit a 360 × 640 screen without scrolling.
- Not tried on a real phone.
- Source: owner ("add the same diagram to 35 and 37 and push"), this session.

## D76 — 2026-12-22 — In a wiring step the notices lie over the panel's foot

- What: while the diagram or the wiring board is up and Next is not open yet, a notice lies over the
  foot of the panel (in landscape, of the side panel) instead of the top of the overlay. It still
  goes away after 4.5 s or on a tap. Once the circuit is right, notices are at the top again, so
  they never cover a Next that can be used.
- Why: in 35 the notice that k₁ and k₂ were opened covered the driver circuit in diagram (b), and
  the terminals under it could not be touched meanwhile.
- `tests/e2e/wiring.spec.ts` checks it at three sizes.
- Source: owner ("move the 35 (b) notice off the diagram and push"), this session.

## D77 — 2026-12-22 — "Ask a teacher": accounts and a moderated question board (amends D64's network rule)

- What: a student asks about the step they are on; the class teacher publishes the question for
  everybody (with an answer, or first without one) or declines it with a fixed reason. "I have this
  doubt too" orders the unanswered ones. Not a chat: a chat needs somebody watching all the time,
  and private messages are how strangers reach children.
- **Open to all without an account:** every practical, the results and every published answer (the
  owner's rule). A class only adds asking and "I have this doubt too".
- Roles: one admin (made once with a setup code), teachers (only the admin accepts them), students
  (one class at most, joined with a class code, and accepted by the teacher).
- Student data: a username, a hashed 6-digit PIN, "under 16" yes or no, and the class. No email,
  phone or real name is asked for. Under 16, the teacher must confirm a parent's written consent
  (Personal Data Protection Act No. 9 of 2022: a child is under 16, and a child's data needs the
  parent's consent; its main duties start on 1 January 2027). A student can delete the account:
  published questions stay without an author, everything else goes.
- Safety: phone numbers, links and chat-app names are refused from students and teachers; anybody's
  report hides a post until an adult has looked (once; "the physics is wrong" only flags it); words
  that suggest danger put a question first, show it to the admin and show the child helpline 1929;
  every action of a teacher or the admin is logged.
- Server: `server/ask.ts` in web-standard code, so Cloudflare, the tests and `scripts/ask-dev.mjs`
  run the same file. Hashing is 20 000 PBKDF2 rounds, because 50 000 took 14 ms on a PC and the
  free plan allows 10 ms; the secret `ASK_PEPPER` and a 15-minute lock after five wrong tries
  protect the short PIN.
- Switch: only with `?ask=1` in the address (`src/ask/flag.ts`). Without its database and secret the
  server answers "not open yet". Nothing is deployed.
- Not done: peer answers, the progress dashboard and teacher feedback on it, telling a teacher that
  a question has arrived (they see it when they open the app). Before it opens: `docs/DEPLOY.md`.
- Source: owner ("yes, build the question board … admin, student and teacher accounts"; "any student
  should be able to test and view the experiments without a class code"), this session.

## D78 — 2026-12-22 — A detailed theory animation for every practical, at the student's pace

- What: besides the intro of D72/D73 (unchanged) every practical has a longer version for a student
  who has not learned the topic: 16 films, 5 or 6 parts each, 2 to 4 minutes of watching time. It
  stops after every part. Back, play or pause, next, and a list of the parts; two or more questions
  with the reason; the relation grows term by term under the 3D scene.
- Where: a "Theory animations" door on the home screen with a list by section; a "Detailed theory"
  button in step 1 beside the intro's replay, and on the results. It lies over the practical, which
  stays as it was; the phone's Back closes the lesson, not the practical.
- How: the intro's own scene, run slowly along its story time (`src/engine/study.ts`,
  `src/ui/StudyPlayer.tsx`). Captions are sentences in a panel, not floating words: a learner needs
  whole sentences and time, and the panel keeps them off the bench. One view of the lab at a time:
  the lab's 3D view is put away while the lesson is open.
- New 3D: two samples side by side with their heat as arrows, to scale (26, 27, 28, 29), for "twice
  the mass, twice the heat" and for the size of S and L.
- Rejected: only slowing the intro down (its captions are four words long and it has one question);
  sound (no Sinhala voice that works offline).
- Rules: playbook section 9; `tests/unit/study.test.ts`, `studyPhysics.test.ts`,
  `tests/e2e/study.spec.ts`, `scripts/study-film.mjs`.
- For the teacher: all new Sinhala (`_review`), and these simplifications. 26: the example metal is
  copper. 27: the rate Q/t in place of dQ/dt. 28, 29: melting then warming, condensing then
  cooling, one after the other (29 says so on screen). 30: "places" for vapour; the vapour pressure is
  taken as the table's value at the dew point. 31: the area as "a thicker rod carries more". 34:
  electrons as balls that strike ions. 21(i): glancing angles A/2 in place of angles of incidence.
  25: the open limb's column read as the pressure above the atmosphere's.
- Not done: tried on a real phone; read by a student.
- Source: owner ("the theory seemed a bit fast for a student who has not learned … build longer
  versions … list them in the home page … link them at the beginning and end of each practical"),
  this session.

## D79 — 2026-12-22 — Mastery levels, sharing by choice, and teacher feedback

- What: "My results" opens with the student's skills (procedure, readings, graph, calculation, viva),
  each on one of four steps: Starting, Developing (40 %), Secure (70 %), Exam-ready (90 %, with at
  least one result in exam mode). Under it, the change from the student's own earlier results and
  one next step. It needs no account and stays on the device. No ranks, no class averages.
- A level is the middle one of the last three results, over all practicals together, so one bad day
  does not count. Practicals differ in difficulty, so a change can partly come from the practical.
- Sharing: off until a student in a class switches it on, from that moment (earlier results on the
  phone only with a second tick, because a phone may be shared). What goes: which practical, when,
  mode, and the skill scores. Switching off or leaving the class deletes the teacher's copy.
- Feedback: the teacher must write both what went well and what to do next. It stands above the
  scores. The admin can read all of it, and a student can point the admin to one; the teacher can
  then not delete it.
- Why these rules: feedback helps by the information in it (Wisniewski, Zierer & Hattie 2020, 435
  studies, d = 0.48), and more than a third of feedback interventions made performance worse (Kluger
  & DeNisi 1996), mainly when it points at the person. Mastery programmes raised exam scores in 108
  evaluations (Kulik, Kulik & Bangert-Drowns 1990; disputed by Slavin). Comparing with oneself is
  well argued (Hughes 2011), but no strong proof that it raises marks was found.
- Behind `?ask=1` like D77, except the skills card, which is part of "My results" for everybody.
- Source: owner ("yes, build the dashboard with students choosing to share"), this session.

## D80 — 2026-12-22 — Everyday English words inside sentences in the mixed mode (amends D20)

- What: in `sien`, words such as admin, teacher, student, class, account, PIN, phone, online and
  results are in English inside Sinhala sentences too, not only in short labels. The allowed words
  are in `src/i18n/everyday.json`; the test refuses any other. Physics and apparatus words stay
  Sinhala, and the full Sinhala mode is unchanged.
- Why: the old rule, one script per string, left "පරිපාලක" and "ගුරුවරයා" in the sentences, which
  students do not say.
- Source: owner ("words like admin, teacher are commonly used and should be in the sinhala english
  mode in english"), this session.

## D81 — 2026-12-22 — The admin's dashboard, and how the admin account is made and recovered

- What: five tabs. Overview: what needs a person now (urgent and reported questions, feedback a
  student has shown, teachers waiting, a question older than 2 days), four totals, the switch that
  closes asking, and the five steps students ask most about. Then teachers (with waiting questions,
  answers and feedback in 30 days, last sign-in day), questions, feedback and the log.
- Only counts on the overview, no student names: the admin needs a student's name only with a
  question or feedback that was reported or is urgent.
- Closing asking: guidance for children's communities is to make a board read-only when nobody can
  look after it. It stops new questions in every class; answers stay readable.
- The admin account: made once at `?ask=setup` with the server's setup code; the password (14
  characters or more) is typed there by its owner and never written anywhere else. With the code and
  the same username the same page sets a new password. Without the code on the server, nobody can.
- Locking by username alone would let anybody who knows the admin's name lock the account again and
  again. A browser that has signed in before has its own count of wrong tries.
- Source: owner ("I will be the admin and design a admin dashboard too"), this session.

## D82 — 2026-12-22 — The short theory films stand still while new words are read (amends D72)

- What: when text appears, the picture eases to a stop, waits, and goes on by itself. A wait is at
  most 3 s: two words a second, less part of the time the words stay up while the film moves on. A
  tap goes on at once. The student's guess, Skip and hold-to-pause are as before.
- The films' own time lines are unchanged (12 to 20 s of story); on screen they now take roughly
  half a minute to 40 s in Sinhala. The waits come from the label times (`src/engine/theoryPauses.ts`),
  so a new film has them without adding anything. `tests/unit/theory.test.ts` holds every film to it.
- Why: a teacher liked the short films, but wanted a pause when text appears, to read and understand.
- Source: a teacher's feedback, passed on by the owner, this session.

## D83 — 2026-12-22 — Effect sounds, tried in practical 26 and its films

- What: short sounds with what is seen (a stand put down, a rider on the beam, the burner catching,
  the cork, the pieces sliding and splashing, a part of the relation appearing) and quiet
  backgrounds while something goes on (flame, boiling, pouring, stirring). In a still picture only
  the flame and the boiling go on, softly.
- Calculated in the app (`src/sound/synth.ts`): no audio files, so nothing to download, no licence,
  and it works offline. All of them take about 0.13 s of calculation on a PC, spread out beforehand.
- The switch is Settings → Sounds, still off by default, now also a loudspeaker on the films and in
  the lab. Every sound goes with something visible; no background music, which can distract.
- A practical only listens to its own stores (`sounds.ts`), so no step knows about sound.
- `scripts/sound-video.mjs` records a run and mixes in the same waveforms at the logged times.
- Not done: the other 15 practicals (D84); a listening test on a phone's loudspeaker.
- Source: a tester's feedback passed on by the owner ("accent sounds like in games when animation
  happens"), this session.

## D84 — 2026-12-22 — Effect sounds in every practical and film (after D83)

- What: all 16 practicals and their 32 films. New sounds: key, jockey, ice, fan, steam, running
  water, a beam of light, many small hits (molecules, electrons on ions), and a soft tick for each
  degree or centimetre something is turned or slid.
- The balance riders are the quietest sound of all (0.14 of full): one weighing moves dozens.
- A practical fills in a list (`src/experiments/<id>/sounds.ts`): what to watch in its run store and
  what is heard when it changes (`src/sound/lab.ts`). A film lists what happens on its bench;
  captions, the parts of the relation and the answer sound by themselves (`wordHits`).
- Wires, current and light make no sound in a real lab: only what closes, touches or appears is
  heard. The knocking of electrons and molecules is part of the enlarged picture it goes with.
- Source: owner ("sounds are good, add them to the other 15 … reduce the volume of the scale weight
  movement"), this session.

## D85 — 2026-12-22 — A closed wall muffles what is inside

- What: boiling, stirring and splashing inside a vessel are dull (low-pass at 380 Hz) and a little
  under half as loud while its wall is closed; in the cross-section they become clear and loud, in
  about a third of a second. In the films it follows the wall as it opens. Only 26 and 28 have the
  button; the steam generators of 29 and 31 are closed cans and stay dull.
- Source: owner ("sound effect volume change and muffled effect when toggling the cross section
  view"), this session.

## D86 — 2026-12-24 — First tester reports: words for angles, and a look at the answers after an exam

- Reports: 8 through the 🐞 button, 21 to 23 December (6 on sheet 21, 1 from the home screen, 1 note).
- Words: a minute of angle is **කලා** and a second **විකලා**; මිනිත්තු and තත්පර are for time only.
  The angle of the prism is **ප්‍රිස්ම කෝණය**, as printed on the sheet and in the official practical
  handbook (it was ප්‍රිස්මයේ කෝණය). Both are in the glossary; `review.test.ts` keeps them.
- After an exam, the results have "Look at your answers": every question and every calculation, count
  and table step with the student's answer, the right one and a short reason. Right values come from
  the student's own readings. A step that follows from their own earlier value counts as right, as
  in the score. Practice does not show it: practice helps at each step.
- How: `review` on a `StageModule` (`src/engine/review.ts`), read by `AnswersReview`.
- Limit: the readings and the graph are not in the list; the mistakes card names those.
- Open: help after wrong tries in practice (graded hints, unlocking an answer) waits for the owner's
  decision on the design.
- Source: tester reports; the owner approved these parts, this session.

## D87 — 2026-12-24 — Hints that cost marks, unlocking, and game rewards (first in 21(i))

- Why: a tester asked for the right values after a wrong one; the owner does not want answers given
  away. In tutoring programs, clicking through hints to the answer goes with poorer learning (Baker,
  Corbett & Koedinger 2004).
- Practice, count and calculation of 21(i) only: each new wrong answer opens the next hint: a nudge,
  the relation, the student's own numbers. Right after 0, 1, 2, 3 wrong tries: 100, 80, 60, 40 % of
  the step. A fourth: the detailed film ("Ask a teacher" once the board is open), or unlocking the
  answer, asked about first, which gives no marks. Steps before it must be right, and are then fixed.
- The same answer checked again opens no hint. A step made wrong by a corrected earlier one costs
  nothing. A changed answer has no ✓ or ✗ until it is checked, and "Next" checks it first. "Restart
  this step" keeps the tries. These replace "the first check counts" (practice, 21(i) only).
- Exam: no hints, nothing unlocked, as before.
- Rewards, all practicals, worked out from the saved attempts and never stored (`rewards.ts`): 2× XP
  for the first exam of a practical with 70 % or more; 3× for the first with three stars for
  everything; a free pass for each practical first passed so, and for every third week in a row (at
  most 3 in hand). A pass unlocks one answer without losing XP.
- **They change XP only**: never marks, stars, skill levels or what a teacher sees.
- The streak counts weeks, not days: exams and days without internet must not break it.
- Game words are English in both Sinhala modes (streak, bonus, free pass, unlock, XP).
- Open: the other practicals (six tables there still open after two wrong checks), after the owner and
  a tester have tried 21(i); the guide; the teacher's check of the hints.
- Source: owner ("3 levels of hints … unlock answer that will penalise", "free passes or 2x 3x
  bonuses", "build it in 21(i)", "use english words for gaming stuff"), this session.

## D88 — 2026-12-24 — The hints in all 16 practicals; the relation is told by the second one

Extends D87 (which was 21(i) only) and replaces the part of T27 that showed right values.

- Every table and calculation in practice has the three hints and the unlock. One shared part
  (`src/engine/stepHelp.ts`, `HelpedSteps`, `Formulas`); a practical adds `help.ts` and the texts
  `hint.<step>.1`. The second hint is the reason the review already gives (`calc.wrong.*`), without
  its "Step 3 is wrong:". The third is made from the student's own values.
- **Relations are hidden in practice until the second hint of their step, or until it is right**: in the
  notebook, in the step's name and in the instruction. The law, the line's equation and the constants
  stay, because the thinking is to get from them to the relation. The 💡 of these stages gives units
  and ideas only.
- The tables of 22, 25, 33, 34, 35 and 37 no longer open after two wrong checks: they open when right or
  unlocked.
- No try is counted for a step worked from an earlier wrong one where the check does not follow the slip
  through (`needs`), nor for the right value rounded too far. A step of the first kind has no ✗.
- **An exam says nothing after "Check"**: it used to name the first wrong step and its relation, and to
  put right values into the table. Now: "Your answers are in". Its formulas stay as on the sheet (open
  question to the owner).
- Fixed: after unlocking in 21(i) and "Restart this step", the empty fields stayed locked. An answer
  that was unlocked before can be unlocked again without a question or a second free pass.
- Checked by `tests/unit/hints.test.ts` for all 16: it reads the drawn panels, works out every third
  hint and checks that the result is accepted.
- Open: the teacher's check of the new Sinhala; a teen tester on the hints.
- Source: owner ("hints, not answers", D87; "yes proceed" to both the other practicals and hiding the
  formulas), this session.

## D89 — 2026-12-24 — An exam keeps the formulas, and says that the real one may not

Closes the open question in D88. In Exam mode the notebook still shows the sheet's formulas, with one
line under them (`help.formulasExam`): in the real exam you may not be given these formulas, so learn
them. The same is in both guides. Practice does not show the line.

- Source: owner ("it is fine but note that to the students"), this session.

## D90 — 2026-12-25 — Accounts: an invite code for students under 16, and the server set up (amends D77)

- **Guests** (nobody signed in) keep everything: practicals, results, films, published answers. An
  account in a class only adds asking, "I have this doubt too", sharing results and feedback.
- **16 or older**: the student says so, uses the class code, and the teacher accepts.
- **Under 16**: the class code is refused. The teacher first has the letter from a parent or guardian,
  confirms it, and makes an invite code (8 letters, once, 14 days). The student is then in the class at
  once. Before, the account was made first and the consent came after; now nothing about a child is
  stored before the consent. In a new class the new teacher needs the letter too.
- **Not Google sign-in for the age**: it gives an email address, not a checked age, and under-16s can
  have one. It would add emails to what we store and a call to another company.
- What a student says about their age is not checked by the app. The teacher knows the class: the page
  tells them to remove a request from somebody they know is under 16 and ask for the letter.
- Hashing is 10 000 PBKDF2 rounds, not 20 000: on Cloudflare a new account took 13 to 15 ms of CPU and
  a sign-in 7 to 11 ms, and the free plan allows 10 ms. `ASK_PEPPER` and the lock protect the PIN.
- Fixed: a name locked by a stranger's wrong PINs also stopped its owner from changing the PIN on their
  own phone. The admin's and the teacher's pages read the database side by side (3 s became 0.6 s from
  Europe, where each call takes 0.3 s; the database is in Asia, near the students).
- Test copies (any branch but main) have their own accounts database and no tester reports.
- Source: owner ("we need to deploy that"; "anyone to be able to use the app in the guest mode"; "a
  requirement to send teacher a parent approval letter and ask teacher to give them a invite code"),
  this session.

## D91 — 2026-12-25 — The admin sees students and shared results; the account type in the settings (amends D77, D79, D81)

- The dashboard has a **Students** tab: every student account (username, teacher, class, under 16, day
  joined), and for each practical the shared results, exam-mode results and the average score of each
  skill. A student who shares opens to the same levels and results the teacher sees, and all feedback.
  The admin cannot write feedback, and sees no result of a student who does not share. Guests' results
  never leave their phone, so they are in no number here.
- D79 told students that only their teacher sees the results. The sharing card now names the admin of
  the app too, also where sharing is stopped. No student account existed when this was changed, so
  nobody had agreed to the old wording.
- The averages are for the admin only. Students still see no average or rank (D79). They count every
  shared result, so one student who repeats a practical weighs more; the number of students is beside it.
- The list holds the 1000 latest accounts, with a search in the app.
- **Settings → Account**: the type of account (guest, student, teacher, admin), the way to its page,
  sign out and change PIN or password. The owner had signed in and could not find the dashboard: the
  door was only there with `?ask=1`. A device where somebody has signed in now keeps the door and this
  card, and the door says "Admin dashboard" for the admin. Everybody else still sees neither.
- On the device only the last type of account is remembered. The settings ask the server who is signed in
  only where that is not "guest".
- Source: owner ("where is my admin dashboard", "Admin should have access to student metrics as well",
  "notify the account type at settings/account"), this session.

## D92 — 2026-12-25 — Everybody can sign in from the settings (amends D77, D91)

- **Settings → Account** is there for everybody: "Guest (no account)" and a button to the page where one
  signs in, joins a class with a code or applies as a teacher. The published answers are on that page too.
- The "Ask a teacher" door on the home screen and the buttons in the practicals stay hidden until
  somebody signs in on the device, or with `?ask=1`. Signing in shows them at once, without a reload.
- Why: the owner opened the plain address and found neither the door nor a way to sign in. Teachers would
  have had the same trouble with a special address.
- What it opens: anybody can now send an application as a teacher; the admin accepts or rejects it. A
  student still needs a code from an accepted teacher.
- The settings ask nothing from the network for a guest. `?ask=setup` has a "Sign in" button too.
- Source: owner ("add Sign in to Settings and deploy"), this session.

## D93 — 2026-12-25 — A teacher the admin chooses can accept new teachers (amends D77, D81)

- On the dashboard, under **Teachers**, the admin lets an accepted teacher accept and reject new teachers
  (`users.can_accept`). That teacher's class page then has a **New teachers** part, and their account card
  says so. The admin can still do it too.
- **One right, not a second admin.** Such a teacher sees the name, school and contact of those who are
  waiting, and nothing else of the admin's: no other class, no student of others, no log. They cannot block
  or unblock anybody, make a new password for a teacher, or pass the right on. The app is for children, so
  the pages that show every class stay with one person.
- The admin takes the right back at any time, and it works at once. Blocking a teacher takes it too, and it
  does not come back when the teacher is accepted again.
- The log says who accepted or rejected whom, and who was given the right. A rejected application is
  deleted, so the log shows no name for it.
- The application form said that only the admin sees the contact. It now says: those who accept teachers.
- Needs `migrations-ask/0005_accepts.sql` in the database **before** the deploy.
- Source: owner ("give admin rights to a teacher so that he can accept new teachers"), this session.

## D94 — 2026-12-25 — "Still curious?": from the street to the edge of what is known (Experiment 26 first)

- **What:** a page per practical that starts with a puzzle (26: why the sand burns and the sea is cool)
  and goes deeper with every section: around you, "What if…?", try it at home, films, reading, go deep,
  nobody knows yet. Everything written in the app works offline.
- **Where it is offered:** at the end of the detailed theory film, on the results, and in the list of
  films. **Not** at the end of the short film: that one ends with "Now it is your turn!", and a way out
  there would take students away from the practical they are about to do.
- **Questions before answers:** every answer is shown only when it is asked for.
- **"What if…?"** runs on the practical's own 3D bench and physics (`src/sim/whatIf26.ts`): the student
  says first what one change will do, then sees it, with the curve beside the usual one. No marks, XP or
  record, so that a wrong guess costs nothing. Two answers are there on purpose: in Nuwara Eliya the
  temperatures change but S does not, and brass cannot be told from copper with this thermometer
  (two readings differ clearly only from 0.2 °C).
- **No XP for opening links:** they would be tapped for the points.
- **Links** open outside the app and only on a tap; no video is built in, because that would load
  trackers. The page itself calls nobody. Each link says its language, length and depth (1 to 5).
  `node scripts/check-links.mjs` finds dead ones. All nine are in English: the one Sinhala lesson found
  was 1 h 43 min long. The teacher's choice of Sinhala films is open.
- **"Nobody knows yet" must be checked against the news:** the first idea (is there a second critical
  point of water?) had evidence published in March 2026. The question asked now, whether that has to do
  with life, is one that a scientist of that study asks.
- Sources: OpenStax University Physics 2 (sections 1.4 and 2.3), NOAA JetStream, USGS, Polar Night Energy,
  HyperPhysics, Pathak et al. PNAS 2021, Stockholm University and Physics World 2026. The films were chosen
  by their descriptions and publishers; nobody has watched them for us yet.
- Not built: a private notebook for "I wonder…" (offered to the owner).
- Source: owner ("spark students' curiosity and awaken the inner scientists"; "build all 3 ideas for
  Experiment 26"), this session. The other 15 follow after the owner, the teacher and students have
  tried this one.

## D95 — 2026-12-25 — The motto on the About page

"Aloko Udapadi" (ආලොකො උදපාදි, "light arose"), from the Dhammacakkappavattana Sutta (SN 56.11), as what
drives the project, in Sinhala and Latin letters with its meaning. Source: owner, this session.

## D96 — 2026-12-26 — "Still curious?" for all 16 practicals (extends D94)

- Every practical has the page of D94: its own puzzle, cards, four to six "What if…?" tests on its own bench
  (`src/sim/whatIf<NN>.ts`; heat and electricity with a graph, the light benches with the angle or distance drawn
  in the scene), a home test, links, and an open question. Pages are found by their place in the folders.
- The shared part is `src/ui/WhatIfShell.tsx`. A test borrows the practical's run store; while it is there the
  driver notes no mistakes and shows no notices, so an attempt is not changed. The store comes back as it was.
- No two practicals have the same puzzle or the same home test. Home tests have no flames, boiling water, mains
  electricity, short circuits or lenses in the sun.
- "What if…?" shows on purpose what does **not** change the result: Nuwara Eliya (25, 26), another amount of water
  (26, 29, 30), a weak driver cell (35, 37), denser glass in 21(i), half the lens covered (22(i)).
- Each open question was checked against news up to December 2026. Two were rewritten because of 2026 papers (light and
  evaporation in 29, the best metal conductor in 31).
- The words, numbers and links were written by helpers of Claude and read by Claude; no teacher has read them and nobody
  has watched the films.
- Source: owner ("proceed to apply this to all the experiments"), this session.
