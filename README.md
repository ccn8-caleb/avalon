# Avalon 
English analyzer built from 例文 Reibun

An in-browser, zero-backend toolkit for **breaking English sentences down**: words,
phrases, what each phrase is doing, verb forms and grammar patterns. It does for
English what [例文 Reibun](https://reibun.concatn8.com/) does for Japanese, with the same
look and shell, and a sister app to [Kanji Nexus](https://kanjinexus.concatn8.com/).
The interface is English by default and switches to Japanese, with every grammar
point explained in both.

Everything runs client-side from static files. There are no accounts and no server.

| Page | Purpose |
| :--- | :--- |
| **Breakdown** (`index.html`) | Paste text. Each sentence is split into phrases (noun, verb, prepositional…) with base forms above inflected words (*written* → write), word-class colours and phrase roles, plus the sentence skeleton, connection threads (what attaches to what), the grammar patterns it uses, and for several sentences a logic-flow chart of the argument (cause → example → conclusion…). Tap anything for the inspector: the verb group step by step (*would* + *have been* + *eaten*), the tense name, irregular forms and dictionary links. `index.html?s=<text>` deep-links a sentence. |
| **Grammar** (`grammar.html`) | The pattern catalog (CEFR A1–C2, plus connectives such as *however* and *therefore*), filterable by level, grammar group and logic function, and searchable, each with an example that opens in Breakdown. `grammar.html#present-perfect` links to one pattern. |
| **Library** (`library.html`) | Sentences you saved, with a translation and note. |

Reading and the ★ word-ordering drill from Reibun are planned, ported to English.

## How the analysis works

`site/js/engine/` is a small pipeline with no DOM dependencies, stage for stage the
English counterpart of Reibun's:

1. **Tokens** (`tokens.js`): [wink-nlp](https://winkjs.org/wink-nlp/) with its English
   web model, running in a Web Worker (`tokenizer.js`, `tokenizer-worker.js`,
   `wink-reader.js`). wink gives sentences, Universal Dependencies tags and lemmas;
   Avalon adds each word's inflection (past, past participle, -ing, plural,
   comparative…) using an irregular-verb table (`lexicon.js`), and corrects a few
   systematic tagging slips.
2. **Phrases** (`phrases.js`): noun, prepositional, verb, adjective and adverb
   phrases, plus linking and relative words. A prepositional phrase keeps its
   preposition the way a Japanese phrase keeps its particle; a verb phrase is the
   whole verb group (*had never seen*, *is going to leave*).
3. **Roles & attachment** (`roles.js`): Japanese marks roles with particles, English
   mostly with word order. So the noun phrase before a verb group is its subject,
   the ones after are objects or complements (*give [me] [a book]*, *call [him]
   [Bob]*), and prepositions give place, time, agent and so on. Clauses are found from
   the word that opens them: relative clauses attach to their noun (even without
   *who* / *that*: *the house [I live in]*), content clauses to the verb of saying or
   thinking, linked clauses (*because*, *if*, *when*) to the main verb. It's a teaching
   heuristic, not a full parser: ambiguous sentences get the most common reading.
4. **Verb groups** (`verbgroup.js`): what is stacked on each verb, left to right
   (modal, perfect, progressive, passive, negation, semi-modals such as *going to*,
   *have to*, *used to*), and the traditional tense name.
5. **Patterns** (`patterns.js`): the matcher. The catalog is in `grammar/a1.js` …
   `grammar/c2.js`, one file per CEFR level. A grammar point is a sequence of token
   tests, a test on verb groups (tenses, modals, voice), or a test on a linked clause
   and its main clause (conditionals, relative clauses, reported speech), with an
   example sentence. There is no single official grammar list per level, so levels
   follow the common ESL syllabuses. `grammar/connectives.js` holds linking words,
   and `grammar/logic.js` tags patterns with their logic function.
6. **Display** (shared, `site/js/c8/breakdown/`): the sentence line, connection
   threads, pattern chips, the paragraph logic chart (`discourse.js`), the Grammar and
   Library pages and the saved-sentence store come from concatn8-modules' `breakdown`
   module. `engine/c8.js` registers this engine with it (`useEngine`); import it before
   anything in `c8/breakdown/`.

### Adding a grammar pattern

Add an entry to the level's file in `site/js/engine/grammar/` with an example sentence
(`ex`); the syntax is described at the top of `patterns.js`. Then run the tests: every
pattern must match its own example, every starter sentence (`site/data/samples.json`)
must still show the patterns in its `focus`, and the `NOT` table guards against
false positives.

```bash
node --test tests/*.test.mjs
```

### Checking that breakdowns are right

Breakdown should never state something false, so the engine has three kinds of tests
besides the per-pattern ones above (`node --test tests/*.test.mjs` runs them all):

- **Gold set** (`tests/gold.json`, `tests/gold.test.mjs`): sentences whose whole
  breakdown a person has checked: every phrase's role and what it attaches to, every
  tense, the pattern chips and the sentence type. Any change to any of those claims
  fails, so an engine change shows exactly which breakdowns it changes. Check each,
  and update the entry if the new breakdown is right. To add a sentence, print its
  current breakdown with `node tests/gold.mjs "Sentence."`, check every line, and add
  it. Where Avalon is still wrong, write the right answer and add a `todo` saying what
  it gets wrong: that test passes while Avalon is wrong and fails once it's fixed, so
  the `todo` gets removed. `note` says why a sentence is there.
- **Consistency checks** (`tests/invariants.test.mjs`): claims that contradict each
  other, checked on every line of `tests/corpus.txt` plus every pattern example,
  sample and gold sentence. Examples: a passive chip with no passive verb, an object
  attached to a noun, two main verbs, a question tense in a statement, a word whose
  offsets don't match the text. These need no expected answers, so any sentence can go
  in the corpus, including odd input (headings, URLs, emoji) that must not break
  anything. The corpus is grouped by difficulty, from everyday sentences to inversion,
  clefts and long formal ones. To look for new problems, write a batch at a level it
  doesn't cover yet, read each breakdown (`node tests/gold.mjs "…"`), fix what's wrong,
  and add the batch to the corpus and the fixed sentences to the gold set.
- **False positives** (the `NOT` table in `tests/engine.test.mjs`): sentences that
  must not show a given chip.

When you fix a wrong breakdown, add the sentence to the gold set (with a `note` on what
used to be wrong), and add any wrong chip to the `NOT` table.

## Browsers

Avalon is written for current browsers. Every change runs the browser tests (`tests/browsers.json`) once on its way through development in Chrome, Edge, Chromium, Firefox and WebKit, at desktop size and as an Android phone and an iPhone, and a deploy only goes out when they pass. Real Safari runs weekly. ✅ means checked on the date shown; ❔ means not checked yet, not that it fails. Real phones are checked by hand (the "Testing in browsers" guide in concatn8-modules).

| Browser | Opens and works | Install | Works offline | Last checked |
| --- | :---: | :---: | :---: | --- |
| Chrome / Edge, desktop | ✅ | ✅ | ✅ | 2026-12-01, automated (Chrome, Edge and Chromium) |
| Firefox, desktop | ✅ | not offered by Firefox | ✅ | 2026-12-01, automated |
| Safari, macOS | ✅ | ❔ | ✅ | 2026-12-01, automated in WebKit, Safari's engine. Real Safari: ❔ until the weekly run |
| Chrome, Android | ✅ | ✅ | ✅ | 2026-12-01, automated on an emulated Pixel 7. A real phone: ❔ |
| Safari, iPhone and iPad | ✅ | ❔ (Add to Home Screen) | ✅ | 2026-12-01, automated on an emulated iPhone 14 (WebKit). A real phone: ❔ |

## Running it

The pages use ES modules and a module Web Worker, so serve them over HTTP:

```bash
python3 -m http.server -d site 8000           # or: docker compose up -d (port 8890)
```

Nothing needs downloading: the language model is vendored in
`site/js/vendor/wink.js` (3.6 MB, about 1 MB compressed). To change its pinned
version, edit and run `tools/wink/bundle.sh` (needs npm).

## Tooling (`tools/avalon`, Go, no dependencies)

```
avalon lint [file]    check site/data/samples.json
```

## Releases

Branches: feature → `development` (checks only) → `master` (deploys `site/` to GitHub
Pages via `.github/workflows/static.yml`). Check what's live with
`curl -s https://avalon.concatn8.com/ | grep app-version`. Every release bumps the
patch number in `site/js/core/version.js` and needs a matching `CHANGELOG.md` entry.

Avalon started as a copy of [ccn8-caleb/reibun](https://github.com/ccn8-caleb/reibun)
and keeps its history; locally, Reibun is the `upstream` remote, so shared fixes (the
page shell, the service worker, the deploy stamp) can be merged across.

## Your data

Saved sentences live in your browser's `localStorage`. Use the **Data** panel to
download or load a `.json` backup, or to erase everything.

## Credits

- Language analysis: [wink-nlp](https://github.com/winkjs/wink-nlp) and
  wink-eng-lite-web-model (MIT, GRAYPE Systems). See `site/js/vendor/wink-LICENSE.txt`.
- Built from [例文 Reibun](https://github.com/ccn8-caleb/reibun).
- Fonts and icons: [Inter](https://rsms.me/inter/) (OFL) and [Lucide](https://lucide.dev) (ISC).
