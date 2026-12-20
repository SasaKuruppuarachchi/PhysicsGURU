# Plan for the next experiments (21–37)

Written 2026-12-18 from the 15 lab sheets in `refarances/` (scans, git-ignored). Each new
experiment is built and reviewed by `docs/EXPERIMENT_PLAYBOOK.md`; this file says **what** to
build, **in which order**, and **what to build once and share**. Sheet problems and questions
for the teacher are in section 6 and `docs/OPEN_QUESTIONS.md` (Q15–Q19).

## 1. The sheets

| file in `refarances/`    | exp    | NIE 2017 | pages | aim (English)                                                            |
| ------------------------ | ------ | -------- | ----- | ------------------------------------------------------------------------ |
| `Scan document (7).pdf`  | 21(i)  | 19       | 6     | adjust the spectrometer; prism angle A                                   |
| `Scan document (8).pdf`  | 21(ii) | 20       | 7     | minimum deviation and refractive index of a prism (spectrometer)         |
| `Scan document (9).pdf`  | 22(i)  | 21.1     | 6     | convex lens: image by no parallax; focal length                          |
| `Scan document (10).pdf` | 22(ii) | 21.2     | 5     | concave lens: image by no parallax; focal length (**last page missing**) |
| `Scan document (5).pdf`  | 25     | 24       | 5     | pressure law at constant volume; γv (built)                              |
| `Scan document.pdf`      | 26     | 25       | 5     | specific heat capacity of a solid (built)                                |
| `Scan document (1).pdf`  | 27     | 26       | 6     | specific heat capacity of a liquid by the method of cooling              |
| `Scan document (2).pdf`  | 28     | 27       | 4     | specific latent heat of fusion of ice (mixtures)                         |
| `Scan document (3).pdf`  | 29     | 28       | 5     | specific latent heat of vaporisation of water (mixtures)                 |
| `Scan document (4).pdf`  | 30     | 29       | 4     | dew point and relative humidity (polished calorimeter)                   |
| `Scan document (6).pdf`  | 31     | 30       | 6     | thermal conductivity of a metal, Searle's method                         |
| `Scan document (11).pdf` | 32     | 31       | 4     | internal resistance and emf of a dry cell (V–I)                          |
| `Scan document (12).pdf` | 33     | —        | 5     | unknown resistance with a metre bridge                                   |
| `Scan document (13).pdf` | 34     | 32       | 5     | temperature coefficient of resistance α, metre bridge                    |
| `Scan document (14).pdf` | 35     | 33       | 8     | compare the emfs of two cells, potentiometer                             |
| `Scan document (15).pdf` | 37     | 34       | 5     | internal resistance of a cell, potentiometer                             |

No sheet has viva questions (we draft them, as for exp26). Numbers 23, 24 and 36 are not in
the folder.

**NIE handbook** (`refarances/eALOM PysicsPracBook.pdf`, "G.C.E. (A/L) Physics Practical
Handbook", NIE, syllabus effective from 2017, 42 experiments): the official list. The teacher's
sheets use a different numbering (mostly NIE + 1), and the teacher's 33 (unknown resistance with
a metre bridge) is not in the 2017 list. The handbook completes 22(ii) (its 21.2, with
v = x − y), uses a Bourdon pressure gauge instead of the mercury constant-volume apparatus for
the gas experiment (its 24), and asks only for a percentage error against a standard value for
graph results: it has **no** ΔG / ΔC method and no vapour-pressure table (Q15, Q18 stay open).

**Sinhala edition** (`refarances/sALOM Physics - Practical HandBook.pdf`, same 113 pages, page
for page with the English one: e.g. experiment 27 is PDF page 78 in both). It is the official
Sinhala wording of every title, apparatus list, theory and method, so it is the first source for
Sinhala strings and glossary terms. Its text layer is in a legacy (FM-style) Sinhala font, not
Unicode, so read it as page images (find the page in the English edition first, e.g.
`pdftotext -f N -l N`, then `pdftoppm -f N -l N` on the Sinhala file).

