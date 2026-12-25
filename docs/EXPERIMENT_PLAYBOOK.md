# Experiment playbook

How to build the next experiment so that it meets what the owner asked for in the Experiment 26
reviews. Read it before starting an experiment and before each review round. The **review
checklist** (section 4) is the definition of done; section 6 says how to grow it.

## 1. Folder layout

Every experiment has the same shape (Experiment 26 is the reference implementation):

```
src/sim/<model>.ts                 physics: pure TS, seeded, fixed step (params labelled)
src/experiments/<id>/
  content.ts                       stage ids, config, viva questions, scoring weights
  locales/si.json en.json sien.json  si = master keys; sien = English app words only
  i18n.ts                          typed translator for this bundle
  run.ts  game.ts  flow.ts         lab/apparatus state, attempt state, stage flow
  stages/sN<Name>.tsx  index.ts    one StageModule per stage (src/engine/stages.ts)
  scene/layout.ts                  positions, tray, snap zones, LAYOUT_RULES
  scene/cameras.ts  scene/Scene.tsx  camera presets per stage; the 3D scene
  ui/                              experiment-only panels (cut parts, balance controls, …)
  <Id>.tsx  <id>.css               entry point (lazy chunk) and styles
tests/unit/<id>.*.test.ts          sim accuracy, flow, scoring, layout geometry
tests/e2e/<id>.spec.ts             the experiment's own flows
scripts/demo/<id>.mjs              the demo video story
```

Shared building blocks to reuse, not copy:

| need                                | use                                                       |
| ----------------------------------- | --------------------------------------------------------- |
| stage contract, registry            | `src/engine/stages.ts`, `src/engine/registry.ts`          |
| apparatus (thermometer, balance, …) | `src/apparatus/*` (props in, named parts, view objects)   |
| drag / tap to place in set-up       | `usePlaceDrag` in `src/apparatus/placement.ts`            |
| nothing intersects, nothing floats  | `part:<id>` names + `LAYOUT_RULES` + `<LayoutProbe>`      |
| cross-sections with eye buttons     | `src/apparatus/cutaway.ts`, `screenAnchors.ts`            |
| look around / zoom                  | `src/apparatus/viewControls.ts`                           |
| number pad, graph, buttons, stars   | `src/ui/NumPad.tsx`, `Graph.tsx`, `controls.tsx`, `Stars` |
| attempt record, history, export     | `src/storage/*` (add fields only)                         |
| demo video                          | `scripts/demo/lib.mjs`, `scripts/video.sh`                |
| lab screen, panel, flow             | `LabShell`, `createFlow`, `sessionDefaults` (section 7)   |
| reading pad, eye strip, stopwatch   | `src/ui/ReadingEntry.tsx`, `EyeStrip.tsx`, `StopwatchHud` |
| balance riders, thermometer buttons | `src/ui/BalanceControls.tsx`, `ThermoButtons.tsx`         |
| zoomed thermometer controls         | `src/ui/EyeReadingOverlay.tsx`                            |
| calculation steps, results cards    | `src/ui/CalcSteps.tsx`, `ResultsParts.tsx`                |
| viva stage                          | `createVivaStage` in `src/engine/viva.tsx`                |
| camera presets and rig, set-up item | `src/apparatus/CameraRig.tsx`, `Placeable.tsx`            |
| repeated trials                     | `next` in `createFlow`, `src/sim/trials.ts`               |
| shared lab words (all experiments)  | `src/i18n/lab/*.json` via `createExpTranslator`           |

An experiment's entry file is a `LabBinding` (id, stage ids, stages, its game store, its flow,
its translator, and optionally a panel interrupt such as a pending reading) passed to
`<LabShell>` with its `Scene`; `src/experiments/exp26/Exp26.tsx` is the example.

## 2. Workflow

1. **Read the lab sheet** (original Sinhala, `refarances/`) and write down the stages, the
   readings and the precautions. Unclear teaching points go to `docs/OPEN_QUESTIONS.md`.
2. **Simulation first** (`src/sim/`): accuracy tests for the ideal procedure (the result must be
   right) and for each mistake (it must push the result the physically expected way).
3. **Apparatus**: reuse what exists; a new piece goes in `src/apparatus/` with named moving
   parts, its own materials when it fades or is cut, `userData.base` on the mesh it stands on
   and `userData.noCollide` on flames and other non-solid effects.
4. **Layout**: positions, tray, snap zones and `LAYOUT_RULES` in `scene/layout.ts`; name every
   top-level apparatus group `part:<id>`; render `{DEBUG && <LayoutProbe rules={LAYOUT_RULES} />}`.
5. **Stages**: one `StageModule` each, with `useWaitingFor` (what Next waits for), `autoFill`
   (the ideal actions), `beforeNext` checks that confirm in practice mode, and a camera preset.
6. **Words**: every string through `t()`; Sinhala drafts `"_review": true`; glossary terms
   exactly; app words in `sien.json` (rules in `docs/LANGUAGE.md`).
7. **Register** in `src/engine/registry.ts` with its short title, method and symbol; it gets a `start-<id>` card in the practicals list
   (and a picture in `public/thumbs/`).
