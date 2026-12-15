# PhysicsGURU — Phase 0 build brief (offline prototype of Experiment 26)

You are setting up a new project in this git repository and delivering the first playable, fully offline prototype. Read this whole brief first, then reply with a short implementation plan (milestones, folder layout, dependency list) and wait for my "go" before writing code. After that, work through the milestones, committing after each one.

---

## 1. Product context

**PhysicsGURU** is a free, gamified 3D virtual physics lab for Sri Lankan G.C.E. A/L students (Sinhala medium first, Tamil and English later). Many students rarely do real practicals because schools lack equipment and the final exam has no hands-on test, but they still need to know the apparatus, procedure, readings, graphs, calculations, precautions and sources of error.

The first experiment is **Experiment 26 (පරීක්ෂණ අංකය 26): determining the specific heat capacity of a solid in small pieces (insoluble in water, non-reactive) by the method of mixtures**, using a steam/boiling-water heater (the sheet calls it a "Nicholson heater", නිකල්සන් තාපකය). The original Sinhala lab sheet is in `docs/reference/` if I have added it; treat its content below as the source of truth.

Audience and constraints:
- Teenagers (16–19) on **cheap Android phones**, often on weak or no mobile data; school PCs second. iPhone via Safari "Add to Home Screen".
- The app is **free**, so there is no budget for paid services. Phase 0 has **no backend at all**.
- It must **work fully offline** after the first load.
- It must feel like a polished mobile game, not a dull simulation, but be **guided and scored step by step**, because research shows unguided virtual labs work poorly for adolescents.

## 2. The overall project plan (build Phase 0 so it fits all of this)

Phase 0 is the first step of a larger plan. Do not build later phases now, but make choices that will not have to be undone.

**Roadmap (each phase starts only after its gate is passed):**

| Phase | Scope | Gate |
| --- | --- | --- |
| 0 Prototype (this brief) | Grey-box Experiment 26, heat model, Sinhala UI, offline PWA, local results | Teacher + 5 students finish it on a cheap phone |
| 1 Pilot | Final 3D look, exam mode and scoring, teacher dashboard, Cloudflare backend, sync | One real class: most students finish, results are useful to the teacher |
| 2 Launch | Google Play release, Tamil and English, 3–5 more heat experiments reusing the apparatus | Free hosting tier holds up; teachers ask for more |
| 3 Scale | All A/L physics practicals, teacher question bank, possible partnership with the Ministry of Education / NIE (e.g. the e-Thaksalawa platform) | Grows with demand |

**Target architecture (Phase 1 onwards):**
- **Hosting:** Cloudflare Pages / Workers static assets for the app and 3D files (free and unlimited for static requests, which matters because each lab is a 10–15 MB download). **Cloudflare Workers** for a small JSON API and **Cloudflare D1** (SQLite) for classes and attempts. The free plan allows about 100,000 Worker requests and 100,000 D1 row writes a day. Firebase and Supabase were rejected: Firebase's free hosting transfer is too small for 3D assets, and Supabase pauses free projects after a week of inactivity (school holidays).
- **Distribution:** one PWA for everyone. Android: install from Chrome, and also publish to Google Play as a Trusted Web Activity built with Bubblewrap. iPhone/iPad: Safari → Add to Home Screen; no App Store version planned.
- **Accounts:** no email or phone numbers. A teacher creates a class and gets a 6-character class code; students join with the code, a nickname and a PIN. Teachers see attempts, stage scores, mistake tags and class-wide common mistakes, and can export CSV.
- **Sync model:** the experiment always runs entirely on the device. Finished attempts are queued in IndexedDB and sent in one request when online. So the Phase 0 attempt record **is** the future sync payload: keep it versioned, typed and self-contained (about 2–3 KB).
- **Privacy:** Sri Lanka's Personal Data Protection Act applies from 1 January 2027, and some users may be under 16. Collect the minimum, add no ads or third-party trackers, and support deleting a class and its data.

