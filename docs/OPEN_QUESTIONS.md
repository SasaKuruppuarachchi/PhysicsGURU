# Open questions for the teacher

Each question names where the choice lives in the code, so a change is one edit. The current
choice is marked **(now)**.

## Q1 — Which error formula should students learn?

Two versions are built in (`CONFIG.errorFormula` in `src/experiments/exp26/content.ts`):

- **sheet**: ΔS/S = Δm/m₂ + 2Δm/m₁ + Δm/(m₃−m₂) + Δm/(m₃−m₂) + Δθ/θm + Δθ/θR + Δθ/(θs−θm),
  with Δθ = 0.1 °C everywhere. Issues: the relative errors of the differences (m₂ − m₁, θm − θR)
  are taken against the single readings, and Δθ/θm, Δθ/θR use temperatures in °C rather than
  temperature differences, so the error comes out far too small (typically ΔS/S ≈ 0.9 %).
- **corrected** (now): ΔS/S = ΔC/C + ΔR/R + ΔM/M + ΔF/F, with C = (m₂ − m₁)·Sw + m₁·Sc,
  R = θm − θR (ΔR = 2 × 0.1 °C), M = m₃ − m₂ (ΔM = 2 × 0.01 g), F = θs − θm
  (ΔF = 0.5 + 0.1 °C). Typically ΔS/S ≈ 4–5 %.

Effect on the game: with the corrected formula a careful student earns the "precision badge"
(true value inside their S ± ΔS) in about 9 of 10 attempts; with the sheet formula almost never,
because the real result is about 3 % low (Q6). Which should we teach and score?

## Q2 — Scoring weights and penalties

Weights per category (now, from the brief): procedure 25 %, readings 20 %, graph 20 %,
calculation and error 25 %, viva 10 %. Stars: 3 at ≥ 90 %, 2 at ≥ 70 %, 1 at ≥ 40 %.

Penalties (estimates, `CONFIG.procedurePenalty` / `graphPenalty`): early transfer 0.20;
missing screen, overfill, splash, spill, poor stirring 0.15; underfill, steady temperature not
checked, late stopwatch, slow transfer, lid off 0.10; wrong placement 0.05; each hint 0.02 (at
most 0.10). Graph: wrong θ₁, rising points in the cooling line, no cooling correction 0.30;
too short cooling record 0.20; wrong first θm 0.20. Are these sensible? Which mistakes matter
most in the real practical exam?

## Q3 — Review of all Sinhala text

All Sinhala strings were drafted by Claude and are marked `"_review": true`:
60 in `src/i18n/si.json` (app) and 263 in `src/experiments/exp26/locales/si.json` (experiment:
instructions, hints, mistakes, graph, calculation, viva, results). The glossary terms from the
brief are used exactly (`src/i18n/glossary.json`). Please check in particular:

- the rim of the calorimeter: we wrote "කැලරිමීටරයේ කට" (mouth);
- "සැලකිය යුතුයි" (glossary term for precautions) inside the viva instruction;
- the viva questions and the "why" explanations (`viva.*`), and the mistake explanations
  (`mistake.*.why`);
- the material names (තඹ, ඇලුමිනියම්, පිත්තල, යකඩ, ඊයම්, වීදුරු).

After review, remove `_review` from each string you have approved.

## Q4 — Which written exam questions test this practical?

For exam mode and the viva we would like the past-paper questions (structured or MCQ) that test
Experiment 26, with the marking scheme points.

## Q5 — Keep the name "Nicholson heater" (නිකල්සන් තාපකය)?

The sheet's steam heater is called a Nicholson heater. Is that the name students know, or is
"steam heater" / another Sinhala name better?

## Q6 — The result is about 3 % low on purpose: how should we present it?

The simulation includes real heat losses (walls, evaporation, cooling in the chute), so even a
perfect procedure gives S about 2.5–3 % below the textbook value (range −0.8 % to −4.6 % over
300 attempts; every material within ±5 %). The results screen says that real experiments usually
come out a little low. Should the simulation keep this realism, or be tuned closer to the true
value?

## Q7 — Sample masses and materials

