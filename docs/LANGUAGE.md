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

1. **One script per string.** A string is a short English label or a whole Sinhala sentence.
   Never put an English word inside a Sinhala sentence, except a quoted on-screen button name
   (`"Check" ඔබන්න`). The unit test `tests/unit/sien.test.ts` enforces this.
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

## Adding a string

1. Add the key to `si.json` (master) and `en.json`. Drafted Sinhala gets `"_review": true`.
2. If it is app chrome or a game word, also add the short English label to `sien.json`.
   Everything not in `sien.json` falls back to Sinhala.
3. Run `pnpm test` (key sets, the no-mixing rule and the teaching-key check).
