// Building blocks for the grammar catalog (a1.js … c2.js). See patterns.js for the
// step syntax.

export const NEG = { s: ['not', "n't"] };
export const BE = { b: 'be', pos: ['AUX', 'VERB'] };
export const HAVE = { b: 'have' };
export const VERB = { pos: 'VERB' };
export const BASE = { pos: ['VERB', 'AUX'], form: 'base' };
export const ING = { pos: ['VERB', 'AUX'], form: 'ing' };
export const PP = { pos: ['VERB', 'AUX'], form: ['pastpart', 'ed'] };
export const ADJ = { pos: 'ADJ' };
export const ADJ_ADV = { pos: ['ADJ', 'ADV'] };
export const SUBJ = { pos: ['PRON', 'PROPN', 'NOUN'] };
export const COMPARATIVE = { alt: [[{ form: 'comparative' }], [{ s: ['more', 'less'] }, { pos: ['ADJ', 'ADV'] }]] };

// A run of tokens spelling one of the given strings (case-insensitive).
export const T = (...text) => ({ text });
// Skip up to n tokens.
export const GAP = (n = 4) => ({ gap: n });

// P(id, level, label, en, ja, steps | null, { group, ex, vg?, clause?, generic?, quiet?, … })
export const P = (id, level, label, en, ja, steps, extra = {}) => ({ id, level, label, en, ja, steps, ...extra });

// Verb-group helpers for vg: patterns.
export const simple = (g) => !g.perfect && !g.progressive;
export const active = (g) => !g.passive;
// The word that opens clause c: who, if, that… (also a wh noun phrase that is the
// clause's subject: the woman [whose car] was stolen, I know [which bus] goes there).
export const introOf = (c, chunks) => chunks.find((x) => x.dep === c.id && (['subordinator', 'relative', 'question'].includes(x.role) || x.wh) && x.id < c.id);
export const opener = (c) => c.roleInfo?.connector || '';
// Conditions: the if-clause verb group and the main clause's.
export const ifClause = (c) => c.role === 'clause' && ['if', 'unless', 'even if', 'only if', 'as long as', 'provided that', 'in case'].includes(opener(c));
export const isWill = (g) => g && ['will', 'shall'].includes(g.time) && !g.perfect;
export const isWould = (g) => g && ['would', 'could', 'might'].includes(g.time);