8. **Checks**: `pnpm lint && pnpm test && pnpm build && pnpm test:e2e`. The generic e2e
   `tests/e2e/review-rules.spec.ts` covers every experiment on the home screen automatically.
9. **Look at it**: screenshots at 390 × 844 of every stage (`scripts/scene-shots.mjs`), then the
   demo video (section 5), then go through the checklist by hand for what tests cannot see.
10. **Record** choices in `docs/DECISIONS.md`.

## 3. Stage contract in one screen

```ts
export const pourStage: StageModule = {
  id: 'm2',
  camera: 'pour',
  titleKey: 'stage.m2.title',
  instrKey: 'stage.m2.instr',
  hintKey: 'stage.m2.hint',
  enter: () => useRun.setState({ calorimeterAt: 'stand' }),
  // never block Next silently: return what is missing (shown beside Next), or null
  useWaitingFor: () => {
    const weighed = useGame((s) => s.readings.m2 !== null); // select primitives only
    return weighed ? null : { key: 'wait.weigh', vars: { m: 'm₂' } };
  },
  beforeNext: async (confirm) => true, // confirm('key') asks in practice, is "yes" in exam
  autoFill: () => {
    /* the ideal actions, synchronous */
  },
  Panel,
};
```

A zustand selector must return a primitive or a stable object: building `{ key, vars }` inside
the selector re-renders forever (it crashed m1 once).

## 4. Review checklist

Each rule names the review it came from. **Auto** = a test fails when it is broken.

### Scene

| #   | rule                                                                                                                                                                                                                                                                         | from the owner                                                                       | check                                                                  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| S1  | Nothing intersects, floats or sinks into the bench: in the tray, half set up, and in every stage.                                                                                                                                                                            | "the bottom container is floating"; "water beaker and the stopwatch intersect"       | Auto: `review-rules.spec.ts` via `LAYOUT_RULES`                        |
| S2  | Moving parts keep clear on their whole path (stirrer vs chute, stopper, pouring beaker). Where oriented boxes are too coarse, add a geometry unit test.                                                                                                                      | "stirrer … too close to the outlet of the heater and they intersect"                 | Auto: `layout.test.ts`; add one per new moving part                    |
| S3  | Every placeable item can be tapped, touch-dragged and mouse-dragged; the camera does not orbit while it is held.                                                                                                                                                             | "calorimeter cannot be placed by mouse. camera rotates"                              | `usePlaceDrag` for every item; e2e mouse drag in the experiment's spec |
| S4  | While the student places items, the apparatus stays in view (sheet collapsed in set-up, tray inside the set-up camera).                                                                                                                                                      | "the placing of the objects need to be visible"                                      | Manual: video, step 1                                                  |
| S5  | Hidden processes are shown: a cross-section or transparent view toggled by a floating eye button beside the part, only in the steps where it helps.                                                                                                                          | "show a cross section … and show the student the sample transfer"; eye buttons       | `CUT_PARTS` per stage; e2e: eye buttons only in those steps            |
| S6  | Guides fade in and out, never pop; drop a 3D guide when a number with a text cue does the job.                                                                                                                                                                               | "fade in and fade out the water level marker"; later "the water level is not needed" | Manual                                                                 |
| S7  | Every reading can be read: a zoomed reading view or a printed value; timers as a small 2D face beside the scene, never over the apparatus.                                                                                                                                   | "temperature reading … cannot read"; "small 2d stopwatch face"                       | Manual: screenshots                                                    |
| S8  | Look around feels natural for the current view size: drag to orbit, pinch or wheel to zoom, double-tap to reset.                                                                                                                                                             | "the 3d view need to pan out and zoom in and out intuitively"                        | Auto: `viewControls.test.ts`                                           |
| S9  | The 3D view is the main medium: what an eye, a telescope or a magnifier shows is reached by flying the 3D camera there (`pov`), never by swapping the scene for a drawing; every control changes something seen in 3D, and the whole apparatus stays in sight (`InsetView`). | "the transition from 3d to 2d helper views are too abrupt and confusing"             | Auto: `exp22.spec.ts` (inset, step out and in); new experiments manual |

### Flow and panel