To give a temperature rise of 5–7 °C that the 0.1 °C thermometer can read well, the samples are
larger than the brief's example (60–150 g): lead 320–480 g, copper/brass 140–240 g, iron
120–200 g, aluminium/glass 70–110 g (the balance reads up to 799.99 g). Are these realistic for
school labs? Is glass (beads) a good choice, or should it be replaced?

## Q8 — Starting water temperature

Tap water starts 1–2.5 °C below room temperature. The sheet's ideal is to start about 5 °C below
room and end about 5 °C above (viva question "room"). Should students be asked to cool the water
first (an extra step), or is tap water fine?

## Q9 — Calculation checker tolerances

A step is marked right within: masses ± 0.006 g, temperature differences ± 0.06 °C, S ± 1 %,
ΔS ± 5 % (`CONFIG.calcTolerance`). Do students round to a fixed number of significant figures
that we should require instead?

## Q10 — Thermometers and balance

Sample thermometer 0–110 °C in 0.5 °C divisions; calorimeter thermometer 0–50 °C in 0.1 °C
divisions; four-beam balance 100 g / 10 g / 1 g / 0.01 g beams. Do these match the instruments in
your school?

## Q11 — Exam mode

Exam mode is a stub: no hints, no restart, no safety questions, no viva explanations, wrong
entries are accepted and carried on. Should it be timed, and how long?

## Q12 — Altitude

Settings has an altitude field (steam ≈ 100 − altitude/300 °C, default 0 m). Is that useful for
hill-country schools, or should it be hidden?

## Q13 — Show an approximate thermometer value in practice mode?

Practice mode now shows "≈ 87 °C" (whole degrees) next to the "Look at the thermometer" button,
so students can follow the heating and mixing. The exact reading still has to come from the
scale, but for the steam thermometer (0.5 °C divisions) a whole-degree hint is already within
the one-division tolerance. Keep it, make it coarser, or remove it? (Exam mode never shows it.)

## Q14 — The "සිංහල + English" default (app words in English, lesson in Sinhala)

The app now starts in a mixed mode: buttons and game words in English (Start, Next →, Score,
Correct!), all teaching in Sinhala (see `docs/LANGUAGE.md`). No study of Sinhala UI-label
preference exists, so please test it with the 5 students (`docs/research/sinhala-english-ui.md`,
section 4, has 10 questions). Most important for the teacher:

1. Is "Viva" right, or should the title be "වාචික ප්‍රශ්න"?
2. Should anything scored stay Sinhala? (The score categories Procedure, Readings, Graph… are
   Sinhala now.)
3. Is a quoted English button name inside a Sinhala sentence acceptable (`"Check" ඔබන්න`)?
4. Do the less-English students find Home and Results as quick in the mixed mode as in full
   Sinhala? Full Sinhala stays one tap away in Settings.

## Q15 — Gradient and intercept errors (ΔG, ΔC): the lab book's pages 11–14

Sheets 22, 25, 32, 33, 34, 35 and 37 say ΔG and ΔC are found "as on pages 11–14". Those pages
are not in `refarances/`. Which method do students use: steepest and least-steep lines through
the error boxes, the spread of the points, or another? Can we have a scan of those pages?

## Q16 — The "four trials" on sheets 27, 28, 29 and 31

The sheets repeat the measurement four times and use the mean deviation as ΔL (or ΔS, Δk).
Should practice mode require all four, or allow one measured trial with the rest optional? Exam
mode would require all four.

## Q17 — Missing sheets

Experiments 23, 24 and 36 are not in the folder, and 22(ii) stops mid-sentence (its last page
is probably missing). Are they coming, or are they not part of the course?

## Q18 — Values the sheets do not give

