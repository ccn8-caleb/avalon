# Avalon — notes for agents

English sentence analyzer, forked from 例文 Reibun (`../../japanese-tools/reibun`,
GitHub ccn8-caleb/reibun). Static, no-build app (vanilla ES modules in `site/`).
`site/js/c8/` is a copy of a ccn8-caleb/concatn8-modules release (web-core: util, pwa,
prefs, ui, icons; theme: the shared CSS and font; shell: the page shell `hub.js`; sw: the
service worker core; breakdown: the display, threads, logic chart, Grammar and Library
pages and saved sentences, shared with Reibun, with the engine registered in
`site/js/engine/c8.js`). **Never edit it here**: change the module there, release it, and copy
it in with that repository's `tools/vendor.sh site/js/c8`; CI fails on an edited copy
(`tools/check-copy.sh`). `site/js/c8/config.js` is Avalon's own settings for them (including the nav's pages and
the credits under the version), and
`site/css/brand.css` its colours in the family theme (accent and header stripe; see the
theme reference in concatn8-modules). Avalon-only styles go in `site/css/app.css`.
`site/js/core/hub.js` holds only Avalon's Data panel blocks and the store, and `site/sw.js`
only Avalon's cache name. The rest of `site/js/core/` came from Kanji Nexus via Reibun:
when changing it, check whether the same change belongs in Reibun and Kanji Nexus too.

Also follow the AI build rules in the private repository `ccn8-caleb/org-philosophy`
(`ai-build-rules.md`); its `docs/project-conventions.md` holds the branch, version and
changelog conventions this repository shares with the other concatn8 projects. If this
session can't read that repository, say so before starting.

- Git: `origin` is ccn8-caleb/avalon (a standalone repo that keeps Reibun's history), `upstream` is Reibun (push disabled).
  Never push Avalon work to Reibun.
- Engine (`site/js/engine/`) is pure and tested under Node with the real language model
  (the vendored `site/js/vendor/wink.js`): `node --test tests/*.test.mjs`. No downloads.
- Pipeline: `tokens.js` (normalise + tagger fixes) → `phrases.js` (chunks) →
  `roles.js` (roles, attachment, clauses; calls `verbgroup.js`) → `patterns.js`.
  wink-nlp gives coarse UD tags and lemmas only; verb forms come from `lexicon.js`
  (irregular verbs) and context. When the tagger is systematically wrong, fix it in
  `fixTags()` in `tokens.js` rather than working around it downstream.
- Grammar catalog: `site/js/engine/grammar/a1.js` … `c2.js` (CEFR). Every pattern needs
  an `ex` sentence that matches it. Prefer `vg:` (verb-group test) for tenses, modals and
  voice, and `clause:` for conditionals, relative clauses and reported speech; use token
  steps for fixed phrases. Mark a pattern `generic` when a longer one contains it,
  `quiet` when it's too basic for Breakdown's chips. Logic functions live in
  `grammar/logic.js`; connectives carry theirs inline and use `initial`.
  After changes, run unrelated sentences through the analyzer and look for false
  positives, not just the examples (tests/engine.test.mjs has a `NOT` table for these).
- Breakdown must not state false things. `tests/gold.json` holds hand-checked
  breakdowns (`node tests/gold.mjs "…"` prints one to start from; check every line,
  never paste output unchecked) and `tests/invariants.test.mjs` checks every sentence
  in `tests/corpus.txt` for self-contradicting claims. When a gold entry fails after an
  engine change, decide which breakdown is right before updating it. A known error
  gets the right answer plus `todo`, not the wrong answer. README "Checking that
  breakdowns are right" has the details.
- Tooling is Go (`tools/avalon`), stdlib only. Run `gofmt` and `go vet`. Exception:
  `tools/wink/bundle.sh` uses npm + esbuild to rebuild the vendored model.
- Deploy: CI stamps the site with `bh static stamp` and checks the changelog with
  `bh static version-check` (ccn8-caleb/build-helpers; `BH_VERSION` in the workflow pins
  the release). To try a stamp locally, run it on a copy of `site/`, never the working tree.
- Browser tests: `tests/c8/browsers/` is a copied concatn8-modules release (never edit
  it; refresh it with that repository's `tools/vendor.sh tests/c8`), and
  `tests/browsers.json` lists the pages, a `ready` selector for each and the steps that
  exercise them. CI's `browsers` job runs them, once per change (every push to
  development; on master only for code development hasn't already passed), in Chromium, Chrome, Edge, Firefox and
  WebKit on a stamped copy, and the build needs it. When a page or its main action
  changes, update its steps in the same change. How to run them locally and what to do
  when one browser fails: the "Testing in browsers" guide in concatn8-modules.
- Versioning: patch bump per release (0.1.1, 0.1.2, …) in `site/js/core/version.js`
  plus a `## [x.y.z]` entry in CHANGELOG.md (CI enforces). Minor bumps only when the
  user calls a milestone.
- Branches: feature → `development` (checks only) → `master` (deploys).
- `site/js/core/concatn8-apps.js` (the concatn8 app picker: app list, emblems, badge,
  menu and its styles) is a bundled fallback. The copy that counts is hosted on
  concatn8.com (portfolio repo, `static/shared/concatn8-apps.js`) and loaded at runtime,
  so picker changes go there (bump `C8_REVISION`), not here. Refresh this copy from it
  at releases. Bump `C8_PICKER_API` only for changes to how apps call it.
