// Avalon's engine, registered with the shared breakdown code (c8/breakdown/: display,
// threads, logic chart, Grammar and Library pages). Import this before using any of it;
// pages/render.js does. Pure, so the Node tests import it too.

import { useEngine } from '../c8/breakdown/engine.js';
import { escapeHtml as esc } from '../c8/web-core/util.js';
import { PATTERNS, GROUPS, LEVELS, LOGIC, PATTERN_BY_ID, LOGIC_BY_ID, LEVEL_NAMES, visiblePatterns } from './patterns.js';
import { ROLES, CONNECTORS } from './roles.js';
import { KINDS, showsBase, joinTokens } from './tokens.js';
import { summarize } from './verbgroup.js';

// A word with its base form above it when it's inflected (written → write), the way
// Reibun shows furigana.
export function wordHtml(tok) {
  return showsBase(tok) ? `<ruby>${esc(tok.surface)}<rt>${esc(tok.base)}</rt></ruby>` : esc(tok.surface);
}

useEngine({
  PATTERNS,
  GROUPS,
  LEVELS,
  LOGIC,
  PATTERN_BY_ID,
  LOGIC_BY_ID,
  LEVEL_NAMES,
  visiblePatterns,
  ROLES,
  CONNECTORS,
  KINDS,
  summarize,
  join: joinTokens,
  wordHtml,
  // A word that had a space before it gets the .sp margin (flex layout drops plain
  // spaces); contractions (ca|n't) and punctuation stay joined.
  tokenClass: (tok, k) => (k > 0 && tok.space ? ' sp' : ''),
  // A clause pattern (If I had known, I would have…) is labelled by its opening word.
  linkWords: (p, words) => (p.clause && words[0]?.pos === 'SCONJ' ? words.slice(0, 1) : words),
});
