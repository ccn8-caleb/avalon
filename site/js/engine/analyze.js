// The analysis pipeline shared by every tool:
//
//   text → sentences (wink-nlp) → tokens → phrases (+ roles, attachment, verb groups) → patterns
//
// analyzeSentence() is pure given wink's raw tokens, so it runs in the browser
// (tokenizer.js, with wink in a worker) and under Node for tests (tests/wink-node.mjs).

import { normalize } from './tokens.js';
import { chunk } from './phrases.js';
import { assignRoles, skeleton } from './roles.js';
import { findPatterns } from './patterns.js';

export const SENTENCE_TYPES = {
  statement: { ja: '平叙文', en: 'Statement' },
  question: { ja: '疑問文', en: 'Question' },
  imperative: { ja: '命令文', en: 'Imperative' },
  exclamation: { ja: '感嘆文', en: 'Exclamation' },
};

export function analyzeSentence(text, rawTokens, offset = 0) {
  const tokens = normalize(rawTokens, text);
  const question = /\?["”’')\]]*$/.test(text.trim());
  const chunks = assignRoles(chunk(tokens), { question });
  const sk = skeleton(chunks);
  const rootVg = sk ? chunks[sk.root].vg : null;
  const patterns = findPatterns(tokens, chunks);
  const type = question ? 'question' : rootVg?.imperative ? 'imperative' : /!["”’')\]]*$/.test(text.trim()) ? 'exclamation' : 'statement';
  return { text, offset, tokens, chunks, patterns, skeleton: sk, type };
}

// read: (text) => [{ text, offset, tokens }] from wink-reader.js, sync or async.
export async function analyzeText(text, read) {
  const out = [];
  for (const s of await read(text)) out.push(analyzeSentence(s.text, s.tokens, s.offset));
  return out;
}