## 2. What each experiment needs

Size: S ≈ mostly reuse; M ≈ one new apparatus family or tool; L ≈ new platform piece;
XL ≈ new platform piece plus precision interaction.

| exp    | readings → result                                                                               | graph / tool                     | new apparatus                                                                 | size |
| ------ | ----------------------------------------------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------- | ---- |
| 28     | m₁, m₂, m₃, θ, θ₁ (≈ room+5), θ₂ (≈ room−5) → L; 4 trials                                       | none                             | ice, tongs, blotting paper, wooden supports                                   | S    |
| 30     | θ₁, θ₂ (room), T₂ (film appears), T₁ (film clears) → dew point, RH from a vapour-pressure table | table look-up                    | 2nd calorimeter, dew film effect, ice (from 28)                               | S–M  |
| 27     | m, m₁, m₂, θ every 0.5 min for water then liquid → S_l at 4 temperatures                        | two cooling curves, **tangents** | fan, threads (hanging calorimeter)                                            | M    |
| 29     | m₁, m₂, m₃, θ₁ (room−5), θ₂ (room+5), steam 100 °C → L; 4 trials                                | none                             | steam generator, pressure tube, steam trap, jet, jacket, ice bath, blotter    | L    |
| 25     | h (barometer), h and h′ every 10 °C rising and falling → γv = G/(h + C)                         | hθ vs θ, G and C                 | gas bulb + capillary, mercury U-manometer with movable limb, pointer P        | M–L  |
| 31     | D ×4 (vernier), d, m₁, m₂, θ₁…θ₄ steady, t → k; 4 conditions                                    | none                             | steam generator (from 29), Searle rod + coil, constant-level tank, vernier    | L    |
| 33     | balance length l for 6 values of R′ → R = 100 G; end corrections (optional)                     | 1/l vs 1/R′                      | **circuit platform**, metre bridge, jockey, galvanometer, resistance box      | L    |
| 34     | l at θR, 30…100 °C rising and falling → Rθ; α = G/C                                             | Rθ vs θ                          | coil in a water bath (bath from heat family), bridge from 33                  | M    |
| 32     | 6 × (V, I), ΔI ≈ 25 mA → r = 1/G − R₁, E = C/G                                                  | I vs V                           | ammeter, voltmeter, rheostat, tap key, 10 Ω resistor                          | S–M  |
| 35     | l₁, l₂ (separately), l₁′, l₂′ (series aiding/opposing), resistance-box method → E₁/E₂           | l₂″ vs l₁″                       | potentiometer (long wire), Daniell + Leclanché cells, driver accumulator      | M    |
| 37     | l for R = 10…35 Ω → r = G/C                                                                     | 1/l vs 1/R                       | potentiometer from 35                                                         | S    |
| 22(i)  | 6 × (u, v) by no parallax; virtual image with a plane mirror (u′, x, y) → f = 1/C               | 1/v vs 1/u                       | **optical bench**, pins, lens holder, plane mirror, parallax view             | L    |
| 22(ii) | 6 × (u, x, y), v = y − x → f = 1/C                                                              | 1/v vs 1/u                       | concave lens (bench from 22(i))                                               | S    |
| 21(i)  | V₁, V₂ at telescope positions Q and P → A = (θ′ + θ″)/4 (360° crossing)                         | none                             | **spectrometer** (collimator, telescope, table, two verniers, 1′ LC), Na lamp | XL   |
| 21(ii) | V₁, V₂ at minimum deviation and direct → d_m, n = sin((A + d_m)/2) / sin(A/2)                   | none                             | spectrometer from 21(i)                                                       | M    |

## 3. Build once, share

These come up in several experiments. Each goes in the shared folders (`src/sim`, `src/apparatus`,
`src/ui`, `src/engine`), with unit tests, **before** its first experiment uses it.