**3D asset approach:** no full-time 3D artist. Working apparatus is built from code primitives or Blender Python scripts with separate moving parts. Background props (bench, shelves, bottles, cosmetics) may later come from AI 3D generators, exported as compressed glTF (Meshopt/Draco + KTX2). A freelancer does a short style guide and a final polish. So keep every apparatus piece behind a component interface that can swap primitive geometry for a glTF model, with named nodes for the moving parts.

**Content model:** more experiments will follow, so Experiment 26 should be the first instance of a reusable pattern: a stage state machine, shared apparatus components (thermometers, balance, stopwatch, burner, tripod, calorimeter), a shared sim/instrument library, per-experiment content and scoring config, and per-experiment locale strings. Write the "how to add a new experiment" section of the README with that in mind.

**Gamification (keep the hooks, build only the basics now):** stars per stage, XP, a precision badge, practice mode (hints, undo) and exam mode (timed, no hints). Later: streaks, cosmetic lab coats/avatars (earned, never sold), weekly "mystery metal" challenges, and an opt-in class leaderboard by nickname.

## 3. Phase 0 goal and gate

Deliver a grey-box but complete, playable Experiment 26 in **practice mode**, in Sinhala, running offline as an installable PWA.

**Gate to pass:** the teacher and 5 students can finish the experiment on a low-end Android phone, offline, and the result they calculate is physically sensible.

Out of scope for Phase 0: accounts, backend, teacher dashboard, sync, leaderboards, final 3D art, Tamil/English translations (English strings exist only as a fallback/dev language), Google Play packaging.

## 4. Tech stack (use these unless you have a strong reason; ask before adding other major dependencies)

- **pnpm**, **Vite**, **React**, **TypeScript** (strict).
- **three**, **@react-three/fiber**, **@react-three/drei** for 3D.
- **zustand** for app/game state.
- **vite-plugin-pwa** (Workbox) for the service worker and manifest; precache everything needed to play.
- **idb** or **Dexie** for IndexedDB storage of attempts.
- **i18next + react-i18next** (or a tiny typed i18n of your own) with locale JSON files: `si` (default), `en`, `ta` (empty placeholder).
- **@fontsource/noto-sans-sinhala** (and Noto Sans for Latin), self-hosted, no Google Fonts CDN.
- **Vitest** for unit tests, **Playwright** for one end-to-end smoke test, ESLint + Prettier.
- Install current stable versions; do not pin version numbers from memory. Check that the R3F major version matches the React major version.

No analytics, no trackers, no external network calls at runtime.

## 5. Architecture rules

- **Simulation core is pure TypeScript** in `src/sim/`, with no React or three.js imports. It is deterministic given a seed (use a small seeded PRNG), runs on a fixed timestep (e.g. 0.05 s simulated), and is fully unit-tested.
- **Rendering reads simulation state**; it never owns physics values.
- **All visible text is HTML/React overlay, never text rendered inside WebGL.** Sinhala is a complex script (vowel signs reorder, conjuncts must shape), and only the browser's text engine does this reliably. Thermometer and balance *scale markings* are drawn onto canvas textures generated in code (digits only), so they are exact and readable.
- **Time compression:** the real experiment takes 15–25 minutes. Offer a "wait / fast-forward" control (e.g. ×10, ×30) during heating and cooling; readings are still taken at simulated times, and the stopwatch shows simulated time.
- Suggested layout (adjust in your plan):
  ```
  src/
    app/            routing, shell, settings, install prompt
    sim/            heat model, materials, rng, instruments (quantisation), scoring, mistakes
    experiments/exp26/
      stages/       one module per stage (state machine definition + UI panel)
      scene/        3D apparatus components (primitives), camera presets
      content.ts    stage config, viva questions, hints
    ui/             HUD, panels, buttons, graph component, number pad
    storage/        IndexedDB attempt store, JSON export
    i18n/           si.json, en.json, ta.json, glossary.json
  tests/            vitest + playwright
  docs/             ARCHITECTURE.md, DECISIONS.md, OPEN_QUESTIONS.md, reference/
  ```

## 6. Physics model (src/sim)

Model the experiment as lumped bodies. All temperatures in °C, masses in kg internally, display in g.

