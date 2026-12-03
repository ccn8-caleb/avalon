// Grammar-pattern catalog and matcher. The catalog lives in grammar/a1.js … c2.js,
// one file per CEFR level (helpers in grammar/common.js).
//
// A pattern is either a sequence of token tests, or a test on verb groups:
//
//   steps: [ … ]  each step is an object whose keys test token fields; values are a
//                 string, a list of strings, or a RegExp:
//       { s: lower-case surface, b: lemma, pos: UD tag, kind, form }
//       { text: [strings] }  a run of tokens spelling one of the strings, case-
//                            insensitive (T('as soon as'))
//       { gap: n }  skip up to n tokens (not only … but also: [not, only, GAP(8), but, also]);
//                   { gap: n, stop: /^,$/ } also stops at tokens spelled like stop
//       opt: true   the step may be skipped
//       alt: [[steps], [steps]]  either sequence
//       not: {…}    the token must not also match this; `{ not }` alone is a lookahead
//       { ahead: {…} }  lookahead: the next token must match this (not consumed)
//   vg: (g, c) => bool   matches every verb group (verbgroup.js; c is its chunk) for
//                     which it returns true, e.g. the present perfect:
//                     (g) => g.time === 'present' && g.perfect && !g.progressive
//   clause: (c, main, chunks) => bool   a linked clause (role clause, quote, modifier…)
//                     together with the chunk it attaches to; the match spans both,
//                     including the word that opens the clause (if, who, that…).
//                     Conditionals, relative clauses and reported speech use this.
//
// Pattern options: statement: true — not in questions (Had I known… vs Had you known?);
// question: true — only in questions.
//
// Pattern options: before: {…} — the token just before the match must match this
// (before: { not: {…} } also matches at the start of the sentence);
// initial: true — only at the start of a sentence or clause (after , ; : or nothing);
// start: true — only at the very start of the sentence.
//
// `ex` is an example sentence: shown on the Grammar page and used by the tests
// (every pattern must match its own example).
//
// Patterns marked `generic` are hidden when a longer pattern already covers the same
// tokens. Patterns marked `quiet` (present simple, plurals…) are found and listed in
// the catalog, but left out of a sentence's pattern chips.
//
// Levels follow the CEFR (A1 … C2). There is no single official grammar list per
// level; these follow the common ESL syllabuses, which mostly agree.
//
// To add a grammar point: add an entry with an example to the level's file and run
// `node --test tests/`.

import A1 from './grammar/a1.js';
import A2 from './grammar/a2.js';
import B1 from './grammar/b1.js';
import B2 from './grammar/b2.js';
import C1 from './grammar/c1.js';
import C2 from './grammar/c2.js';
import CONNECTIVES from './grammar/connectives.js';
import { LOGIC, LOGIC_OF_PATTERN } from './grammar/logic.js';

export const PATTERNS = [...A1, ...A2, ...B1, ...B2, ...C1, ...C2, ...CONNECTIVES];
export { LOGIC };
export const LOGIC_BY_ID = new Map(LOGIC.map((l) => [l.id, l]));

export const GROUPS = [
  { id: 'tenses', ja: '時制', en: 'Tenses' },
  { id: 'future', ja: '未来の表現', en: 'Talking about the future' },
  { id: 'modals', ja: '法助動詞', en: 'Modal verbs' },
  { id: 'voice', ja: '受動態・使役', en: 'Passive & causative' },
  { id: 'conditionals', ja: '条件文・仮定法', en: 'Conditionals & wishes' },
  { id: 'verbs', ja: '動詞の型（不定詞・動名詞）', en: 'Verb patterns (to / -ing)' },
  { id: 'questions', ja: '疑問文・否定文', en: 'Questions & negatives' },
  { id: 'nouns', ja: '名詞・冠詞・数量', en: 'Nouns, articles & quantity' },
  { id: 'comparison', ja: '比較', en: 'Comparison' },
  { id: 'clauses', ja: '関係詞・名詞節', en: 'Relative & noun clauses' },
  { id: 'linking', ja: '接続・従属節', en: 'Linking clauses' },
  { id: 'reported', ja: '話法', en: 'Reported speech' },
  { id: 'emphasis', ja: '強調・倒置・分裂文', en: 'Emphasis, inversion & clefts' },
  { id: 'phrases', ja: '定型表現', en: 'Set phrases' },
  { id: 'connectives', ja: 'つなぎの言葉', en: 'Connectives (linking words)' },
];

export const PATTERN_BY_ID = new Map(PATTERNS.map((p) => [p.id, p]));
const hasGap = (steps) => steps.some((st) => 'gap' in st || (st.alt && st.alt.some(hasGap)));
const HAS_GAP = new Set(PATTERNS.filter((p) => p.steps && hasGap(p.steps)).map((p) => p.id));
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'extra'];
// Display names for levels that aren't CEFR levels.
export const LEVEL_NAMES = { extra: { ja: 'つなぎ語', en: 'Linking' } };

// Tag patterns with their logic function (connectives carry theirs already).
for (const [logic, ids] of Object.entries(LOGIC_OF_PATTERN)) {
  for (const id of ids) {
    const p = PATTERN_BY_ID.get(id);
    if (p) p.logic = logic;
  }
}

function test(value, want) {
  if (want instanceof RegExp) return want.test(value ?? '');
  if (Array.isArray(want)) return want.includes(value);
  return value === want;
}

const FIELDS = { s: 'lower', b: 'base', pos: 'pos', kind: 'kind', form: 'form' };