1. **The exp26 extraction** (playbook section 7): flow, session, StagePanel, ReadingPad,
   CutButtons, LabShell, driver, PerfProbe. Exp26's tests must stay green.
2. **Attempt envelope** (done 2026-12-18, D31): records already carry `experimentId`, so
   `AttemptRecord` is a union of per-experiment branches over a shared `AttemptBase`. Old exp26
   records keep their meaning, so `ATTEMPT_SCHEMA` stays 1.
3. **Repeat trials** (27, 28, 29, 31): an engine helper to run a group of stages N times. It keeps
   each trial's readings and does the sheet's mean ± mean-deviation error, ΔLᵢ = |L − Lᵢ| and
   ΔL = mean ΔLᵢ. Practice mode may allow fewer trials (Q16).
4. **Straight-line graph** (25, 32, 33, 34, 35, 37, 22): plot points, draw a best line by dragging
   two handles, then read G and C off it with ΔG and ΔC. A `src/sim/linefit.ts` handles least
   squares, the student's line and the error method of the missing pages 11–14 (Q15). It grows
   from `fitLine` in `src/sim/calc.ts` and `src/ui/Graph.tsx`.
5. **Thermal bodies** (27, 28, 29, 30, 31, 34, 25): generalise `mixturesLab` to lumped bodies with
   Newton exchange, plus these phases:
   - ice melting at 0 °C (28, 30);
   - steam condensing (29);
   - forced convection by a fan (27);
   - a dew-point check on a cold wall (30).

   The water bath with burner, tripod and stirrer becomes one reusable rig (25, 34).

6. **Circuit platform** (32, 33, 34, 35, 37): `src/sim/circuit.ts` is a pure-TS nodal solver
   (cells with E and r, resistors, resistance wires with length, galvanometer, keys) that is
   re-solved when the circuit changes. Cells drift when a key is held: polarisation and I²r heating,
   which are the sheets' "close the key only briefly" warnings.
   - **Apparatus:**
     - terminals and wires: tap a terminal, then another;
     - plug-type resistance box;
     - rheostat;
     - push and tap keys;
     - ammeter and voltmeter;
     - centre-zero galvanometer with a protective resistor;
     - metre-bridge or potentiometer wire with a jockey.
   - **Wiring check:** compares the netlist topology with the sheet's circuit and says what is wrong
     in words.
7. **Reading instruments**: one vernier component that the spectrometer (1′) and the vernier
   callipers (0.05 mm) share; metre scale with mm under a jockey; manometer scale. All of them use
   digits-only canvas textures with a zoomed reading view.
8. **Optical bench and parallax view** (22): pins, lens and mirror on a scale, plus an
   eye-position slider that moves the camera sideways, so "no parallax" is something the student
   sees, not something we tell them.
9. **Home screen**: group the cards by section (heat, light, electricity) and show sheets that are
   not built yet as "coming". Each experiment stays a lazy chunk, and the home screen still does
   not load three.js.

## 4. Order

The order is chosen so that each step reuses the last one, and so that the extraction is proven on
the easiest experiment first.

| step | build                                                                                  | why here                                                           |
| ---- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| M0   | extraction (3.1), attempt envelope (3.2), home grouping (3.9): done 2026-12-18         | the playbook's rule: extract before the second experiment          |
| M1   | trials (3.3) + **Exp 28** ice: built 2026-12-19, open choices in Q20                   | almost all exp26: proves the extraction and trials with little new |
| M2   | **Exp 30** dew point: built 2026-12-20, open choices in Q21                            | reuses 28's ice; one new effect (dew film)                         |
| M3   | circuit platform + linear graph + **Exp 33**: built 2026-12-20, open in Q22            | the simplest circuit opens five experiments                        |
| M4   | **Exp 32** V–I: built 2026-12-20, open in Q23; **Exp 34** α: built 2026-12-20, Q24     | ammeter and voltmeter; joins the heat and circuit families         |
| M5   | potentiometer + **Exp 35**: built 2026-12-20, Q25; **Exp 37**: built 2026-12-20, Q26   | one rig, two experiments                                           |
| M6   | optical bench (3.8) + **Exp 22(i)**, **22(ii)**: built 2026-12-20, open in Q27         | new family, one rig                                                |
| M7   | **Exp 27** cooling: built 2026-12-20, open in Q28                                      | needs the tangent tool and auto-timed readings                     |
| M8   | **Exp 25** constant-volume gas: built 2026-12-20, open in Q29                          | reuses the water bath and linear graph; new manometer              |
| M9   | **Exp 29** steam: built 2026-12-20, open in Q30; **Exp 31** Searle: built, open in Q31 | share the steam generator; the heaviest scenes                     |
| M10  | spectrometer (3.7) + **Exp 21(i)**, **21(ii)**                                         | the most precise interaction; built last                           |