| #   | rule                                                                                                                                                                                                                                            | from the owner                                                         | check                                           |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------- |
| F1  | A disabled Next always says what it waits for (`useWaitingFor`).                                                                                                                                                                                | "the next button is disabled even when the water level is within …"    | Auto: the type, and `review-rules.spec.ts`      |
| F2  | Every warning tells the student what to do next. A mistake that spoils the run offers, in practice mode, a way back to the step where it can be fixed (`redoFrom`); exam mode records it and carries on. "Restart step" must be able to fix it. | "when ජලය කැලරිමීටරයෙන් පිටාර ගැලුවා! what to do next"                      | e2e per mistake that spoils the run             |
| F3  | Live feedback while doing (practice): a value turns red **with** a ⚠ word when out of range, ✓ when right; never colour alone.                                                                                                                  | "just make the water level number red if too much"                     | e2e for each such value                         |
| F4  | The bottom sheet is compact, expands when swiped up from its top edge, and the number pad always shows the value and the whole keypad.                                                                                                          | bottom panel review (video 2)                                          | Auto: `stages.spec.ts` sheet and pad test       |
| F5  | Touch targets ≥ 44 px; text ≥ 15 px in paragraphs, ≥ 12 px in labels; nothing wider than the panel at 390 × 844.                                                                                                                                | "the font and ui elements can be smaller to fit everything nicely"     | Auto: `review-rules.spec.ts`                    |
| F6  | Icons for trivial app actions instead of words (✥ move, green ✓ when done).                                                                                                                                                                     | "replace … 'place it' with move symbol and after moved green tick"     | Manual                                          |
| F7  | A screen that people read on a phone (About, results) fits it without needless scrolling; the most important item comes first.                                                                                                                  | About: "created by need to be on the top … fit a regular phone screen" | Manual: screenshot                              |
| F8  | No stage crashes: a blank page passes every other rule, so page errors fail the review test.                                                                                                                                                    | (found while building exp33: React #185 in set R′)                     | Auto: `review-rules.spec.ts` page errors        |
| F9  | A text that points to a figure or diagram has it on the screen, and nothing a step needs lies behind the sheet on a 360 × 640 phone. A diagram is drawn from the same data the check uses.                                                      | "Fix the 3" (32, 33, 34: the circuit diagram was not shown)            | Auto: `circuitFigure.test.ts`, `wiring.spec.ts` |

### Language

| #   | rule                                                                                                                                                            | from the owner                                                              | check                                             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------- |
| L1  | `sien` (default): everyday English for app words, all teaching in Sinhala (`docs/LANGUAGE.md`). The app name is "Physicsගුරු" in the Sinhala modes.               | "everyday english for things that are trivial to the app"; "GURU … sinhala" | Auto: `sien.test.ts`, i18n tests                  |
| L2  | Never write a button's name into a sentence: pass it as a parameter (`{{next}}`, `{{check}}`), because each mode words the button differently.                  | (found in the step 3 fix)                                                   | Manual                                            |
| L3  | Sinhala drafted by Claude carries `"_review": true`; glossary terms exactly; names as the owner writes them (සසංක කුරුප්පු ආරච්චිගේ, රන්ජන් ජයරත්න).                     | credits                                                                     | Auto: i18n tests (glossary)                       |
| L4  | Every text key the code asks for exists in the experiment's `en.json` or the lab bundle, and its `si.json` has every `en` key with the same `{{placeholders}}`. | (exp28: the header showed the bare key "title")                             | Auto: `locale-keys.test.ts`, `exp28.flow.test.ts` |

### Teen tester (a subagent plays each new experiment as a 16–17-year-old student)

| #   | rule                                                                                                                                                                                                                                                  | from the tester (exp28, round 1)                                             | check                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------- |
| T1  | No control ever sits under the panel footer: the stage's part scrolls between header and footer; the sheet has a half-way height.                                                                                                                     | "taps do nothing: the pour button was under the hint line"                   | Auto: `stages.spec.ts` sheet test        |
| T2  | Shared UI keeps its styles in `src/ui/lab.css`, never in one experiment's css.                                                                                                                                                                        | "the balance rows are not lined up" (sheet 28 had no styles)                 | Manual: grep the class in `src/ui`       |
| T3  | While fast-forwarding a step that needs stirring, the stirrer stirs by itself and the panel says so; a mistake must be avoidable at every speed offered.                                                                                              | "fast-forward and stirring fight; told only at the end"                      | Auto: `exp28.flow.test.ts`               |
| T4  | Waiting for a target at fast-forward drops back to 1× just before it; warnings say which way the student is off; a small overshoot has a way on.                                                                                                      | "×60 has no brake near the target; the warning says 'not yet'"               | Auto: unit test of the near-target check |
| T5  | Viva: the right option is not the tell-tale longest (≤ 1.2 × the longest wrong one, the longest in at most half), and options are shown shuffled.                                                                                                     | "the longest option was correct 5 out of 5"                                  | Auto: `viva-balance.test.ts`             |
| T6  | A number pad always shows which value it is for (sticky row with the step number and name) and can be closed.                                                                                                                                         | "the field name is hidden while the pad is open"                             | Manual: screenshot                       |
| T7  | Overlays never cover what the student must read: the thermometer scale sits left of the eye control; notices go away on a tap.                                                                                                                        | "the tip and Back cover the 30"; "the toast covers the readings"             | Manual: screenshot                       |
| T8  | Something to come back for: best stars on the home card, and "Next experiment →" on the results.                                                                                                                                                      | "the card shows no stars"; "no next experiment button"                       | Manual                                   |
| T9  | A wide table scrolls in its own box (both ways, header row and first column kept in view); a notebook never grows wider than the panel.                                                                                                               | "the vapour table is 578 px wide; the T₁ column is hidden"                   | Manual: screenshot at 390 px             |
| T10 | Routine events (a piece of ice melting) never stop fast-forward or raise a toast; only the event the student waits for does, once per stage.                                                                                                          | "every melted piece reset ×60 and covered the fan button"                    | Auto: `exp30.flow.test.ts`               |
| T11 | Feedback a student causes is brought into view; each stage starts at the top; the sheet keeps its size from stage to stage.                                                                                                                           | "I tapped Check and nothing happened (the message was above)"                | Manual: screenshot after a wrong check   |
| T12 | No notice or hint covers the instrument it talks about (notices sit below the instrument overlay).                                                                                                                                                    | "the needle-hit-the-stop notice covers the needle"                           | Manual: screenshot                       |
| T13 | A once-only notice is judged on the state now (the key closed now), so it never comes after its cause has gone, nor again on a later stage.                                                                                                           | "k₂ closed a long time" on the viva, with k₂ open                            | Auto: unit test of the watch             |
| T14 | A check never says "correct" while a fault the student will meet later is left (a meter the wrong way round): practice names it, exam stays neutral.                                                                                                  | "✓ circuit correct" with the voltmeter backwards                             | Auto: `exp32.flow.test.ts`               |
| T15 | A button that fixes a fault stays until the fault is fixed; no action needs two fingers or a button held down.                                                                                                                                        | "swap the leads" only while k was held                                       | Manual: play the fault on a phone        |
| T16 | After a repeated step, say what comes next ("Press Next → for point 3"). Practice offers to redo a misread reading and says which reading was off.                                                                                                    | "the Read button vanished; I had to guess Next"                              | Manual: screenshot after a reading       |
| T17 | Words put into a notice or feedback through a placeholder are translated first: no raw key on screen.                                                                                                                                                 | "term.voltmeter ආපසු කියවයි!"                                                   | Auto: unit test of the watch notice      |
| T18 | A hint for a slip says only that slip: "rounded too far" only when the answer is the right value rounded, and feedback never shows the answer.                                                                                                        | "rounded too far (97.3)" for a wrong 99.0                                    |
| T19 | Two values the student copies from one place to another are shown with the same figures (graph handles and the calc notebook).                                                                                                                        | "P₂ (90, 118)" on the graph, 118.4 in the calc                               |
| T20 | A control never changes size when toggled, so nothing under it moves under the finger.                                                                                                                                                                | "the strip jumped when I closed k₁"                                          |
| T21 | A warning the student must act on stays in the panel while it applies; a passing notice may repeat it, never replace it. A changed setting (speed) says so.                                                                                           | "no warning while still heating on Full"                                     |
| T22 | "Arrived" or "done" is said only when the next step will accept it (the bath steady, not just in the band).                                                                                                                                           | "✓ arrived" at 28.6 °C rising 6.6 °C/min                                     |
| T23 | A step counter never counts down: a loop back to an earlier stage keeps the furthest step reached.                                                                                                                                                    | "Step 5/9 → Step 3/9" on the next balance                                    |
| T24 | Practice never takes a reading far from the truth without saying so: past a set distance the step refuses and says to read again.                                                                                                                     | a balance 12 cm off was accepted                                             |
| T25 | A stop offer names only what is left to do, and its main button is the choice most students want (stop).                                                                                                                                              | "take R₀ = 5 Ω", already used                                                |
| T26 | A graph check uses the fit its hint describes (through the origin, if the hint says so), and that point is plotted.                                                                                                                                   | "through the origin" but an intercept fit                                    |
| T27 | A number pad on a reopened step replaces the old value. Δ worked from the right value counts.                                                                                                                                                         | the pad appended to 1.38; locked with no answer                              |
| T28 | A wiring fault is named in physics terms when it can be (a cell the wrong way round, cells aiding), before the terminal-by-terminal message.                                                                                                          | "L.− must be joined to C" for a reversed cell                                |
| T29 | Going back to the wires opens the keys by itself, with a notice once per attempt; a slide on a wire never reads the needle (only a touch does).                                                                                                       | k₁ never opened; the needle followed my finger                               |
| T30 | The camera frames the bench above the sheet at the size it is open to (low or half way), and a stage with many controls opens half way.                                                                                                               | the board sat under the half-way sheet                                       |
| T31 | Every number pad shows all its keys without scrolling: the stage sheet opens at least half way while a pad is open (`useLabView.padOpen`; auto: `exp22.spec.ts`).                                                                                     | exp37: only 1 2 3 0 showed under the pad's display row                       |
| T32 | A new step opens the sheet at that step's own size; a size chosen for one step never carries to the next.                                                                                                                                             | exp37: the graph opened half hidden by the sheet                             |
| T33 | A value that must stay in view while the student works (a timer, a warning) sits on the overlay above the sheet, not in the panel that scrolls. A half-way step clamps its instruction to 3 lines until tapped (auto: `exp37.spec.ts`, `load-chip`).  | exp37: the k₁ timer was scrolled away while tapping                          |
| T34 | A result within 1 % of the true value never reads as a failure: when the true value lies just outside the error, say why (a systematic effect that Δ does not cover).                                                                                 | exp37: −0.5 % "felt like failing"                                            |
| T35 | Mistake text names the step it comes from (`table_error` for the table, `calc_error` for the calculation). The app's own toasts give way to the lab's notices, and the lite-mode offer never covers Results.                                          | exp37: the calc stars blamed the calculation for a table slip                |
| T36 | A value typed wrong in practice is never shown with a ✓ or kept: the pad stays open and says how to read it (auto: `exp22.flow.test.ts`).                                                                                                             | exp22: a ruler mark typed as the rough f was accepted                        |
| T37 | A "not yet" warning says which way to move, from the physics on screen (the one further away moves with the eye); a unit test checks the direction.                                                                                                   | exp22: 'still separating' never said which way; the hint said the wrong way  |
| T38 | Practice gates and scoring use the same limit: a reading practice accepts never costs marks for the same thing (parallax 0.5 cm, eye ≥ 25 cm).                                                                                                        | exp22: every reading ✓, yet Readings 57 %                                    |
| T39 | A view that teaches an effect keeps the fixated object still and makes the effect big enough to see at the swing the app counts (a 1 cm error ≥ 10 px).                                                                                               | exp22: parallax of 1–5 px; the image slid off the lens                       |
| T40 | A sign rule is stated for the case on screen (a virtual image's v is positive) and before the step that uses it, not only in the viva.                                                                                                                | exp22(ii): the real-image sign hint on virtual images                        |
| T41 | Every choice offered while the clock is paused takes effect at once: accepting help at a waiting mark takes that mark and restarts the clock (auto: `exp27.flow.test.ts`).                                                                            | exp27: a late "yes" to the partner froze the run                             |
| T42 | The waiting line names the one next action, step by step (pour, lid, stir, fan, start), and the button for it is on screen without scrolling.                                                                                                         | exp27: the start button under the footer; the hint never changed             |
| T43 | A symbol means one thing in an experiment (θ′ is the room at the start, the tangents are at θ), and a table's units match its values (t in min).                                                                                                      | exp27: "t (s)" over minutes; θ′ = 65 °C                                      |
| T44 | A reading that will be refused is refused when Read is pressed, before any typing; a pad that asks again keeps its message when it reopens for another value; the warning goes as soon as it is put right.                                            | exp25: off P only after M and θ were typed; a wrong M went back silently     |
| T45 | A brake that slows time near a target gives the chosen speed back once the student has done what it asked (the flame on Hold), and says so (auto: `exp25.flow.test.ts`).                                                                              | exp25: 2 min 20 s watching a beaker at ×1                                    |
| T46 | A value that is negative in the experiment's normal run has the ± key on its pad (auto: `exp25.spec.ts`); a "touching" ✓ needs a gap smaller than the zoom can show.                                                                                  | exp25: C = −6.96 could not be typed; ✓ with a 0.7 mm gap                     |
| T47 | A fault that grows out of sight (the gas shrinking as the bath cools) is warned of live in the step where it grows, with the way to move; a mistake from a refused first choice says "at first you chose…".                                           | exp25: the mercury reached 10 mm above P unwarned                            |
| T48 | Inside a trial loop (a "Trial n/N" note beside the step) the step counter is the stage's own, so trial 2 runs 4/11 … 9/11 again; outside a loop T23 holds (amends T23).                                                                               | exp29: "Step 9/11 · Trial 2/4" through the whole of trial 2                  |
| T49 | Practice tags only the readings still wrong after the stage (a wrong entry put right at once is not a mistake), so the stars and the mistakes list never disagree (auto: `exp29.flow.test.ts`).                                                       | exp29: readings ★★★ 100 % beside "several thermometer readings wrong"        |
| T50 | A container holds no more than its brim (the rest runs over, and the panel says so); an overfilled one cannot go on in practice and is tagged in exam (auto: `exp29.flow.test.ts`).                                                                   | exp29: 253 g of water in a can that holds 89 g, marked ✓                     |
| T51 | A shared prompt (the lite-mode offer, a tip) never opens over a number pad; it waits until the reading is entered.                                                                                                                                    | exp29: the lite offer covered six keys while typing m₂                       |
| T52 | A target passed while the student is busy is warned in the first line of the panel and announced once with a sound, not only by a short toast before it.                                                                                              | exp29: steamed on to 40 °C past a 37.5 °C stop                               |
| T53 | Words and numbers sit beside a drawing's moving parts, never on them; a marked band or zone says what it is for ("aim the tip here").                                                                                                                 | exp29: the drop on the jet covered "mm 40"; the green band was not explained |
| T54 | A mistake that can happen before the step it belongs to (a boil-over while cooling) is counted whenever it happens (auto: `exp29.flow.test.ts`).                                                                                                      | exp29: 30 s on a strong flame while cooling, not listed                      |
| T55 | A warning about the apparatus shows only while the fault lasts; once it is put right, it becomes a muted past note ("it boiled over earlier") (auto: `exp31.flow.test.ts`).                                                                           | exp31: "boiling over!" stayed on after the flame was turned down             |
| T56 | A scale says what one division is worth beside it, carries at least two numbers in view, and a reading one division off is wrong (auto: `exp31.flow.test.ts`).                                                                                        | exp31: 96.0 for 95.5 °C accepted as "Correct!" on 0.5 °C gauges              |
| T57 | A wrong vernier reading says which part is off: the main scale or the vernier division (auto: `exp31.flow.test.ts`).                                                                                                                                  | exp31: "this reading seems wrong" for a 1 mm slip                            |
| T58 | Choosing the poorer instrument (metre rule over vernier) is explained at once, in practice, even when the reading is right.                                                                                                                           | exp31: d with the rule accepted with no word                                 |
| T59 | A tap or switch left in a wrong state shows a lasting warning beside it while it matters, not only a toast.                                                                                                                                           | exp31: the supply tap off while collecting, noticed only on the results      |
| T60 | A question in the panel opens the sheet half way, its buttons in view, and the first stage opens at its own sheet size.                                                                                                                               | exp31: "Do trials 3–4" below the bottom edge; step 1's burner button hidden  |
| T61 | A waiting step keeps the speed chosen in the step before it; each repeated trial says what is new in it ("new level 2.5 cm: k should come out the same") (auto: `exp31.flow.test.ts`).                                                                | exp31: back to ×1 while waiting; occasion 2 felt like a copy                 |
| T62 | An object set on another stands on it by its middle (mind an origin at a lip or a corner), and a clear glass object shows by its rim and base.                                                                                                        | exp31: the beaker 4 cm off the pan, barely visible                           |
| T63 | A waiting line says what to do about the state it names (a slit too wide says "make it narrower"); test the text of each one (auto: `exp21.flow.test.ts`).                                                                                            | exp21: "open the slit" shown for a wide slit                                 |
| T64 | A step marked ✗ after Check is a mistake, and practice asks before moving on with it (auto: `exp21.flow.test.ts`).                                                                                                                                    | exp21: Next open with the least count ✗                                      |
| T65 | A search hint points at what this step wants, not at the nearest thing; long turns repeat on hold and say so; a coarse step crosses the scale in about ten taps.                                                                                      | exp21: the arrow led to the wrong image; 100 taps                            |
| T66 | A focus control changes what is seen over its whole range (no dead zone), and a few taps of its buttons reach the right setting.                                                                                                                      | exp21: knobs dead for half their travel                                      |
| T67 | A new step starts with the controls it needs free (unclamped), and a given value says where it comes from, so it cannot be mistaken for the student's own.                                                                                            | exp21: telescope still clamped at P; "A from 21(i)" not the student's A      |
| T68 | The result shown is the value compared with the true one, to the same decimals.                                                                                                                                                                       | exp21: A = 60°31′ shown, −0.4′ quoted                                        |
| T69 | A stage with typed or chosen answers has a `review`, so that an exam ends with every answer, the right one and why; nothing of it shows before the attempt is saved (auto: `review.test.ts`).                                                         | the exam never said which answers were wrong                                 |
| T70 | An angle is in අංශක and කලා, never මිනිත්තු; a term printed on the sheet is used as printed (auto for exp21: `review.test.ts`).                                                                                                                           | "minutes" of angle written as minutes of time                                |
| T71 | Practice gives hints, never the answer: a table or calculation uses `HelpedSteps` with a `help.ts`; its relation is in no label, instruction, 💡 or notebook line before the second hint; an exam says nothing after "Check" (auto: `hints.test.ts`). | "now giving the exact answer to pass the level" is wrong                     |

### Demo video

| #   | rule                                                                                                                                                 | from the owner                                                        |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| V1  | MP4 sent to the remote device, under 30 MiB (1600 kbit/s for 4–5 min), cropped to the phone screen.                                                  | "Give it to me in mp4"; "Crop the unused space"                       |
| V2  | Show the whole run including weighing; length does not matter. Unhurried: hold every key moment (release, stopwatch start, a cross-section) ≥ 1.5 s. | "include weighing do not worry about the length"; "step 4,5 … rushed" |
| V3  | Keep the sheet collapsed while placing; expand it to show the viva questions; end on the About screen.                                               | video reviews 3–5                                                     |
| V4  | A change that only affects the end: replace the last seconds instead of recording again (section 5).                                                 | "just edit the final few frames with about screen"                    |

## 5. Demo video

```sh
pnpm build && pnpm preview &                       # http://localhost:4173
node scripts/demo/<id>.mjs /tmp/demo               # prints: video /tmp/demo/<hash>.webm
scripts/video.sh /tmp/demo/<hash>.webm demo.mp4    # crop, scale, H.264, ≤ 30 MiB
```

`scripts/demo/lib.mjs` gives the story helpers (debug skip and auto-fill, typing a reading,
balancing the four beams, swiping the sheet, the lite-mode toast). Software rendering runs at a
few fps, so fast-forward is slower than on a phone: let auto-fill do long waits, but do the
readings a student must see by hand.

Replacing only the end (V4): cut the old recording with Playwright's ffmpeg
(`~/.cache/ms-playwright/ffmpeg-*/ffmpeg-linux -i old.webm -t <s> -c copy a.webm`), record the
new ending, re-encode it from its first useful second (`-ss <s> -c:v libvpx-vp9`), then decode
both through GStreamer to raw I420 frames on one pipe into a single `x264enc ! mp4mux`
(`fdsink fd=1` → `fdsrc fd=0 ! rawvideoparse width=780 height=1688 format=i420
framerate=25/1`). GStreamer's `concat` element froze the last frame instead; the Python bindings
stalled. Check the join frame by frame before sending.

## 6. After each review round

1. Fix what the owner reported.
2. Generalise it: add or sharpen a rule in section 4, naming the review it came from.
3. Automate it where a test can see it (layout rule, e2e check, unit test); say "Manual"
   otherwise.
4. Record the decision in `docs/DECISIONS.md`.

## 7. Shared lab pieces (extracted from exp26, 2026-12-18)

These lived in exp26 and were moved before the second experiment (exp26's tests stayed green):

| piece                                      | now                                                  | the experiment supplies                                    |
| ------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------- |
| enter / next / restart / redo / skip       | `src/engine/flow.ts` (`createFlow`)                  | stage list, `take` / `restore` snapshot, `onEnter`, checks |
| stage, mode, hints, restarts, snapshots    | `src/engine/session.ts`                              | spreads `sessionDefaults()` into its game store            |
| notices over the scene, two-way choices    | `notifyIn`, `askChoiceIn` in `src/engine/session.ts` | `notify({ icon, cue, lines, progress })`: fades by itself  |
| bottom sheet / side panel, Next and reason | `src/ui/StagePanel.tsx`                              | stages (keys in its own bundle), `useInterrupt`            |
| canvas, top bar, toasts, debug panel       | `src/engine/LabShell.tsx`, `lab.ts`                  | `Scene`, `fov`, `overlays`, lazy `DebugExtra`              |
| fixed-step driver                          | `src/engine/driver.ts`                               | `step()` (false at a reading mark), running, speed         |
| fps probe, view reset, lite suggestion     | `src/engine/PerfProbe.tsx`, `labView`                | renders `<PerfProbe />` in its scene                       |
| number pad, eye strip, stopwatch dial      | `src/ui/ReadingEntry`, `EyeStrip`, `StopwatchHud`    | what a reading means and how it is checked                 |
| HTML buttons that follow 3D points         | `src/apparatus/screenAnchors.ts`                     | anchors and the buttons                                    |
| looking through an eye, eyepiece or loupe  | `CameraRig` `pov`, `InsetView`, `src/ui/Loupes.tsx`  | the pose and magnification, the inset's preset             |
| theory intro before step 1                 | `src/engine/theory.ts`, `src/ui/TheoryPlayer.tsx`    | `theory/`: story, stage, words (exp26 is the example)      |
| lab screen styles                          | `src/ui/lab.css`                                     | its own extra styles (`<id>.css`)                          |

Panel, shell and confirmation words are in the common bundle (`src/i18n`); a confirmation from
the shell uses `askConfirm(key, 'common')`. Lab words that every experiment uses (balance,
readings, calculation, viva, results, the generic mistakes) are in `src/i18n/lab/`; each
experiment's translator is `createExpTranslator(ownBundles)`, its own keys over those. The attempt record (`src/storage/attempt.ts`) is
exp26-shaped: give the second experiment its own `readings` type under the same envelope, and
bump `ATTEMPT_SCHEMA` only for a change of meaning.

## 8. Theory intro (every practical has one: D72, D73)

A film of 12 to 20 seconds of story in the practical's own 3D scene (the player adds a short stop
wherever new words appear, D82), before step 1: why the practical works, so
that a student who saw it knows what they will measure and why. Read `exp26/theory/` (heat, one
guess, an equation that rises from its parts) and `exp22/theory/` (rays, two practicals on one
bench) first; they are the reference for look, pace and code.

**Files** in `src/experiments/<id>/theory/`: `story.ts` (times, camera keys, physics and apparatus
as pure functions of `t`), `Stage.tsx` (the practical's own apparatus from `src/apparatus`, posed
from the story), `index.tsx` (labels, guess, the `Theory` object as default export; two practicals
on one bench: `i.ts` and `ii.ts`). Bind it lazily with `theory={…}` in `<Exp>.tsx`. Shared pieces:
`src/apparatus/film.ts` (`flight`, `ramp`, `pulse`), `src/apparatus/FilmSet.tsx` (`FilmSet`,
`FilmItem`, `Flow` arrows and beads, `Beams`), `src/ui/Sym.tsx`, `src/engine/theory.ts` (types).

**The story, in this order:** the thing itself, moving at once → what happens → a guess, with the
tempting wrong answer → the result, and why in four or five words → the relation, each part rising
from the object it describes → the unknown picked out ("අද සොයන්නේ …") → "දැන් ඔබේ වාරය!" while the
apparatus flies to the tray and the camera arrives at the `setup` preset.

**Rules**

1. One idea. Leave out what the practical itself teaches (settings, precautions, error, graphs), unless
   the graph is the idea.
2. The 3D scene does the explaining, with the real apparatus. No charts, no flat pictures, no text
   or symbols in WebGL. Cut parts open, slow time down, make the invisible visible.
3. The symbols and signs of the practical's own notebook, exactly. Glossary terms exactly.
4. The physics is right at every frame: conservation, directions, sizes from one worked example that
   is not the student's hidden value. Heat and charge flow; they are never "stored heat" or "used up
   current". An assumption the relation needs is said on screen in a `note`.
5. Captions: 3 to 6 Sinhala words, natural spoken-style written Sinhala (`docs/LANGUAGE.md`), one at a
   time, near the top of the picture; short tags with a leader line at the objects. 2.6 words a
   second at most. All strings `theory.*` in `si.json` (`_review: true`) and `en.json`.
6. Portrait first (412 × 860): the subject fills the width; look along a long bench, not at its side.
   Give landscape its own framing (`l`) where needed. Nothing but the subject in front of the camera:
   items not in use wait behind the bench and come to the tray at the end.
7. The last frame is the practical's first view exactly: every item in its tray pose, instruments
   at their first readings, lamps and flames off, the same light values as its scene.
8. At most 60 draw calls. Never by colour alone (single line = given out, double line = taken in, …).

**Checks:** `tests/unit/theory.test.ts` finds the new film by itself. `node scripts/theory-film.mjs
<practical id> <dir>` makes a film strip (look at it, and at single frames in full size);
`… <dir> x check` must report 0 faults on all three screens. Then play it once live with
`?debug=1&theory=1`: the guess, Skip, and the handover to step 1.

## 9. Detailed theory (every practical has one: D78)

The intro is for a student who has met the topic; this is for one who has not. It plays in the
intro's own scene, slowly, and waits for the student after every part. It is opened from the home
screen's list, from step 1 and from the results, and never plays by itself.

**Files:** `theory/study.tsx` (two practicals on one bench: `study-i`, `study-ii`) beside the intro,
one line in `src/engine/studies.ts`, the words `study.<part>.<step>` in the bundles. A step names a
stretch of the intro's story time, the intro's labels to show (`tags`) and the relation so far (`eq`,
markup in `src/ui/Eq.tsx`); own labels, another view (`cam`) or more 3D (`Extra`) only where the
intro does not show the idea. Two samples side by side with their heat: `src/apparatus/FilmHeat.tsx`.

**The parts, in this order:** something the student has seen → what happens → each quantity by itself,
shown before it is named → the relation, one term at a time, with the new term marked → our example in
numbers → what the practical measures, and one sentence to remember. Four to seven parts of two to
five steps.

**Rules**

1. One idea a step: at most 26 Sinhala words, in short sentences. Never a symbol that has not been
   shown and named.
2. At least two questions, after the part that answers them, with the tempting wrong answer. The
   reason is given for a right answer too.
3. Say the typical mistake where it is made (the plain average, the forgotten calorimeter, the sign
   of v), and how the practical avoids it.
4. Numbers in the words come from the film's own physics (`vars`), never typed in.
5. The scene must show what the sentence says at that moment: no arrows missing while heat flows, no
   label on something that has gone.

**Checks:** `tests/unit/study.test.ts` (rules) and `studyPhysics.test.ts` (numbers);
`node scripts/study-film.mjs <practical id> <dir>` makes a sheet of all steps (look at it);
`… <dir> x check` must report 0 faults.

## 10. "Still curious?" (exp26 is the example: D94)

**Files:** `curious/index.tsx` (cards, tests, links; `i.tsx` and `ii.tsx` where two practicals share a bench,
with `prefix: 'curious.i'`), found by its place, so there is no list to add it to; `curious/art.tsx`;
`curious/WhatIf.tsx`, which is a `WhatIfDef` for `src/ui/WhatIfShell.tsx`; the tests' physics in
`src/sim/whatIf<NN>.ts` with `tests/unit/whatIf<NN>.test.ts`; the words `curious.*` in the practical's bundle.
The page is `src/ui/CuriousView.tsx`; a practical adds no layout of its own.

**Content**

- The puzzle is something a Sri Lankan student has seen or felt, and the practical's quantity explains it.
  Say so when it is not the only reason.
- Questions first: every answer is shown only when it is asked for.
- `Deep` is one thing to discover inside the app: a pattern, an estimate, a link to another practical.
- The home test is safe without help, needs only things found at home, and says to tell an adult.
- Every number in the texts has a source or a test. Open every link; note who made it. Prefer free pages of
  universities, public bodies and PhET. `watch`, `read` and `deep` together are sorted by depth.
- "Nobody knows yet": search the news of the last two years before writing that something is unknown.

**"What if…?"**

- Four to six tests; each changes **one** thing. The answer is clear of what the instruments can tell apart,
  or clearly "the same". Have at least one where the practical's result (`found`) does not change, and one
  that shows why a step of the procedure is there.
- The numbers come from running the practical's own simulation in `src/sim`, not from a formula written for
  the page. The scene plays the same run.
- The bench borrows the run store, and the stage under it stays what it was (the page opens from the results,
  from the calculation, or with no attempt at all). Where a scene shows something only in one stage, add an
  optional flag to the run store, as `showInside` in exp26; never change the stage.
- Look at it at 412 × 860, 360 × 640 and 760 × 380: what changes must be seen above (beside) the panel.

**Checks:** `tests/unit/curious.test.ts`, `tests/e2e/curious.spec.ts` (every page), `node scripts/check-links.mjs`.
