# Changelog

Versions follow [semver](https://semver.org/). The version lives in
`site/js/core/version.js`; every release needs an entry here (CI checks it). Each
deploy also carries a build id (commit hash), shown next to the version in the app.

**Numbering:** every release bumps the patch number (0.1.1, 0.1.2, …). The minor
number only moves for a milestone called out on purpose.

Avalon is a fork of [例文 Reibun](https://github.com/ccn8-caleb/reibun) at 0.2.7; Reibun's
own history is in its repository and in this repository's git history.

## [0.1.9] — 2026-12-03 — More reliable breakdowns

Breakdown now gets a number of common sentences right that it used to explain wrongly, and every engine change is checked against hand-checked breakdowns, so a fix in one place can't quietly break another.

### Fixed

- **Tenses:** *I have had enough* is the present perfect (was present simple), *He got fired* and *got lost* are get-passives, and *Paper is used to make books* is a passive, not the *used to* past habit.
- **I'm:** now read as *I* + *am*. It was treated as a noun, which broke the rest of the sentence (*I'm looking forward to seeing you*, *I'm not sure what to do*).
- **be used to / adjective + preposition:** *I'm used to the noise*, *afraid of dogs*, *good at maths*, *happy to help*, *too tired to walk*: the phrase after the adjective is shown as completing it (a new role, *Completes adjective*), not as a place, direction or passive.
- **Clauses:** *Had I known, I would have stayed* is a condition, not something known. In *What she said surprised everyone*, the what-clause is the subject. *This is the best film I have ever seen* shows its relative clause. *Whatever happens, …* is a concession. *Take whatever you want* is no longer an indirect question.
- **Subjects and times:** *Time flies* and *Last week was busy* have their subjects. *By next year* is a time, not a means. *more time* is an object. *a holiday* after *is* is a complement. *tomorrow* is a time and *here* / *there* a place.
- **Chips that shouldn't have appeared:** *do-questions* on *Never have I… / Rarely do we…*, *therefore* on *, so*, *to-purpose* on *went to bed*, *think-that* on *know where…*, *verb-to* after adjectives and on *know what to do*, *no matter* on *Whoever wins gets a prize*.
- **I had my hair cut** shows *have something done*, and *There are two cats sleeping* is no longer read as a question.
- **Inversion:** *Little did they know…*, *No sooner had we sat down than…*, *Not only is he rich…*, *So tired was she that…*, *Such was his anger that…*, *Were it not for…* and *Had it not been for…* find their subject and verb. *What would you do if…?* keeps its *would* (and shows the second conditional).
- **Clefts and result clauses:** in *It was John who…* and *It was not until midnight that…* the clause puts the part before it in focus; it no longer claims to describe it (no *relative clause* chip). The result clause in *so … that* and *such … that* is linked as a result, not shown as something said. In *It is a pity that he left*, the that-clause is the real subject.
- **Clauses:** *I don't know if he's coming* and *Ask her if she wants tea* are questions being asked, not conditions. *I wonder whether…* is read at all (*whether* was taken as a preposition). *the fact that he lied* says what the fact is. *Whoever finds the key will get a reward* and *What surprised me most was…* have the right subject. *the woman whose car was stolen* is a relative clause.
- **Subjects across commas:** *The government, which had promised to cut taxes, announced…*, *The book, written in 1920 and translated…, remains…* and *My brother, a doctor, works…* keep their subject.
- **Verbs that share a helper:** in *has washed and dried*, *will sing and dance* and *can either stay or come*, the second verb shares the first's tense; *Sit down and listen* is two imperatives. *to have been written*, *having been warned*, *not to go* and *might as well* are each one verb group.
- **Tagging slips fixed at the source:** *How much does this cost?*, *Does that work?*, *That song is great*, *I know that dogs bark*, *Both my parents work…*, *I'd like…*, *your help*, *speak French*, *near here*, *raced past the barn*, *went out to play*, *asked for help*, *gonna*, *Have a seat*, *If it rains, bring an umbrella*.
- **Roles:** *looking for someone*, *listen to music* and *depends on the weather* show the phrase completing the verb, not a purpose, direction or place. *in common*, *at least*, *on purpose* and *under no circumstances* aren't places. *But for your help* shows a new role, *Condition*. *a present* is a thing, not a time.
- **More chips that shouldn't have appeared:** *although* on *as though*, *therefore* on *So tired was she…*, *contact clause* on *whose*, *think-that* on *know which bus…*, *to-purpose* on *decided not to go* and *is believed to have…*, *participle clause* on *go swimming*, *zero/first conditional* on *I don't know if…*, *may/might* on *might as well*, *should* on *Should you need help*, *comparative* on *No sooner*.

### Added

- **Checks for wrong breakdowns:** a gold set of 119 sentences whose breakdowns have been checked line by line (4 of them known problems, recorded with the right answer), and consistency checks that run over a corpus of about 280 sentences, from everyday ones to inversion, clefts and long formal sentences, plus odd input (README: "Checking that breakdowns are right").

## [0.1.8] — 2026-12-01 — Main features tested offline

Nothing changes on screen. The browser tests' offline check now uses Breakdown once online, then again with the network off, so it checks that the main features work offline and not only that the pages open. The Firefox warning about the language model seen while testing offline turned out to come from leaving the page while the model was still loading; with the page left to finish, Breakdown works offline in Firefox, and the tests now check that in every browser. Takes concatn8-modules 0.1.9's copy of the tests.

## [0.1.7] — 2026-12-01 — Deploy after a tested release

Nothing changes on screen. 0.1.6 reached master but didn't deploy: when the browser tests were skipped because development had already passed the same code, GitHub skipped the deploy job too. The deploy job now runs whenever the build succeeds. This release deploys 0.1.6's changes.

## [0.1.6] — 2026-12-01 — Browser tests once per change

Nothing changes on screen. The browser tests now run once per change instead of on every pull request and push, which roughly halves their CI minutes: on every push to development, and on master only for code that hasn't already passed them on development, so every release is still tested before it deploys. Pull requests skip them. Takes concatn8-modules 0.1.7's copy of the tests.

## [0.1.5] — 2026-12-01 — Browser tests

Nothing changes on screen. Every push and pull request now checks Avalon in Chromium, Chrome, Edge, Firefox and WebKit (the engine in Safari), at desktop size and as an Android phone and an iPhone, and a deploy only goes out when they pass. Real Safari runs once a week on macOS.

### Added

- The concatn8 browser tests (concatn8-modules 0.1.6's `browsers` module), copied into
  `tests/c8/browsers/`, with Avalon's pages and steps in `tests/browsers.json`. They
  cover all three pages: a sentence is broken down with pattern chips and the grammar catalog loads, and the language switch. Every page must also open offline after one visit, and the manifest must meet the install rules.
- A `browsers` job in the deploy workflow, which the build needs, and a weekly
  `safari.yml` for real Safari.

### Changed

- `tools/check-copy.sh` refreshed from concatn8-modules 0.1.6: it ignores the browser
  tests' installed `node_modules`. CI checks `tests/c8` too.

## [0.1.4] — 2026-12-01 — Shared app shell and breakdown

Nothing changes on screen. The header, tab bar, Data panel and offline support now use the shared concatn8 app shell, and Breakdown's display, Grammar and Library use the breakdown module shared with Reibun.

### Changed

- The page shell (`site/js/core/hub.js`: nav, tab bar, ⋯ sheet, Data panel frame,
  version footer and update notice) now comes from concatn8-modules 0.1.4's `shell`
  module, copied into `site/js/c8/shell/`. The pages, version and credits moved to
  `shell` in `site/js/c8/config.js`; `hub.js` keeps Avalon's backup, restore and erase
  blocks and loads the store.
- `site/sw.js` uses the shared service worker (concatn8-modules 0.1.4's `sw` module, `js/c8/sw/core.js`) and only
  names Avalon's cache.
- The phone tab bar's label for screen readers said "Kanji Nexus"; it now says "Avalon".
- Breakdown's display (sentence line, skeleton, chips, connection threads, logic chart),
  the Grammar and Library pages, saved sentences and their styles now come from
  concatn8-modules 0.1.5's `breakdown` module, shared with Reibun. `site/js/engine/c8.js`
  registers Avalon's engine with it; `config.breakdown` keeps the library's `text` and
  `tr` fields, so saved sentences and backups load as before. `engine/discourse.js`,
  `engine/threads.js` and `core/store.js` are gone, and `css/app.css` keeps only the
  CEFR level colours and Avalon's own sections.

## [0.1.3] — 2026-12-01 — Family theme

Avalon now has its own accent colour, violet (`#7c3aed`), taken from its icon in the app picker: buttons, the active tab, links, focus rings and selections use it. A thin stripe in the icon's gradient runs under the header, and the page background has a faint violet tint. Everything else stays the same, and matches the other concatn8 apps.

### Changed

- The theme now comes from concatn8-modules 0.1.1 (`site/js/c8/theme/`: `tokens.css`,
  `base.css` and the Inter font) instead of the app's own `css/base.css` and `fonts/`.
- `css/brand.css` holds Avalon's colours in that theme.
- Selection and focus tints in `css/app.css` follow the accent instead of a fixed blue.
- `tools/check-copy.sh` refreshed from concatn8-modules 0.1.1, so stray CSS and font
  files in the copy are caught too.

## [0.1.2] — 2026-12-01 — Shared web core

### Changed

- **Shared code:** language and theme preferences, the install prompt and service worker,
  toasts and dialogs, icons and small helpers now come from concatn8-modules (web-core
  0.1.0, copied into `site/js/c8/`), the same code Reibun uses, instead of Avalon's own
  copies. Nothing changes on screen, and your language and theme choices carry over.

### Build

- Deploys are stamped by `bh static stamp` from build-helpers 0.1.2 instead of this
  repository's own `tools/stamp-deploy.sh`, which is gone. The deployed files are the same.

## [0.1.1] — 2026-11-29 — concatn8 app picker

### Added

- **App picker:** behind the concatn8 badge (C+8) in the header, a menu of every
  concatn8 app (Avalon, Reibun, Kanji Nexus, Shaberi) with its emblem and a one-line
  description, the current one marked, and a link to concatn8.com. It replaces the
  Reibun and Kanji Nexus header buttons, stays in the header on phones, and works with
  the keyboard. It's loaded from concatn8.com, so changes reach all four apps without
  releasing them; the bundled copy (`site/js/core/concatn8-apps.js`) shows at once and
  covers being offline, and the service worker keeps the last hosted copy for
  installed apps.

## [0.1.0] — 2026-11-28 — English analyzer

The first Avalon release: Reibun's sentence breakdown, rebuilt for English.

### Added

- **Language model:** [wink-nlp](https://winkjs.org/wink-nlp/) with its English web
  model (MIT), vendored as one ES module (`site/js/vendor/wink.js`, about 1 MB
  compressed) and run in a module Web Worker. It replaces kuromoji and its 18 MB
  dictionary. `tools/wink/bundle.sh` rebuilds the bundle from pinned versions.
- **Engine** (`site/js/engine/`), the English counterpart of each Reibun stage:
  - `tokens.js`: words with lemma, part of speech and inflection (past, past
    participle, -ing, 3rd-person -s, plural, comparative…), plus fixes for the
    tagger's systematic slips (He's been → has; Swimming is…; gonna).
  - `phrases.js`: noun, prepositional, verb, adjective and adverb phrases, plus
    linking and relative words. Prepositional phrases carry their preposition the
    way a Japanese phrase carries its particle.
  - `roles.js`: subject, object, indirect object, complement, place, time, agent…
    from word order and prepositions, and clause structure: relative clauses
    (including ones without who/that), content clauses (I think [he left]), linked
    clauses (because, if, when…), questions with inverted helpers, imperatives,
    there is, coordination, infinitives and -ing forms.
  - `verbgroup.js` (replaces conjugation chains): the stack on each verb, read left
    to right (modal, perfect, progressive, passive, negation, semi-modals such as
    going to, have to, used to), the traditional tense name, and the principal parts
    of irregular verbs.
  - Grammar catalog in CEFR levels A1–C2 (`grammar/a1.js` … `c2.js`), with
    connectives (however, therefore…) tagged by logic function. Patterns can now test
    a verb group (`vg:`) or a linked clause with its main clause (`clause:`), which is
    how tenses, conditionals, relative clauses and reported speech are matched.
- **Breakdown:** base forms shown above inflected words (written → write), the way
  Reibun shows furigana. The inspector shows the verb group step by step, with the
  tense name, and links to Cambridge, Wiktionary and Weblio 英和.
- Sentence types (statement, question, imperative, exclamation) replace
  polite/plain.
- Starter sentences in English with Japanese translations.
- **Emblem,** part of a shared look across the concatn8 language tools: the sword in
  the stone, with an engraved inscription and a gold hilt, on a royal-purple tile.
  `icon.svg` is the detailed version (app icons); `favicon.svg` is a simplified cut for
  the browser tab and the header badge. PNG icons regenerated.

### Changed

- English is the default interface language; 日本語 is still one tap away.
- Library entries are `{ text, tr, note }` (sentence, translation, note), and
  backups are marked `"app": "avalon"`.

### Removed (for now)

- Reading, ★ Drill and the Tatoeba sentence bank. They come back in later releases,
  ported to English.
- JMdict lookups (the inspector links out instead).