**Heater (sample):**
dT_s/dt = (T_steam − T_s) / τ_h, with τ_h ≈ 60–120 s depending on material. `T_steam` defaults to 100 °C; add a "location / altitude" setting that lowers it (about 1 °C per 300 m; hill-country towns sit a few degrees below 100 °C). The steady temperature the student reads is what they must use.

**Transfer:** the sample loses heat while it falls/waits in the chute: T_s ← T_s − k_x · t_transfer (tune so a 3 s transfer costs roughly 1–2 °C). A very fast "dump" has a probability of splashing out a small mass of water (tag `splash`).

**Calorimeter + water + sample:**
- m_s·S·dT_s/dt = −K·(T_s − θ)
- C·dθ/dt = K·(T_s − θ) − h·(θ − T_room) − evap(θ, lidOn)
- C = (m₂ − m₁)·S_w + m₁·S_c, with S_w = 4200 J kg⁻¹ K⁻¹ and S_c = 385 (copper calorimeter; make it configurable).
- K is large while the student stirs and small when not (tag `poor_stirring` if not stirred for >30 s simulated during the rise).
- h is set so θ falls by a realistic ~0.5–1.5 °C over 4–5 minutes after the peak.
- T_room default 29 °C with small random variation (Sri Lankan classroom).

**Materials (hidden, randomised per attempt):** copper 385, aluminium 900, brass 380, iron 450, lead shot 128, glass beads 840 (J kg⁻¹ K⁻¹). Sample mass randomised in a sensible range (e.g. 60–150 g); calorimeter 50–80 g.

**Instruments (quantisation and human error):**
- Steam-side thermometer 0–100 °C, 0.5 °C divisions; calorimeter thermometer 0–50 °C, 0.1 °C divisions. The student reads them in a zoomed view; if the camera is not level with the mercury, apply a parallax offset (tag `parallax`).
- Four-beam balance: 0.01 g resolution; the student sets riders to balance.
- Stopwatch: started by the student; tag `late_stopwatch` if not started at the moment the stopper is opened.