Each step ends like exp26 did:

- all checks green (`pnpm lint && pnpm test && pnpm build`, e2e including `review-rules`);
- a demo video;
- an owner review round;
- new checklist rules (playbook section 6).

The order is a proposal. If the exam weighting says electricity first, M3–M5 can come before
M1–M2: only M0 must stay first.

## 5. Per experiment: stages, model, mistakes, phone

Stage lists follow the sheet; "setup" and the closing "calc → viva → results" stages are the
exp26 pattern and are not repeated below.

**28 Ice (fusion).**

- **Stages:**
  - weigh m₁;
  - warm water (≈ 40 °C, ⅔ full), weigh m₂;
  - stir down to ≈ room+5 → θ₁;
  - add ice: blot, tongs, lower gently, push under, stir;
  - repeat until ≈ room−5 → θ₂;
  - wait to room temperature (fast-forward) → weigh m₃;
  - trials.
- **Model:** about 55 g Cu calorimeter and 130 g water; 8–12 pieces of 1–3 g; L ≈ 3.34 × 10⁵ J/kg.
- **Mistakes and what they do:**
  - wet ice: L too low;
  - dropped from height (splash): L too high;
  - floating ice: melts in air;
  - no lid: mass lost;
  - unbalanced range: room gain not cancelled;
  - dew on the wall (link to 30).
- **Phone:** one tap per piece runs blot → pick → lower; the 0.1 °C thermometer uses the existing
  reading view.

**30 Dew point.**

- **Stages:**
  - room θ₁;
  - fill two polished calorimeters ⅔;
  - add one ice piece at a time and stir;
  - watch the wall against the reference calorimeter → T₂;
  - stop ice, stir → T₁;
  - room θ₂;
  - vapour-pressure table look-up → RH.
- **Model:** hidden room T and RH (Magnus formula); the wall lags the water; a film forms when the
  wall is below the dew point.
- **Mistakes:**
  - ice too fast: overshoot;
  - no stirring;
  - breathing on the wall;
  - fan or draught;
  - judging without the reference.
- **Phone:** the film must be clear at phone size, so there is a zoomed side-by-side view of both
  walls. The film is never shown by colour alone: it is also a frosted texture plus a "dull"
  label in the reading view.

**27 Cooling.**

- **Stages:**
  - weigh m;
  - hot water 70–80 °C to 1–1.5 cm below rim;
  - hang;
  - fan on with stopwatch;
  - read every 0.5 min to 35 °C;
  - cool, weigh m₁;
  - the same with the liquid → m₂;
  - plot both curves;
  - tangents at 4 temperatures → t_w, t_l;
  - S_l and the mean.
- **Model:** C dθ/dt = −hA(θ − θR); the fan sets h and must be equal in both runs.
- **Mistakes:**
  - unequal volumes or ranges;
  - fan speed changed;
  - no stirring;
  - no lid;
  - bad tangents (scatter).
- **Phone:** a beep every 30 s with one-tap entry; fast-forward between beeps; tangent tool with
  pinch zoom. With 40–80 readings, entry speed is the main design problem.

**29 Steam.**