- Exp 30: which saturated vapour pressure table do students use (so the app's table matches)?
- Exp 37: the balance length changes only about 13 % across R = 10–35 Ω. What wire length and
  cell internal resistance does a school set-up usually give?
- Exp 27: which liquid is usually tested (oil, glycerol, kerosene)?

## Q19 — Which experiments first?

`docs/EXPERIMENTS_PLAN.md` proposes 28 → 30 → 33 → 32/34 → 35/37 → 22 → 27 → 25 → 29/31 → 21,
by shared apparatus. If some experiments matter more for the exam, or are the ones schools most
often cannot do, the order can change (after the shared extraction step M0).

## Q20 — Sheet 28 as built (2026-12-19): choices the sheet does not settle

Built before the teacher's answers, each choice in one place (`src/experiments/exp28/content.ts`
`CONFIG`, unless noted):

1. Trials: `trials: 4`, error by `errorMethod: 'meanDeviation'` (or `'sheet'`, the sheet's ΔL/L
   formula, one trial). See Q16. After two trials the student may stop and go to the calculation
   (`offerSkipAfter: 2`; `null` = always all four), in both modes for now. If exam mode should
   require all four, that becomes one condition in `src/experiments/exp28/trials.ts`.
2. Range: `startAbove: 5`, `endBelow: 5` (°C from room temperature). NIE 2017 no. 27 starts at
   room temperature: `startAbove: 0`.
3. Room temperature θ and m₁ are measured once for all four trials.
4. θ₂ is the lowest reading after the last piece has melted; reading it while ice remains, or
   more than `lateTheta2` °C after the minimum, is tagged.
5. The lid stays on and lifts only while a piece goes in.
6. Dew on the outer wall: students wait for it to dry before weighing m₃ (the sheet is silent);
   weighing while wet is tagged `dew_on_wall`.
7. The sheet's number (28) follows the teacher's set; the NIE 2017 handbook numbers it 27
   (`src/engine/registry.ts` and `home.exp28.number`).

## Q21 — Sheet 30 as built (2026-12-20): choices the sheet does not settle

Each choice is in `src/experiments/exp30/content.ts` `CONFIG` unless noted:

