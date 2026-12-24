# Language style guide

PhysicsGURU has four language settings: **සිංහල + English** (`sien`, the default), **සිංහල**
(`si`), **English** (`en`) and **தமிழ்** (`ta`, placeholder). The evidence behind the default is
in `docs/research/sinhala-english-ui.md`; the decision is D20 in `docs/DECISIONS.md`.

## The mixed mode (`sien`)

Teenagers know app and game words in English from their phones. The lesson does not change
language: A/L physics is examined in Sinhala terminology.

- **English (Latin letters):** navigation and app actions (Home, Settings, Back, Start, Next →,
  Hint, Restart step, Confirm, Check, OK, Cancel, Install, Update, Download), status (Loading…,
  Saved ✓, Ready offline ✓), game words (Results, Score, Stars, XP, Precision badge, Correct!,
  Perfect!, Try again, Question 2/5, Viva) and the settings labels.
- **Sinhala:** everything that teaches or is examined: stage titles and instructions, hints,
  apparatus names and every glossary term, readings and prompts, warnings and errors, mistake
  explanations, graph and calculation text, viva questions and answers, score categories,
  install and data-loss messages (parents read these).

## Rules

1. **Everyday words in English, also inside a sentence** (D80, the owner's rule). What students say
   in English stays English: admin, teacher, student, class, account, username, PIN, code, phone,
   online, offline, results, share, feedback … The list is `src/i18n/everyday.json`; add a word
   there when it is one that a student would say in English. Write the ending apart: `teacher ට`,
   `teacher ගේ`, `class එකට`, `students ලා`. No other English word goes inside a Sinhala sentence,
   except a quoted on-screen button name (`"Check" ඔබන්න`), and never a physics or apparatus word.
   The full Sinhala mode (`si`) keeps the Sinhala words. `tests/unit/sien.test.ts` enforces this.
   **Game words** (streak, bonus, free pass, unlock, XP) are English in the full Sinhala mode too
   (the owner's rule, D87): they have no everyday Sinhala word.
2. **Never transliterate** English into Sinhala letters (no සෙටින්ග්ස්). If a word is not
   everyday English, it stays Sinhala.
3. **Label + sentence** is allowed when a game word introduces a Sinhala explanation: use two
   keys and join them in the component, e.g. `🎯 Precision badge — සත්‍ය අගය …`.
4. **Short.** Labels are 1–4 words. Prefer a symbol plus a word to a sentence: ▶ Start,
   📊 My results, ⚙️ Settings, 💡 Hint, ↺ Restart, ↻ Try again, ⤓ Download, ✓ / ✗. Symbols go in
   the component (they are the same in every language), not in the strings. A symbol never
   replaces the text name: icon-only buttons keep an `aria-label`.
5. **Screen readers.** Spread `enLang(text)` on the element that shows an English label; it adds
   `lang="en"` so a Sinhala voice switches to English. The page itself stays `lang="si"`.
6. **Glossary terms** (`src/i18n/glossary.json`) are always Sinhala, exactly as listed.

## Words for touch, and how the app speaks (D69)

First ask whether the gesture must be named at all: a teacher says "choose the lens", not "tap on
the lens". When it must, one word per action:

| action                                | write                             | not                              |
| ------------------------------------- | --------------------------------- | -------------------------------- |
| pick an object, terminal or option    | තෝරන්න                             | තට්ටු කරන්න (to knock, to pat)      |
| press a named button                  | "Check" ඔබන්න (the name in quotes) | Check තට්ටු කරන්න                   |
| press and hold / let go               | ඔබාගෙන සිටින්න / අතහරින්න              | අල්ලාගෙන සිටින්න / මුදා හරින්න          |
| move a pin, card, lens, graph handle  | ගෙන යන්න                           | ලිස්සන්න (slip and fall), හසුරුව අදින්න |
| touch the jockey to the wire          | ස්පර්ශ කරන්න                         | තට්ටු කරන්න                         |
| turn a knob or screw / set instrument | කරකවන්න / සකසන්න                    | තියුණු කරන්න (sharpen a blade)       |
| raise / lower                         | ඔසවන්න / පහත් කරන්න                  | ඉහළ කරන්න / පහළ කරන්න              |

- The app asks "-නවාද?", never "-න්නද?". "Anyway" is එසේ වුවත්.
- සිටිනවා and ගේ are for people only: a coil or a wall පමා වේ.
- Number, space, unit: 25 mA. "Within 1 %" is "වෙනස 1 % ට අඩුයි".
- In `sien`, English is for app words of a few words only: no sentences, no apparatus names.

`tests/unit/wording.test.ts` fails on the words in the "not" column and on these `sien` rules.

## Adding a string

1. Add the key to `si.json` (master) and `en.json`. Drafted Sinhala gets `"_review": true`.
2. If it is app chrome or a game word, also add the short English label to `sien.json`.
   Everything not in `sien.json` falls back to Sinhala.
3. Run `pnpm test` (key sets, the no-mixing rule and the teaching-key check).