- **Stages:**
  - set up generator, pressure tube, trap and jet;
  - weigh m₁ and m₂;
  - cool to room−5 in the ice bath → θ₁;
  - wait for steady steam;
  - steam onto the surface, stirring and blotting drops at the jet;
  - stop at room+5 → θ₂;
  - cool, weigh m₃ (≈ 1–2 g of steam);
  - trials.
- **Mistakes:**
  - wet steam / not blotting: L too low;
  - steam before the trap is warm;
  - jet too deep or high: splash;
  - over-heating: pressure rises and water climbs the tube.
- **Phone:** a crowded scene, so the generator and trap sit behind the calorimeter with a fixed
  camera per stage. Blotting is a tap on a drop that appears at the jet.

**25 Constant-volume gas.**

- **Stages:**
  - barometer h;
  - bulb in the bath, set mercury to the pointer P;
  - heat in 10 °C steps: hold the temperature, stir, reset to P, read h;
  - same on cooling → h′;
  - hθ = (h + h′)/2;
  - graph → γv.
- **Model:** ideal gas with a dead space at room temperature; the gas lags the bath.
- **Mistakes:**
  - reading before equilibrium (h ≠ h′);
  - not reset to P;
  - tilted manometer.
- **Phone:** a fine slider moves the manometer limb, with a zoomed view of the P tip.

**31 Searle.**

- **Stages:**
  - vernier D ×4;
  - d;
  - mercury in the holes;
  - steam on, wait for T₁ and T₂ to be steady;
  - water flow at constant level, wait for T₃ and T₄;
  - weigh beaker m₁;
  - collect for t with the stopwatch → m₂;
  - read θ₁…θ₄;
  - 4 conditions.
- **Model:** a 1-D finite-difference rod in steam; the coil carries the flow (about 2 g/s, D57).
- **Mistakes:**
  - not steady;
  - flow level not held 2–3 cm above the outlet;
  - no mercury;
  - d with a metre rule.
- **Phone:** a reading dashboard (four thermometers, balance, stopwatch) instead of hunting in 3D.

**33 Metre bridge.**

- **Stages:**
  - wire the circuit, with the wiring check;
  - set R′ by pulling plugs;
  - coarse balance with the protective resistor;
  - close k₁ for the fine balance, tapping the jockey without dragging it;
  - read l (mm);
  - 6 values of R′;
  - graph 1/l vs 1/R′ → R = 100 G;
  - optional end corrections (sheet p5).
- **Model:** a Wheatstone bridge with a uniform wire and small end resistances (so the end
  correction is real).
- **Mistakes:**
  - balance near the ends (large error);
  - dragging the jockey (wire wear makes it non-uniform);
  - k₁ closed while far from balance (the needle slams, with a warning);
  - cell left on (drift).
- **Phone:** drag the jockey along the wire and tap to touch; a galvanometer inset is always on
  screen while balancing; a zoomed scale under the jockey.

**34 α.**

- **Stages:** 33's bridge with the coil in a stirred water bath; balance at θR, 30…100 °C rising
  and falling; mean l → Rθ; graph → α = G/C.
- **Model:** R = R₀(1 + αθ), with the coil lagging the bath.
- **Mistakes:** reading while heating fast (rising ≠ falling); no stirring.

**32 Dry cell V–I.**

- **Stages:** wire cell, key, ammeter, R₁ and the rheostat, with the voltmeter across the
  rheostat; 6 readings stepping I by ≈ 25 mA; graph I vs V → r and E.
- **Mistakes:**
  - key held (cell runs down, the graph curves);
  - meter on the wrong range or polarity;
  - voltmeter across the wrong part.

**35 and 37 Potentiometer.**

- **35 stages:**
  - wire the driver circuit, then each cell circuit;
  - check that a balance exists (driver emf > cell emf, polarity right);
  - balance E₁ and E₂ separately;
  - series aiding/opposing;
  - resistance-box method;
  - graph.
