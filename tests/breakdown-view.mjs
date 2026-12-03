// A breakdown as plain, comparable text: what Breakdown claims about a sentence, in the
// shape tests/gold.json records it. Shared by tests/gold.test.mjs and tests/gold.mjs.
//
//   chunks  "text: role → text of the phrase it attaches to" (no arrow for the root)
//   tenses  "text: tense, passive, negative…" for every verb group (summarize())
//   chips   the pattern chips Breakdown shows, in order (quiet patterns left out)

import { readText } from './wink-node.mjs';
import { analyzeText } from '../site/js/engine/analyze.js';
import { visiblePatterns } from '../site/js/engine/patterns.js';
import { summarize } from '../site/js/engine/verbgroup.js';

const en = (ja, e) => e;
const bare = (s) => s.replace(/[.,!?;:]+$/, '');

export function viewOf(s) {
  const text = (c) => bare(c.text);
  return {
    type: s.type,
    chunks: s.chunks.map((c) => `${text(c)}: ${c.role}${c.dep >= 0 ? ` → ${text(s.chunks[c.dep])}` : ''}`),
    tenses: s.chunks.filter((c) => c.vg).map((c) => `${text(c)}: ${summarize(c.vg, en)}`),
    chips: visiblePatterns(s.patterns).map((p) => p.id),
  };
}

// The view of a one-sentence text (the gold set holds single sentences).
export async function view(text) {
  const sentences = await analyzeText(text, readText);
  if (sentences.length !== 1) throw new Error(`"${text}" reads as ${sentences.length} sentences, expected 1`);
  return viewOf(sentences[0]);
}