function tokenMatches(tok, step) {
  if (!tok) return false;
  for (const [key, field] of Object.entries(FIELDS)) {
    if (key in step && !test(tok[field], step[key])) return false;
  }
  if (step.not && tokenMatches(tok, step.not)) return false;
  return true;
}

const GAP_STOP = /^[.!?;]$/;
const CLAUSE_START = /^[,;:—–(“"]$/;

// End indices of the token runs starting at i that spell one of `texts` (words
// separated by single spaces; contractions written as they appear: "can't").
function textEnds(tokens, i, texts) {
  const ends = [];
  for (const want of texts) {
    let got = '';
    let j = i;
    while (j < tokens.length && got.length < want.length) {
      got += (j > i && tokens[j].space ? ' ' : '') + tokens[j].lower;
      j++;
      if (!want.startsWith(got)) break;
    }
    if (got === want && j > i) ends.push(j);
  }
  return ends;
}

// Returns the end index (exclusive) of a match starting at i, or -1.
function matchSteps(tokens, i, steps) {
  if (!steps.length) return i;
  const [step, ...rest] = steps;
  if (step.alt) {
    for (const seq of step.alt) {
      const end = matchSteps(tokens, i, [...seq, ...rest]);
      if (end >= 0) return end;
    }
    return -1;
  }
  if (Object.keys(step).length === 1 && step.not) {
    return tokenMatches(tokens[i], step.not) ? -1 : matchSteps(tokens, i, rest);
  }
  if (step.ahead) return tokenMatches(tokens[i], step.ahead) ? matchSteps(tokens, i, rest) : -1;
  if ('gap' in step) {
    for (let k = 0; k <= step.gap && i + k <= tokens.length; k++) {
      if (k > 0 && (GAP_STOP.test(tokens[i + k - 1].surface) || step.stop?.test(tokens[i + k - 1].surface))) break;
      const end = matchSteps(tokens, i + k, rest);
      if (end >= 0) return end;
    }
    return -1;
  }
  if (step.text) {
    for (const j of textEnds(tokens, i, step.text)) {
      const end = matchSteps(tokens, j, rest);
      if (end >= 0) return end;
    }
  } else if (tokenMatches(tokens[i], step)) {
    const end = matchSteps(tokens, i + 1, rest);
    if (end >= 0) return end;
  }
  return step.opt ? matchSteps(tokens, i, rest) : -1;
}

// Token span of a chunk (without punctuation); a verb group's span includes a helper
// fronted in a question (Did you see → did … see).
function chunkSpan(c, chunks) {
  const words = c.tokens.filter((t) => t.kind !== 'symbol' && !t.stranded);
  const front = chunks.find((x) => x.fronted && x.dep === c.id);
  return { start: front ? front.tokens[0].i : words[0].i, end: words[words.length - 1].i + 1 };
}

// A linked clause from its opening word to its verb group, joined with the chunk it
// attaches to.
function clauseSpan(c, main, chunks) {
  const opener = chunks.filter((x) => x.dep === c.id && ['subordinator', 'relative', 'question'].includes(x.role) && x.id < c.id).map((x) => x.id);
  const from = Math.min(c.id, main.id, ...opener);
  const to = Math.max(c.id, main.id);
  const a = chunkSpan(chunks[from], chunks);
  const b = chunkSpan(chunks[to], chunks);
  return { start: Math.min(a.start, b.start), end: Math.max(a.end, b.end) };
}

// All pattern matches: [{ id, start, end }] (token indices).
export function findPatterns(tokens, chunks = []) {
  const found = [];
  const question = tokens.some((t) => t.surface === '?');
  for (const p of PATTERNS) {
    if ((p.statement && question) || (p.question && !question)) continue;
    if (p.vg) {
      for (const c of chunks) if (c.vg && !c.fronted && p.vg(c.vg, c)) found.push({ id: p.id, ...chunkSpan(c, chunks) });
      continue;
    }
    if (p.clause) {
      for (const c of chunks) {
        const main = chunks[c.dep];
        if (c.type === 'VP' && main && !c.fronted && p.clause(c, main, chunks)) found.push({ id: p.id, ...clauseSpan(c, main, chunks) });
      }
      continue;
    }
    for (let i = 0; i < tokens.length; i++) {
      // (a before that only says what mustn't come first also holds at the very start)
      if (p.before && !(tokens[i - 1] ? tokenMatches(tokens[i - 1], p.before) : Object.keys(p.before).every((key) => key === 'not'))) continue;
      if (p.initial && i > 0 && !CLAUSE_START.test(tokens[i - 1].surface)) continue;
      if (p.start && tokens.slice(0, i).some((t) => t.kind !== 'symbol')) continue;
      const end = matchSteps(tokens, i, p.steps);
      if (end > i) {
        found.push({ id: p.id, start: i, end });
        i = end - 1;
      }
    }
  }
  const kept = found.filter((m) => {
    if (!PATTERN_BY_ID.get(m.id).generic) return true;
    return !found.some((o) => o !== m && !HAS_GAP.has(o.id) && !PATTERN_BY_ID.get(o.id).quiet && o.start <= m.start && o.end >= m.end && o.end - o.start > m.end - m.start);
  });
  return kept.sort((a, b) => a.start - b.start || b.end - a.end);
}

// Matches worth listing for a sentence (quiet ones left out).
export const visiblePatterns = (matches) => matches.filter((m) => !PATTERN_BY_ID.get(m.id).quiet);