- **37 stages:** cell with the 0–50 Ω box; l for R = 10…35 Ω; graph 1/l vs 1/R → r = G/C.
- **Model:** the driver current must stay constant; note 37's l changes only ≈ 13 % across the R
  range, so the wire length and the cell's r must be chosen so the graph is readable (Q18).
- **Mistakes:**
  - reversed polarity (no balance point anywhere on the wire);
  - dragging the jockey;
  - driver cell running down between readings.

**22 Lenses.**

- **Stages for (i):**
  - place the lens and the object pin;
  - find the real image by moving the search pin until there is no parallax (eye slider);
  - read u and v;
  - 6 positions;
  - virtual image with the plane mirror (u′, x, y);
  - graph 1/v vs 1/u → f = 1/C (sign convention as on the sheet).
- **Stages for (ii):** mirror over the upper half of the lens; u, x, y → v = y − x; same graph.
- **Model:** thin lens; the image pin is drawn where the optics put it; parallax comes for free
  from the camera.
- **Mistakes:**
  - judging with the eye too close;
  - tips not at the same height;
  - reading from the pin's base instead of its index.
- **Phone:** the eye slider plus a zoomed tip view, with the pin moved by drag along the bench.

**21 Spectrometer.**

- **Stages for (i):**
  - read the main scale (0.5°) and vernier (30 = 29) → least count 1′;
  - focus the telescope at a distant object;
  - collimator focus and slit;
  - level the prism table;
  - reflections from both faces at Q and P;
  - V₁ and V₂;
  - A = (θ′ + θ″)/4, with the 360° crossing.
- **Stages for (ii):**
  - turn the table until the image turns back (minimum deviation);
  - read at Q;
  - remove the prism, read direct at P;
  - d_m;
  - n.
- **Model:** a prism in the Na D line (n ≈ 1.5–1.65 by glass) and a real vernier geometry.
- **Phone:** the hardest. Fine-adjust screws become sliders; the vernier reading view has a
  magnifier; the cross-wire view is an inset. A measured in (i) carries into (ii), or (ii) gives A.

## 6. Problems in the sheets

They are recorded here so nobody "fixes" the app to match a sheet slip without the teacher.

- **Missing pages 11–14.** Several sheets take ΔG and ΔC (gradient and intercept errors) from
  pages 11–14 of the lab book, which are not in the folder (Q15). These sheets are 22, 25, 32, 33,
  34, 35 and 37.
- **22(ii)** stops mid-sentence: its last page is missing.
- **21(i)** lists a "small-angle" (සුළුකෝණී) prism but works an A ≈ 60° example.
- **21(ii):**
  - the instrument error is 0.5′, but the least count is 1′;
  - the general formulas swap the θ labels against the worked examples. The examples are right.
- **22(i)** has v = u′ − x in the figure but v = y − x in the text. The last table column is unclear.
- **27:**
  - "m₁ = m₂ − m" is printed for the liquid mass (read as m_l);
  - the graph axis is in seconds, but the tables are in minutes.
- **28** says three wooden supports in the text and shows two in the figure. The ice temperature
  is not given.
- **29** calls θ₂ "the surroundings at the end"; the equation uses it as the final mixture
  temperature.
- **30** mixes a 0.1 °C table step with a 0.5 °C thermometer error.
- **31** lists five thermometers but uses four (the fifth is probably in the steam can).
- **32** gives Δr = r·ΔG/G, but r = 1/G − R₁ gives ΔG/G², about 17 times larger here (Q23).
  Its 25 mA steps do not fit six readings when the largest current is about 130 mA.
- **33** lists an ohmmeter that the procedure never uses.
- **34** has 9 temperature columns in its readings table but 6 in its calculation table. The app
  takes 6 (θR and 30–70 °C, rising and falling; Q24).
- **37** names five R values in the procedure but six in the table. Whether the minimum R is
  "below 5 Ω" or "about 5 Ω" is unclear.
- **Common to every sheet:** the scans are clipped at the right edge on several pages; each
  experiment re-reads its sheet in full before its sim is written (playbook step 1).
