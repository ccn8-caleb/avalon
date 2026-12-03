// Consistency checks: claims a breakdown must never make, whatever the sentence. They
// need no expected answers, so they run over many sentences: every line of
// tests/corpus.txt, every pattern's example, every sample and every gold sentence.
//
// A failure means Breakdown would show something that contradicts itself (a passive
// chip with no passive verb, an object attached to a noun…), so at least one of the
// claims is false. Fix the engine; don't loosen a check to make a sentence pass.
//
//   node --test tests/invariants.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readText } from './wink-node.mjs';
import { analyzeText } from '../site/js/engine/analyze.js';
import { PATTERNS, PATTERN_BY_ID, visiblePatterns } from '../site/js/engine/patterns.js';
import { ROLES } from '../site/js/engine/roles.js';
import { tenseName } from '../site/js/engine/verbgroup.js';

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const corpus = read('corpus.txt').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const samples = JSON.parse(read('../site/data/samples.json')).map((s) => s.en);
const gold = JSON.parse(read('gold.json')).map((g) => g.text);
const TEXTS = [...new Set([...corpus, ...PATTERNS.map((p) => p.ex), ...samples, ...gold])];

const en = (ja, e) => e;
const bare = (c) => c.text.replace(/[.,!?;:"”]+$/, '');

// Chips that only make sense with a matching verb group, clause or role somewhere in
// the sentence. Each entry names real pattern ids (checked below).
const NEEDS = [
  {
    ids: ['passive-present', 'passive-past', 'passive-perfect', 'passive-modal', 'passive-infinitive'],
    what: 'a passive verb group',
    ok: (s) => s.chunks.some((c) => c.vg?.passive),
  },
  {
    ids: ['present-perfect', 'past-perfect', 'future-perfect', 'present-perfect-continuous', 'past-perfect-continuous', 'future-perfect-continuous', 'modal-perfect', 'should-have'],
    what: 'a perfect verb group',
    ok: (s) => s.chunks.some((c) => c.vg?.perfect),
  },
  {
    ids: ['present-continuous', 'past-continuous', 'future-continuous'],
    what: 'a continuous verb group',
    ok: (s) => s.chunks.some((c) => c.vg?.progressive),
  },
  {
    ids: ['do-questions'],
    what: 'a question',
    ok: (s) => s.type === 'question' || s.chunks[0]?.fronted,
  },
  {
    ids: ['zero-conditional', 'first-conditional', 'second-conditional', 'third-conditional', 'mixed-conditional'],
    what: 'an if-clause (or an inverted one)',
    ok: (s) => s.chunks.some((c) => c.role === 'clause' && ['if', 'unless', 'even if', 'only if', 'as long as', 'provided that', 'in case'].includes(c.roleInfo.connector)),
  },
  {
    ids: ['think-that', 'reported-speech', 'embedded-question'],
    what: 'a content clause',
    ok: (s) => s.chunks.some((c) => c.role === 'quote'),
  },
  {
    ids: ['relative-clause', 'contact-clause', 'non-defining-relative', 'relative-where'],
    what: 'a clause describing a noun',
    ok: (s) => s.chunks.some((c) => c.role === 'modifier' && c.roleInfo.clause),
  },
  {
    ids: ['imperative'],
    what: 'an imperative verb group',
    ok: (s) => s.chunks.some((c) => c.vg?.imperative),
  },
  {
    ids: ['to-purpose', 'verb-to'],
    what: 'a to-infinitive',
    ok: (s) => s.chunks.some((c) => c.vg?.nonFinite === 'infinitive'),
  },
];

// Roles that attach to a particular kind of phrase.
const ATTACHES = {
  subject: (d) => d.type === 'VP',
  expletive: (d) => d.type === 'VP',
  object: (d) => d.type === 'VP',
  indirect: (d) => d.type === 'VP',
  complement: (d) => d.type === 'VP',
  agent: (d) => d.type === 'VP' && d.vg?.passive,
  aux: (d) => d.type === 'VP',
  verbcomp: (d) => d.type === 'VP',
  adjcomp: (d) => d.type === 'ADJP',
  quote: (d) => d.type === 'VP' || d.type === 'ADJP',
};

function problems(s) {
  const out = [];
  const say = (msg) => out.push(msg);
  const { chunks } = s;

  // Offsets: every token is where it says it is.
  for (const t of s.tokens) if (s.text.slice(t.start, t.end) !== t.surface) say(`token "${t.surface}" is not at ${t.start}–${t.end}`);

  // Every phrase has a known role and a real attachment, and the attachments form a tree.
  chunks.forEach((c, k) => {
    if (!ROLES[c.role]) say(`"${bare(c)}" has no known role (${c.role})`);
    if (c.dep === k || c.dep < -1 || c.dep >= chunks.length) say(`"${bare(c)}" attaches to ${c.dep}`);
    const seen = new Set();
    for (let j = k; j >= 0; j = chunks[j].dep) {
      if (seen.has(j)) {
        say(`"${bare(c)}" is in an attachment loop`);
        break;
      }
      seen.add(j);
    }
    const d = chunks[c.dep];
    if (d && ATTACHES[c.role] && !ATTACHES[c.role](d)) say(`${c.role} "${bare(c)}" attaches to ${d.type} "${bare(d)}"`);
    if (c.role === 'expletive' && !['there', 'it'].includes(c.tokens[c.head].lower)) say(`"${bare(c)}" is a dummy subject`);
    if (c.role === 'aux' && !c.fronted) say(`"${bare(c)}" is a fronted helper but wasn't read as one`);
    if (c.role === 'predicate' && c.dep !== -1) say(`predicate "${bare(c)}" attaches to something`);
  });

  // One main predicate (none only when there's no verb at all).
  const preds = chunks.filter((c) => c.role === 'predicate');
  if (preds.length > 1) say(`${preds.length} main predicates: ${preds.map(bare).join(', ')}`);
  if (!preds.length && chunks.some((c) => c.vg?.finite)) say('a finite verb but no main predicate');

  // Verb groups: a name for every one, and the tense agrees with the words.
  for (const c of chunks) {
    const g = c.vg;
    if (!g) continue;
    if (c.fronted) say(`fronted helper "${bare(c)}" still has its own verb group`);
    if (!tenseName(g, en)) say(`"${bare(c)}" has no tense name`);
    if (g.perfect && !g.steps.some((x) => x.key === 'perfect')) say(`"${bare(c)}" is perfect without have`);
    if (g.passive && !g.steps.some((x) => ['passive', 'getPassive'].includes(x.key))) say(`"${bare(c)}" is passive without be / get`);
    if (g.finite !== !g.nonFinite) say(`"${bare(c)}" is both finite and non-finite`);
    if (g.question && s.type !== 'question' && !chunks[0]?.fronted) say(`"${bare(c)}" is a question in a ${s.type}`);
  }

  // Sentence type agrees with its punctuation and its verb.
  const end = s.text.trim().replace(/["”’')\]]+$/, '').slice(-1);
  if ((s.type === 'question') !== (end === '?')) say(`type ${s.type} but the sentence ends with "${end}"`);
  const root = preds[0];
  if (s.type === 'imperative') {
    if (!root?.vg?.imperative) say('imperative sentence without an imperative verb');
    if (chunks.some((c) => c.role === 'subject' && c.dep === root?.id)) say('imperative with a subject');
  }

  // Chips agree with the analysis.
  const chips = visiblePatterns(s.patterns).map((p) => p.id);
  for (const id of chips) if (!PATTERN_BY_ID.has(id)) say(`unknown chip ${id}`);
  for (const need of NEEDS) for (const id of need.ids) if (chips.includes(id) && !need.ok(s)) say(`chip ${id} without ${need.what}`);
  return out;
}

test('the checks name real patterns and roles', () => {
  for (const need of NEEDS) for (const id of need.ids) assert.ok(PATTERN_BY_ID.has(id), `unknown pattern ${id}`);
  for (const role of Object.keys(ATTACHES)) assert.ok(ROLES[role], `unknown role ${role}`);
});

for (const text of TEXTS) {
  test(`consistent: ${text}`, async () => {
    const sentences = await analyzeText(text, readText);
    const found = sentences.flatMap((s) => problems(s).map((p) => (sentences.length > 1 ? `[${s.text}] ${p}` : p)));
    assert.deepEqual(found, []);
  });
}