**Unit tests must show:**
1. With an ideal procedure, the S computed from the simulated readings (using the sheet's equation with the cooling correction) lies within ±5% of the true S for every material, across many seeds.
2. Skipping the cooling correction gives a systematically worse result than applying it.
3. Each mistake pushes the result in the physically expected direction (e.g. early transfer → S too low, because the sample started cooler than assumed).
4. Determinism: same seed and inputs give identical readings.

## 7. Calculation and error analysis (as on the sheet)

Readings: m₁ (empty calorimeter + stirrer), m₂ (with water), m₃ (with water + sample), θR (initial water temperature), θ–t table every 15 s, steady sample temperature (call it θ_s in code; the sheet reuses θm for it, which is a known typo).

Cooling correction (figure 26.2): θ₁ = observed maximum; θ₂ = cooling line extrapolated back to t = 0; corrected final temperature θm = (θ₁ + θ₂)/2.

Main equation:
(m₃ − m₂)·S·(θ_s − θm) = [(m₂ − m₁)·S_w + m₁·S_c]·(θm − θR)

Error ΔS: implement **two versions behind a config flag** `errorFormula: "sheet" | "corrected"` and list this in `OPEN_QUESTIONS.md` for the teacher:
- *sheet:* ΔS/S = Δm₂/m₂ + 2Δm₁/m₁ + Δm₃/(m₃−m₂) + Δm₂/(m₃−m₂) + Δθ/θm + Δθ/θR + Δθ/(100−θm)
- *corrected:* proper propagation, e.g. Δ(θm−θR) = 2Δθ, using 0.5 °C for the steam thermometer reading and 0.1 °C for the calorimeter thermometer, and 0.01 g for masses.
  Default to `corrected`, and make the choice obvious in the code.

## 8. Stages (a state machine; each stage has an instruction panel, a hint button in practice mode, scoring and mistake tags)

1. **Set up:** tap-to-place the heater, tripods, wire gauzes, Bunsen burner, asbestos screen and calorimeter in snap zones (drag also works). A missing screen adds radiant heat to the calorimeter.
2. **Weigh m₁:** move balance riders until balanced; enter the reading.
3. **Add water and weigh m₂:** pour with a hold-to-pour control; the target is a level 1–1.5 cm below the rim once the sample is added (show the final level as a ghost line in practice mode). Overfilling → spill later.
4. **Heat the sample:** light the burner, then read the sample thermometer each simulated minute (fast-forward allowed) until steady. Transferring before it is steady → tag `early_transfer`.
5. **Record θR and transfer:** read the calorimeter thermometer, then start the stopwatch and open the stopper (hold gesture) to drop the sample through the chute.
6. **Stir and record θ every 15 s:** a stir button or gesture; a prompt appears at each 15 s mark; continue 4–5 minutes after the peak (fast-forward between readings allowed but the student must still take each reading).
7. **Weigh m₃** after cooling.
8. **Graph:** an SVG plot of the student's own θ–t readings; the student taps two or more points on the cooling part to fit a line, sees it extrapolated to t = 0 (θ₂), and confirms θ₁.
9. **Calculate:** fill in each intermediate quantity (mass of sample, mass of water, temperature fall of sample, temperature rise of water+calorimeter), then S and ΔS, with a custom numeric keypad. Check each step and point to the first wrong one.
10. **Viva:** 5 multiple-choice questions on precautions and sources of error (from the sheet: heat loss by convection and radiation from the walls; evaporation; why fill near the top; transfer quickly but without splashing; why small spherical pieces; why polish the calorimeter and use a lid; starting about 5 °C below room temperature and ending 5 °C above; repeat and average).

**Results screen:** stars per stage (procedure, readings, graph, calculation, viva), the student's S ± ΔS vs the revealed material and true S, a "Precision" badge if the true value lies within the student's own ±ΔS, a list of mistakes in plain Sinhala with one-line explanations, and XP earned. Save the attempt to IndexedDB. Provide an **attempt history** screen and an **"Export my results (JSON)"** button as a stand-in for future teacher sync. Define the attempt record as a typed schema (experiment id, version, mode, seed, hidden material and true S, all entered readings, stage scores, mistake tags, result, timestamps), because the Phase 1 backend will store exactly this.

Exam mode can be a stub (a toggle that disables hints and undo), so the structure is ready.

## 9. 3D scene (grey-box, but tidy)

- Build every piece of apparatus from code primitives (cylinders, tori, boxes, lathe geometry), with **separate meshes for moving parts**: calorimeter lid, stirrer, heater stopper, chute, balance riders, stopwatch hand, burner flame, thermometer liquid column (scale its height from the sim temperature).
- Style: clean, stylised low-poly with a bright, friendly palette and soft flat shading; a simple lab bench and back wall. It must look intentional, not like a debug scene. Keep the geometry in modular components so a 3D artist can later swap in glTF models without touching game logic.
- Camera presets per stage with smooth transitions; a zoom-in reading view for thermometers and the balance.
- Water level, steam wisps, flame and splash as cheap effects (sprites or simple shaders).

**Performance budgets (verify, report the numbers):**
- 30 fps on a low-end Android device (test with Chrome DevTools CPU 4× throttle and a mid-range phone if available).
- Device pixel ratio capped at 1.5; "lite mode" setting (no shadows, DPR 1, fewer effects), auto-suggested if frame time is poor.
- Initial JS (gzipped) as small as practical; report the build size. Lazy-load the experiment bundle from the home screen.
- Draw calls kept low (merge static geometry, reuse materials).

## 10. UI and language

- Mobile-first, portrait and landscape; large touch targets (≥ 44 px); works with mouse on PCs.
- Sinhala is the default language. Write natural Sinhala UI strings using the sheet's terminology, and mark every string you drafted with `"_review": true` (or keep a list) so the teacher can correct them. Use this glossary exactly:
  - specific heat capacity: විශිෂ්ට තාප ධාරිතාව
  - method of mixtures: මිශ්‍රණ ක්‍රමය
  - calorimeter with stirrer: මන්ථය සහිත කැලරිමීටරය
  - thermometer: උෂ්ණත්වමානය
  - stopwatch: විරාම ඔරලෝසුව
  - Bunsen burner: බන්සන් දාහකය
  - tripod: තෙපාව
  - wire gauze: කම්බි දැල
  - four-beam balance: සිව්දඬු තුලාව
  - asbestos screen: ඇස්බැස්ටස් වැට
  - Nicholson heater (steam heater): නිකල්සන් තාපකය
  - stopper/cork: කොපුව
  - water: ජලය
- Language switcher (si / en) in settings; `ta` is listed as "coming soon".
- Accessibility: readable minimum font size (16 px body), colour-blind-safe graph colours, no information conveyed by colour alone.

## 11. PWA and offline

- Web app manifest: name "PhysicsGURU", short name "PhysicsGURU", standalone display, theme colour, placeholder icons (generate simple SVG/PNG icons including maskable).
- Service worker precaches the app shell, fonts, experiment bundle and all assets. After one online visit, the full experiment must work in airplane mode.
- Request persistent storage (`navigator.storage.persist()`) where supported.
- Install UX: on Android use `beforeinstallprompt`; on iOS (no install prompt) show a short Sinhala instruction card for Safari → Share → Add to Home Screen, and explain that installing keeps saved results safe (Safari can clear storage for sites that are not installed and not used for a while).
- An "update available, reload" toast when a new service worker is waiting.

## 12. Testing and quality

- Vitest: physics model, instrument quantisation, scoring, mistake tagging, calculation checker, error formulas (both versions).
- Playwright: load the app, go offline, reload, and confirm the home screen and Experiment 26 still load; plus a scripted run through the stages using test hooks (a `?debug=1` mode with skip-to-stage and auto-fill is fine, but keep it out of production builds or behind the flag).
- `pnpm lint`, `pnpm test`, `pnpm build` must pass before each commit.

## 13. Deliverables

- `pnpm dev` runs the app; `pnpm build && pnpm preview` serves the production PWA locally; serving it on the LAN (`--host`) so I can test on a phone over Wi-Fi.
- `README.md`: setup, scripts, how to test offline on a phone, how to add a new experiment.
- `CLAUDE.md`: project conventions for future sessions (stack, folder rules, "no text in WebGL", sim is pure TS, i18n rules, budgets, commit style).
- `docs/ARCHITECTURE.md`: modules, the stage state machine, the sim model with equations and parameter values.
- `docs/DECISIONS.md`: short records of the choices made and why.
- `docs/OPEN_QUESTIONS.md`: questions for the teacher, at least: which error formula to teach; scoring weights per stage (start with procedure 25%, readings 20%, graph 20%, calculation and error 25%, viva 10%); review of all Sinhala strings; which written exam questions test this practical; whether to keep "Nicholson heater" as the name.
- Optional, prepare but do not deploy: a `wrangler.toml` / Cloudflare Pages config for static hosting (Phase 1 will add Workers + D1).

## 14. Milestones (commit after each, small clear messages)

1. **Scaffold:** Vite/React/TS, lint, test setup, i18n with Sinhala font, PWA plugin, empty home screen, CLAUDE.md. Verify offline reload works with the empty shell.
2. **Sim core:** heat model, materials, instruments, seeded RNG, calculation and both error formulas, with passing unit tests (section 6).
3. **Scene:** grey-box apparatus with moving parts, camera presets, zoom reading view, performance check.
4. **Stages 1–7:** state machine, panels, interactions, mistakes and scoring.
5. **Stages 8–10 + results:** graph, calculation checker, viva, results screen, IndexedDB history, JSON export.
6. **Polish:** game feel (transitions, sounds optional and off by default, star animations, XP), lite mode, install UX, update toast.
7. **Verify:** Playwright tests, build-size and fps report, README and docs, final summary of what works, known gaps, and what Phase 1 needs.

At the end, give me a short report: what was built, how to run it on my phone, measured performance and bundle size, test results, and the open questions for the teacher.