1. **Water:** two thirds of the height (the teacher's sheet). The NIE handbook says about half.
   `fillShare`.
2. **Naming:** T₂ = the film appears (cooling), T₁ = it clears (warming), dew point
   T = (T₁ + T₂)/2. The NIE handbook names them the other way round in places.
3. **Room temperature:** read before (θ₁) and after (θ₂), and their mean is used. The NIE
   handbook reads it once.
4. **Glass sheet and reference:** both are optional in set-up. Without the reference, practice
   mode asks; without the glass sheet, leaning in close fogs the wall with breath.
5. **Error method:** the sheet's pairing for R_H1 and R_H2 (both bounds up, both down) nearly
   cancels, so ΔR_H comes out about 0.1–0.3 %. The other pairing (`pairing: 'extreme'`) gives a
   larger, more honest error. Which do students use? The precision badge is rarely earned with
   the sheet's pairing.
6. **Thermometer error:** 0.5 °C (one division) for ΔT₁, ΔT₂, Δθ₁ and Δθ₂. The table step is
   0.1 °C (Teacher request item 22).
7. **Trials:** four, with the offer to go on after one (`offerSkipAfter: 1`).
8. **Table:** the saturated vapour pressure table is computed (Buck 1996, 3 decimals, 0.1 °C
   steps from 10 to 40 °C). If students use a printed table, its values can replace
   `svpTable` in `src/sim/vapour.ts`.
9. **Thermometer liquid:** the column is drawn red (alcohol). If school thermometers are mercury,
   should the thread be silver and the Sinhala say "රසදිය කඳ" again?
10. **Number:** the sheet's 30 follows the teacher's set; the NIE 2017 handbook numbers it 29.
11. **Fan effect:** with the fan left on, T₂ comes out only about 0.3 °C lower in the model
    (`hAirFan` 30, `fanFilmFactor` 2 in `src/sim/dewParams.ts`, both estimated), less than one
    0.5 °C division, so a student sees no difference (teen tester, round 2). How large is it
    in a real classroom? A larger `hAirFan` would make the mistake visible.
12. **Room drift:** the room warms by 0–0.8 °C an hour and by at most 1 °C in all
    (`roomDriftMax`, estimated), so a long fast-forwarded wait cannot leave the room far above
    θ₁. Is 1 °C over a practical about right for a school afternoon?

## Q22 — Sheet 33 as built (2026-12-20): choices the sheet does not settle

Each choice is in `src/experiments/exp33/content.ts` `CONFIG` unless noted:

1. **ΔG:** the least-squares standard error of the gradient until pages 11–14 give the sheet's
   method (Q15). With readings to the millimetre the points lie very close to a line, so ΔR is
   tiny (about 0.002–0.01 Ω). The end-resistance bias (1–4 %) is far larger, so the precision
   badge is almost never earned. Should ΔR also include the reading error, or the end
   correction?
2. **Points:** six values of R′, with the offer to go on after four (`offerSkipAfter: 4`).
3. **Middle of the wire:** a balance outside 30–70 cm is "near the end" (`middle`).
4. **End corrections** (sheet p5, optional): not a stage. The results show what the student's
   points give once corrected with the model's true end resistances. Should students do the
   end-correction procedure (swap the gaps) as an extra stage?
5. **Words:**
   - "අනුක්‍රමණය" (gradient) and "අන්තඃඛණ්ඩය" (intercept) are drafted, not taken from the sheet.
   - Terminal names such as "k₂ වම" are drafted too.
6. **The ohmmeter** is in the apparatus list but the procedure never uses it, so it is left out.
7. **Wiring:** the cell's + must go to A (as on the sheet), although the balance does not depend
   on the polarity. Should a reversed cell be accepted?
8. **First row by hand:** the student works out 1/R′ and 1/l for the first row only (3
   significant figures); the notebook does the other rows. Practice mode moves on after two
   wrong checks.

## Q23 — Sheet 32 as built (2026-12-20): choices the sheet does not settle

Each choice is in `src/experiments/exp32/content.ts` `CONFIG` or `src/sim/viParams.ts`:

1. **Δr:** the sheet writes Δr = r·ΔG/G. From r = 1/G − R₁ the error is ΔG/G², which is about
   17 times larger here. The app uses ΔG/G² (`drFormula: 'exact'`; `'sheet'` switches back).
   Which does the teacher want?
2. **ΔG and ΔC:** least squares with a reading-resolution floor until pages 11–14 give the
   sheet's method (Q15).
3. **Step size:** the sheet asks for steps of 25 mA, but six readings at 25 mA do not fit when
   the largest current is about 130 mA. The app accepts 12–40 mA steps. Is that fair?
4. **First reading:** step 1 says to start with a small p.d. across the rheostat, which means a
   large current (slider near A). The app asks for a small current first, the slider at the top
   (a first current above 60 mA is `start_low_R`), to spare the cell. Which is meant?
5. **Polarity:** the text says "cell + to ammeter +"; the arrows in figure 32.1 should be checked
   against it. A reversed meter is a mistake (the needle sits on its stop). Correct?
   Checked on 2026-12-22: in the printed figure the cell's + leads to the key and the ammeter's +
   to R₁. That is the same series circuit the other way round. The diagram in the wiring step puts
   the parts where the figure has them, with the signs of the text. Both ways pass the check.
6. **R₁ is taken as exactly 10 Ω.** Its tolerance would add to Δr. Should it?
7. **Ranges:** the meter ranges (50/200 mA, 500/2000 mV) are not on the sheet [estimated].
8. **Units:** E is entered in V; G in Ω⁻¹ from the graph in mA and mV.
9. **The model's cell:** E 1.5–1.6 V [textbook], r 0.5–1.5 Ω [estimated], with polarisation and
   heating while the key is down [estimated].

## Q24 — Sheet 34 as built (2026-12-20): choices the sheet does not settle

Each choice is in `src/experiments/exp34/content.ts` `CONFIG` or `src/sim/alphaParams.ts`:

1. **How many temperatures:** the readings table has 9 columns (θR, then 30 to 100 °C) but the
   calculation table has 6. The app takes θR and 30–70 °C rising and falling (6 columns), so
   the bath never boils. Is that enough, or should it go to 100 °C?
2. **No falling reading at θR:** the bath cannot cool back to room temperature in a lesson, so
   θR has only a rising l. Correct?
3. **R between rising and falling:** the app lets R change between l and l′ at one temperature,
   and then averages Rθ instead of l. Should the student keep R the same, as the table's single
   R column suggests?
4. **Holding a temperature:** a real burner cannot hold a steady flame for long. The app has a
   "hold" setting that balances the heat loss. Is it better to take the flame away and balance
   while the bath cools slowly?
5. **Stirring:** a toggle stirs every 5 s. At ×10 and faster the app stirs for the student. Fair?
6. **The coil:** R₀ 80–95 Ω and α 3.9–4.3 × 10⁻³ °C⁻¹ (copper) [estimated]. The real coil's
   R₀ would let the box values match the lab.
7. **Room temperature:** 26–28.5 °C [estimated].

## Q25 — Sheet 35 as built (2026-12-20): choices the sheet does not settle

Each choice is in `src/experiments/exp35/content.ts` `CONFIG` or `src/sim/potParams.ts`:

1. **Which cell is E₁:** the sheet names E₁ the Daniell cell, but E₁/E₂ = l₁′/(l₁′ − l₂′) and
   the graph need E₁ > E₂. The app makes the Leclanché cell E₁. Is that what the sheet means?
2. **Driver for the graph method:** with a 2 V accumulator, 10 Ω in series already pushes the
   balance off a 4 m wire. The app uses a 4 V power pack for that part. What does the lab use?
3. **R₀ values:** 0, 5, 10, 15 and 20 Ω (5 pairs, stop allowed after 3). Right?
4. **Wire:** 4 m of about 20 Ω [estimated]. What length and resistance does the lab's board
   have?
5. **Uncertainty:** Δ(E₁/E₂) comes only from the reading error Δl = 0.5 mm. Should the end
   corrections or the cells' drift be counted too?

## Q26 — Sheet 37 as built (2026-12-20): choices the sheet does not settle

Each choice is in `src/experiments/exp37/content.ts` `CONFIG` or `src/sim/potParams.ts`:

1. **R values:** the text says 10–30 Ω, the table has 35 Ω too. The app suggests all six and
   lets the student stop after 4. Right?
2. **How long k₁ may stay closed:** the app warns at 20 s and records a mistake at 30 s of
   current without a break. Is that a fair limit for a student on a phone?
3. **The cell:** r 1.5–3 Ω [estimated] so that l changes about 14 % over the R range (Q18).
4. **1/l in 10⁻³ cm⁻¹:** do schools use that unit on the graph, or 1/l in cm⁻¹ with small
   numbers?
5. **Uncertainty:** Δr comes only from Δl = 0.5 mm. Should the cell's drift be counted too?

## Q27 — Sheets 22(i) and 22(ii) as built (2026-12-20): choices the sheets do not settle

Each choice is in `src/experiments/exp22/content.ts` `CONFIG` or `src/sim/lensParams.ts`:

1. **Sinhala terms:** search pin නිවේශන කූර, object pin වස්තු කූර, no parallax සාපේක්ෂ චලිතයක්
   නැති, backing screen කඩතිරය (glossary). Are these the words schools use?
2. **v for a virtual image (22(i)):** the figure has v = u′ − x, the text v = y − x. The app uses
   y − x (mirror to B is y, so B's image is y behind the mirror). Is the figure a misprint?
3. **How many virtual images in 22(i):** the app asks for 2 (the table has room for few). Enough?
4. **ΔC:** the app gives ΔC from the scatter of the points about the best line (least squares),
   never smaller than the reading error of 1 mm allows, and Δf = |f|·ΔC/|C|. The student reads
   ΔC from the notebook. Is a by-hand method (the lab book, pp. 11–14) expected instead?
5. **Lens focal lengths:** 13–17 cm [estimated] for both lenses. Do school kits use other values?

## Q28 — Sheet 27 as built (2026-12-20): choices the sheet does not settle

Each choice is in `src/experiments/exp27/content.ts` `CONFIG` or `src/sim/coolParams.ts`:

1. **The liquid:** coconut oil (s 1950–2100 J kg⁻¹ K⁻¹ [estimated]). Do schools use it, or
   paraffin oil / glycerine?
2. **The tangents:** at 65, 58, 51 and 44 °C, with t measured over θ′ ± 3 °C. Are those the
   temperatures and the range teachers use?
3. **Axis unit:** the sheet's graph is in seconds, its tables in minutes. The app uses minutes
   throughout. Right?
4. **The misprint "m₁ = m₂ − m" for the liquid's mass:** the app uses m₂ − m. Agreed?
5. **Readings by hand:** 6 per run, then the lab partner may take over. Is that enough practice?
6. **Δs_l:** the mean deviation of the four values (as sheet 28). Or another method?
7. **Sinhala terms:** සිසිලන ක්‍රමය, සිසිලන වක්‍රය, ස්පර්ශකය, විදුලි පංකාව, පියන, පරිවාරක අවිතන්‍ය
   තන්තු, කෘත සංවහනය (glossary). Are these the words schools use? A tester's textbook has
   බලාත්කාර සංවහනය for forced convection.

## Q29 — Sheet 25 as built (2026-12-20): choices the sheet does not settle

Each choice is in `src/experiments/exp25/content.ts` `CONFIG` or `src/sim/gasParams.ts`:

1. **Title:** the sheet says "Charles's first law"; this is the pressure law (some books call it
   Charles's second law). The app's title gives only the γV aim. Which name do schools use?
2. **The symbol h:** the barometer's pressure and the level difference are both h on the sheet.
   The app keeps that and labels the barometer's h wherever it appears. Would H for the
   barometer be clearer, or must it match the sheet?
3. **Δh = 0.1 mm:** finer than a metre rule. The app uses it for the barometer (a vernier) and
   1 mm for the rule. Right?
4. **Temperatures:** six columns, 30 … 80 °C every 10 °C, then the same falling. The procedure
   says up to 100 °C. Is 80 °C enough?
5. **The intercept:** the app seals the bulb a little above atmospheric pressure, so C is near
   0 mm (−12 to +22 mm) and can be negative. Is that what school apparatus gives?
6. **Dead space and glass:** they make γV about 2 % low. Should the viva or the results say
   more about it, or less?
7. **Sinhala terms:** නියත පරිමා බල්බය, කේශික නළය, මැනෝමීටරය, බැරෝමීටරය, අචල සලකුණු දර්ශකය,
   විහිත චතුරස්‍රය, තාප වැට, පරිපූර්ණ වායුව (glossary). Are these the words schools use?

## Q30 — Sheet 29 as built (2026-12-20): choices the sheet does not settle

Each choice is in `src/experiments/exp29/content.ts` `CONFIG` or `src/sim/steamParams.ts`:

1. **θ₂:** reading 6 says "the surroundings at the end"; the theory uses the final common
   temperature of the mixture. The app takes θ₂ as the highest temperature of the water. Right?
2. **Pressure:** notes 1 and 6 disagree on whether a higher pressure gives a higher or a lower L.
   The app keeps the steam at 100 °C (the pressure tube under the water) and does not teach the
   sign. Which note is right for the syllabus?
3. **The error formula:** the factor 4 on Δm/(m₃ − m₂) and only Δm₁/m₁ for m₁Sc are not
   explained, and there are two error methods. The app uses the mean deviation of four trials
   and shows the formula. Which method do teachers mark?
4. **m₃:** the sheet lets the calorimeter cool to room temperature before weighing; the app
   weighs at once (the dew has dried at θ′ + 5 °C). Is waiting needed?
5. **Containers:** the "constant-temperature enclosure", the jacket and the ice container may be
   one vessel or two. The app has an ice container for cooling and a large beaker (the jacket)
   with the wedge supports for steaming.
6. **Important note 3** ("do not use a larger mass of water"): the reason is not given. The app
   fills 1–1.5 cm below the rim and does not explain it.
7. **Sinhala terms:** හුමාල ජනකය, හුමාල හබකය, හුමාල විදිනය, පීඩන පාලක නළය, හුමාල සංසරණ නළය,
   කංචුකය, පරිවාර වැට, කුඤ්ඤාකාර ලී ආධාරක, අයිස් අඩංගු බඳුන, තෙත මාත්තු කිරීම (glossary). Are
   these the words schools use?

## Q31 — Sheet 31 as built (2026-12-20): choices the sheet does not settle

Each choice is in `src/experiments/exp31/content.ts` `CONFIG` or `src/sim/searleParams.ts`:

1. **Four occasions:** the app changes the tank's head for each (2, 2.5, 3, 2.25 cm) and waits
   for a new steady state. Is that what "four occasions" means, or four collections at one head?
2. **d:** the error section uses Δd = 1 mm (a metre rule), but the vernier is on the apparatus
   list. The app offers both and notes the rule as a small mistake. Which do teachers expect?
3. **Order:** note 7 and the procedure differ on when m₁ is weighed and when the water starts.
   The app starts the water before the steam and weighs m₁ while the rod heats.
4. **T₃ and T₄:** their places are taken from the drawing (at the coil's outlet and inlet tees).
5. **The fifth thermometer** on the list is not used (probably the steam chamber's).
6. **Sinhala terms:** සර්ල් උපකරණය (the scan prints ස'ල්), නියත මට්ටම් උපකරණය, වර්නියර් කැලිපරය,
   ජල සංසරණ නළය, හුමාල කුටීරය, පරිවාරක ආවරණය (glossary). Are these the words schools use?

## Q32 — Sheets 21(i) and 21(ii) as built (2026-12-20): choices the sheets do not settle

Each choice is in `src/experiments/exp21/content.ts` `CONFIG` or `src/sim/spectroParams.ts`:

1. **Small-angle prism:** 21(i) lists a "small-angle" (සුළුකෝණී) prism but works A ≈ 60°. The
   app uses 59°20′–60°40′. Is that right?
2. **21(ii)'s A:** the app gives A to the minute, as if measured in 21(i). Should 21(ii) ask for
   the student's own A from a 21(i) attempt instead?
3. **The formulas' labels:** 21(ii)'s general formulas swap θ labels against its worked
   examples; the app follows the examples (d₁ = θ₁ − θ₃ on V₁, d₂ = θ₂ − θ₄ on V₂).
4. **Error:** the sheet gives an instrument error of 0.5′ with a least count of 1′. The app
   accepts readings within 1′ and does not ask for an error calculation. Should it?
5. **Levelling:** the app uses the sheet's order (F and E at P, D and E at Q). Some schools use
   the Schuster method or a spirit level: is the sheet's order what teachers expect?
6. **Sinhala terms:** වර්ණාවලීමානය, සමාන්තරකය, දුරේක්ෂය, උපනෙත, අවනෙත, හරස් කම්බි, සිදුර, ප්‍රිස්ම
   මේසය, මට්ටම් ඉස්කුරුප්පු, කුඩාම මිනුම, අවම අපගමනය, වර්තනාංකය (glossary). Are these the words
   schools use?

## Q33 — "Still curious?" for Experiment 26 (2026-12-25)

1. **Sinhala films:** all nine links are in English. Which short Sinhala films (under 10 minutes) on
   specific heat capacity do you recommend?
2. **The films** "Feel the Heat Capacity" and "What Is a Sand Battery?": please watch them. Are they right for
   the class?
3. **The Sinhala** of `curious.*` in `src/experiments/exp26/locales/si.json` is a draft.
4. **Try it at home** (sand and water in the sun): is it right for your students, also in the hills?
5. **The other 15 pages (2026-12-26):** the same questions for each: Sinhala films, the Sinhala of `curious.*`, the
   home tests. Nobody has tried "Water that walks" (35) with cups of two widths.
6. **Words to check:** සෙක්ස්ටන්ටය, වර්තනාංකමානය, බහුරූපේක්ෂය, අවිදූර දෘෂ්ටිකත්වය, ස්වච්ඡය (21, 22), අධිශීතකරණය (27, 28).
7. **Internal resistance and warmth:** the note in 37 says that r rises because the cell warms. A maker's document
   (Energizer) says that r is larger in the cold. The pages only say that the cell "gets tired". Which should students
   learn?
