// Token normalisation: wink-nlp tokens (wink-reader.js) → the shape every Avalon tool uses.
//
//   { i, surface, lower, base, pos, kind, form, start, end, space, ent }
//
// pos is the Universal Dependencies tag; kind a finer word class (see KINDS) used for
// colouring and chunking; form the inflection (past, past participle, -ing, plural,
// comparative…; see FORMS). lower has curly apostrophes straightened, so word lists
// can be written with plain ones. Pure functions, no DOM: tested under Node.

import { IRREGULAR, MODALS, REPORTING } from './lexicon.js';

// Word classes. `group` picks the colour (css: --pos-<group>).
export const KINDS = {
  noun: { group: 'noun', ja: '名詞', en: 'Noun' },
  pronoun: { group: 'noun', ja: '代名詞', en: 'Pronoun' },
  proper: { group: 'noun', ja: '固有名詞', en: 'Proper noun' },
  number: { group: 'noun', ja: '数詞', en: 'Number' },
  verb: { group: 'verb', ja: '動詞', en: 'Verb' },
  aux: { group: 'aux', ja: '助動詞（be・have・do）', en: 'Auxiliary (be, have, do)' },
  modal: { group: 'aux', ja: '法助動詞', en: 'Modal verb' },
  adjective: { group: 'adj', ja: '形容詞', en: 'Adjective' },
  adverb: { group: 'adverb', ja: '副詞', en: 'Adverb' },
  determiner: { group: 'other', ja: '限定詞（冠詞など）', en: 'Determiner' },
  preposition: { group: 'particle', ja: '前置詞', en: 'Preposition' },
  particle: { group: 'particle', ja: '小辞（to・not・副詞的小辞）', en: 'Particle' },
  conjunction: { group: 'other', ja: '等位接続詞', en: 'Coordinating conjunction' },
  subordinator: { group: 'other', ja: '従属接続詞', en: 'Subordinating conjunction' },
  interjection: { group: 'other', ja: '間投詞', en: 'Interjection' },
  symbol: { group: 'symbol', ja: '記号', en: 'Punctuation' },
  other: { group: 'other', ja: 'その他', en: 'Other' },
};

// Legend order for the colour key.
export const POS_GROUPS = [
  { id: 'noun', ja: '名詞・代名詞', en: 'Noun' },
  { id: 'verb', ja: '動詞', en: 'Verb' },
  { id: 'aux', ja: '助動詞', en: 'Auxiliary' },
  { id: 'adj', ja: '形容詞', en: 'Adjective' },
  { id: 'adverb', ja: '副詞', en: 'Adverb' },
  { id: 'particle', ja: '前置詞・小辞', en: 'Preposition' },
  { id: 'other', ja: '冠詞・接続詞など', en: 'Other' },
];

export const FORMS = {
  base: { ja: '原形', en: 'Base form' },
  pres3: { ja: '三人称単数現在（-s）', en: 'Present, 3rd person singular (-s)' },
  pres: { ja: '現在形', en: 'Present' },
  past: { ja: '過去形', en: 'Past' },
  pastpart: { ja: '過去分詞', en: 'Past participle' },
  ed: { ja: '過去形／過去分詞', en: 'Past or past participle' },
  ing: { ja: '-ing形（現在分詞・動名詞）', en: '-ing form (present participle / gerund)' },
  modal: { ja: '法助動詞', en: 'Modal' },
  plural: { ja: '複数形', en: 'Plural' },
  comparative: { ja: '比較級', en: 'Comparative' },
  superlative: { ja: '最上級', en: 'Superlative' },
  possessive: { ja: '所有格', en: 'Possessive' },
};

const ALWAYS_SCONJ = new Set(['although', 'because', 'unless', 'whereas', 'whilst', 'lest', 'whether']);
const SUBJECT_PRONOUNS = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they', 'nobody', 'everyone', 'everybody', 'someone', 'somebody', 'anyone', 'anybody', 'nothing', 'everything', 'something', 'no one']);
const GERUND_VERBS = new Set(['like', 'love', 'hate', 'enjoy', 'mind', 'finish', 'stop', 'avoid', 'keep', 'start', 'begin', 'consider', 'suggest', 'practise', 'practice', 'miss', 'imagine', 'quit', 'deny', 'admit', 'risk', 'recommend', 'prefer', 'need', 'dislike', 'go']);
const stripS = (w) => w.replace(/ies$/, 'y').replace(/(sh|ch|x|ss|o|z)es$/, '$1').replace(/s$/, '');
const isPPWord = (w) => /ed$/.test(w) || [...IRREGULAR.values()].some((v) => v.pp.includes(w));

// go to bed / school / work: nouns the tagger reads as verbs after to
const LANGUAGES = new Set(['english', 'french', 'spanish', 'german', 'japanese', 'chinese', 'italian', 'russian', 'portuguese', 'arabic', 'korean', 'dutch', 'greek', 'hindi', 'turkish', 'polish', 'swedish', 'latin', 'mandarin', 'cantonese']);
const LANGUAGE_VERBS = new Set(['speak', 'learn', 'study', 'teach', 'understand', 'read', 'write', 'know', 'use', 'practise', 'practice', 'translate', 'love', 'like', 'hate', 'prefer']);
const TO_PLACES =new Set(['bed', 'school', 'work', 'church', 'hospital', 'prison', 'class', 'college', 'university', 'market', 'town', 'sea', 'sleep']);

const straight = (s) => String(s || '').replace(/[’‘]/g, "'");

function kindOf(pos, lower, base) {
  switch (pos) {
    case 'NOUN':
      return 'noun';
    case 'PROPN':
      return 'proper';
    case 'PRON':
      return 'pronoun';
    case 'NUM':
      return 'number';
    case 'VERB':
      return 'verb';
    case 'AUX':
      if (base === 'have' || base === 'be' || base === 'do') return 'aux';
      return MODALS.has(lower) || ["'ll", 'wo', 'ca', "'d", 'sha'].includes(lower) ? 'modal' : 'aux';
    case 'ADJ':
      return 'adjective';
    case 'ADV':
      return 'adverb';
    case 'DET':
      return 'determiner';
    case 'ADP':
      return 'preposition';
    case 'PART':
      return 'particle';
    case 'CCONJ':
      return 'conjunction';
    case 'SCONJ':
      return 'subordinator';
    case 'INTJ':
      return 'interjection';
    case 'PUNCT':
    case 'SYM':
      return 'symbol';
    default:
      return 'other';
  }
}

const BE_FORMS = { am: 'pres', is: 'pres3', are: 'pres', "'m": 'pres', "'re": 'pres', was: 'past', were: 'past', been: 'pastpart', being: 'ing', be: 'base' };
const HAVE_FORMS = { have: 'pres', has: 'pres3', had: 'past', having: 'ing', "'ve": 'pres' };
const DO_FORMS = { do: 'pres', does: 'pres3', did: 'past', done: 'pastpart', doing: 'ing' };

// The inflection of a verb from its spelling and lemma. Regular -ed forms (and
// irregular verbs whose past and participle agree: sent, made) come back as 'ed';
// verbgroup.js settles them from context.
export function verbForm(lower, lemma) {
  if (MODALS.has(lemma) || ['will', 'would', 'can', 'shall'].includes(lemma) && ["'ll", "'d", 'wo', 'ca', 'sha'].includes(lower)) return 'modal';
  if (lemma === 'be') return BE_FORMS[lower] || (lower === "'s" ? 'pres3' : 'pres');
  if (lemma === 'have') return HAVE_FORMS[lower] || (lower === "'s" ? 'pres3' : lower === "'d" ? 'past' : 'pres');
  if (lemma === 'do') return DO_FORMS[lower] || 'pres';
  // come, become, run: also the participle, which verbgroup.js sorts out after have.
  if (lower === lemma) return 'base';
  const irr = IRREGULAR.get(lemma);
  if (irr) {
    const past = irr.past.includes(lower);
    const pp = irr.pp.includes(lower);
    if (past && pp) return 'ed';
    if (past) return 'past';
    if (pp) return 'pastpart';
  }
  if (/ing$/.test(lower)) return 'ing';
  if (/ed$/.test(lower)) return 'ed';
  if (/s$/.test(lower)) return 'pres3';
  return 'base';
}

function adjForm(lower, lemma) {
  if (['more', 'less'].includes(lower)) return 'comparative';
  if (['most', 'least'].includes(lower)) return 'superlative';
  // longer, sooner, harder as adverbs: wink keeps the comparative as the lemma
  if (lower === lemma && ['longer', 'sooner', 'faster', 'harder', 'higher', 'lower', 'closer', 'deeper', 'louder', 'quicker', 'slower', 'better', 'worse', 'further', 'farther'].includes(lower)) return 'comparative';
  if (lower === lemma) return '';
  if (['better', 'worse', 'more', 'less', 'further', 'farther'].includes(lower) || /er$/.test(lower)) return 'comparative';
  if (['best', 'worst', 'most', 'least', 'furthest', 'farthest'].includes(lower) || /est$/.test(lower)) return 'superlative';
  return '';
}

// Rough lemma for an -ing word the tagger missed (Swimming → swim).
function ingLemma(lower) {
  const stem = lower.replace(/ing$/, '');
  if (/([bdgklmnprt])\1$/.test(stem) && !/(ll|ss)$/.test(stem)) return stem.slice(0, -1);
  return stem;
}

// Corrections for a few systematic tagger slips. Mutates and returns the list.
// The tokens from k up to the end of its clause (a linking word, comma or the end).
const untilClauseEnd = (toks, k) => {
  const out = [];
  for (let m = k; m < toks.length && !['SCONJ', 'CCONJ'].includes(toks[m].pos) && toks[m].surface !== ','; m++) out.push(toks[m]);
  return out;
};

// How much does this cost? / Does that work?: a do-question needs a main verb after its
// subject. When the tagger found none, the noun right after the subject is the verb.
function fixDoQuestion(toks) {
  if (toks[toks.length - 1]?.surface !== '?') return;
  const a = toks.findIndex((t) => t.pos === 'AUX' && ['do', 'does', 'did'].includes(t.lower));
  if (a < 0 || toks.slice(0, a).some((t) => ['VERB', 'AUX'].includes(t.pos)) || toks.slice(a + 1).some((t) => ['VERB', 'AUX'].includes(t.pos))) return;
  let s = a + 1;
  // Does this book cost much?: this + noun + noun is a subject then its verb
  if (['this', 'that', 'these', 'those'].includes(toks[s]?.lower) && toks[s + 1]?.pos === 'NOUN' && toks[s + 2]?.pos === 'NOUN') {
    toks[s].pos = 'DET';
    s += 2;
  } else if (toks[s]?.pos === 'PRON' && !['my', 'your', 'his', 'her', 'its', 'our', 'their'].includes(toks[s].lower)) s++;
  else {
    const det = s;
    while (toks[s] && (['DET', 'ADJ', 'NUM'].includes(toks[s].pos) || ['my', 'your', 'his', 'her', 'its', 'our', 'their'].includes(toks[s].lower))) s++;
    if (!['NOUN', 'PROPN'].includes(toks[s]?.pos)) return;
    // Does that work?: a demonstrative alone is the subject, and the noun is the verb
    if (s === det + 1 && ['this', 'that'].includes(toks[det].lower) && toks[s].lower === toks[s].base && toks[s + 1]?.surface === '?') {
      toks[det].pos = 'PRON';
      toks[s].pos = 'VERB';
      return;
    }
    s++;
  }
  const v = toks[s];
  if (v && v.pos === 'NOUN' && v.lower === v.base) v.pos = 'VERB';
}

function fixTags(toks) {
  fixDoQuestion(toks);
  const BE_AFTER = new Set(['am', 'is', 'are', 'was', 'were', 'been', 'being', "'m", "'re", "'s"]);
  const skipAdv = (k) => {
    while (toks[k] && ['not', "n't", 'never', 'just', 'already', 'ever', 'always', 'also', 'recently', 'finally', 'only', 'still'].includes(toks[k].lower)) k++;
    return k;
  };
  toks.forEach((t, k) => {
    const next = toks[skipAdv(k + 1)];
    const prev = toks[k - 1];
    if (ALWAYS_SCONJ.has(t.lower) && !(t.lower === 'because' && toks[k + 1]?.lower === 'of')) t.pos = 'SCONJ';
    // being / been / is…: wink sometimes keeps the form as the lemma
    if (['AUX', 'VERB'].includes(t.pos) && BE_FORMS[t.lower] && !["'s"].includes(t.lower)) t.base = 'be';
    // having finished / has gone: have before a participle is the helper
    if (t.base === 'have' && t.pos === 'VERB' && next && next.pos === 'VERB' && isPPWord(next.lower) && next.lower !== next.base) t.pos = 'AUX';
    // to have been written / having been warned: have before been is the helper too
    if (t.base === 'have' && t.pos === 'VERB' && next?.lower === 'been') t.pos = 'AUX';
    // I'd like / would love: like after would is the verb, not a preposition
    if (t.lower === 'like' && t.pos !== 'VERB' && (prev?.lower === "'d" || (prev?.pos === 'AUX' && MODALS.has(prev.base)))) {
      t.pos = 'VERB';
      t.base = 'like';
    }
    // for your help / my love: a word after a possessive is a noun (not "her": let her go)
    if (t.pos === 'VERB' && prev && ['my', 'your', 'his', 'its', 'our', 'their'].includes(prev.lower) && t.lower === t.base) t.pos = 'NOUN';
    // What would you do? / What did you do?: do after its subject, with no verb later, is
    // the main verb
    if (t.lower === 'do' && t.pos === 'AUX' && k >= 2 && prev.pos === 'PRON' && SUBJECT_PRONOUNS.has(prev.lower) && toks[k - 2].pos === 'AUX' && !untilClauseEnd(toks, k + 1).some((x) => ['VERB', 'AUX'].includes(x.pos))) t.pos = 'VERB';
    // Little did they know: little before a fronted helper is an adverb, not a name;
    // No sooner had we…: no before sooner too
    if (k === 0 && t.lower === 'little' && toks[k + 1]?.pos === 'AUX') t.pos = 'ADV';
    if (k === 0 && t.lower === 'no' && toks[k + 1]?.lower === 'sooner') t.pos = 'ADV';
    // than the phone rang, before the film started: these open a clause when a subject and
    // its verb follow (not Only after the meeting did I…, where the helper comes first)
    if (t.pos === 'ADP' && ['than', 'since', 'before', 'after', 'until', 'till'].includes(t.lower)) {
      let m = k + 1;
      if (toks[m]?.pos === 'PRON' && SUBJECT_PRONOUNS.has(toks[m].lower)) m++;
      else {
        while (toks[m] && (toks[m].pos === 'DET' || toks[m].pos === 'ADJ' || ['my', 'your', 'his', 'her', 'its', 'our', 'their'].includes(toks[m].lower))) m++;
        while (toks[m] && ['NOUN', 'PROPN'].includes(toks[m].pos)) m++;
      }
      const v = toks[m];
      if (m > k + 1 && v && (v.pos === 'VERB' || (v.pos === 'AUX' && !['PRON', 'DET', 'PROPN'].includes(toks[m + 1]?.pos))) && !/ing$/.test(v.lower)) t.pos = 'SCONJ';
    }
    // asked for help.: for before a bare word ending the clause is a preposition and its noun
    if (t.lower === 'for' && t.pos === 'SCONJ' && toks[k + 1]?.pos === 'VERB' && toks[k + 1].lower === toks[k + 1].base && (!toks[k + 2] || ['PUNCT', 'CCONJ'].includes(toks[k + 2].pos))) {
      t.pos = 'ADP';
      toks[k + 1].pos = 'NOUN';
    }
    // Should you need help, call me / If it rains, bring an umbrella: after a condition,
    // the word after the comma, before an object, is an imperative verb
    if (['NOUN', 'ADJ', 'PROPN'].includes(t.pos) && prev?.surface === ',' && ['should', 'if', 'unless', 'when', 'had', 'were', 'once'].includes(toks[0].lower) && toks[k + 1] && (toks[k + 1].pos === 'DET' || ['me', 'him', 'her', 'us', 'them', 'it'].includes(toks[k + 1].lower)) && t.lower === t.base) {
      t.pos = 'VERB';
      t.base = t.lower;
    }
    // need help, / want help.: a bare verb right after need / want, ending the clause, is
    // its object
    if (t.pos === 'VERB' && t.lower === t.base && prev?.pos === 'VERB' && ['need', 'want', 'get'].includes(prev.base) && !['gonna', 'gotta', 'wanna'].includes(prev.lower) && (!toks[k + 1] || ['PUNCT', 'CCONJ'].includes(toks[k + 1].pos))) t.pos = 'NOUN';
    // sing and dance.: a bare noun after and / or, joined to a verb's base form, is a verb
    if (t.pos === 'NOUN' && t.lower === t.base && ['and', 'or'].includes(prev?.lower) && toks[k - 2]?.pos === 'VERB' && toks[k - 2].lower === toks[k - 2].base && (!toks[k + 1] || ['PUNCT', 'DET', 'ADV', 'PRON'].includes(toks[k + 1].pos))) t.pos = 'VERB';
    // raced past the barn: past after a verb, before a noun phrase, is a preposition
    if (t.lower === 'past' && ['ADJ', 'NOUN'].includes(t.pos) && prev?.pos === 'VERB' && toks[k + 1]?.pos === 'DET') t.pos = 'ADP';
    // went out to play: to before a verb's base form is the infinitive marker
    if (t.lower === 'to' && t.pos === 'ADP' && toks[k + 1]?.pos === 'VERB' && toks[k + 1].lower === toks[k + 1].base && !/ing$/.test(toks[k + 1].lower)) t.pos = 'PART';
    // speaks French / learning Japanese: a language after a verb of using it is its name
    if (t.pos === 'ADJ' && LANGUAGES.has(t.lower) && prev?.pos === 'VERB' && LANGUAGE_VERBS.has(prev.base) && !['NOUN', 'ADJ', 'PROPN'].includes(toks[k + 1]?.pos)) t.pos = 'PROPN';
    // Close the door.: a capitalised first word before a determiner or object pronoun
    if (k === 0 && ['PROPN', 'NOUN', 'ADJ'].includes(t.pos) && toks[k + 1] && (toks[k + 1].pos === 'DET' || ['me', 'him', 'us', 'them', 'it'].includes(toks[k + 1].lower)) && toks[k + 1].pos !== 'PROPN') {
      t.pos = 'VERB';
      t.base = t.lower;
    }
    // Please close…: the word after an opening please is a verb
    if (k === 1 && prev.lower === 'please' && ['ADJ', 'NOUN', 'PROPN'].includes(t.pos)) {
      t.pos = 'VERB';
      t.base = t.lower;
    }
    // love cooking / mind closing: an -ing noun right after a verb that takes -ing
    if (t.pos === 'NOUN' && /ing$/.test(t.lower) && prev?.pos === 'VERB' && GERUND_VERBS.has(prev.base) && t.lower.length > 5) {
      t.pos = 'VERB';
      t.base = ingLemma(t.lower);
    }
    // Nobody likes being… / she runs: a noun straight after a subject pronoun
    if (t.pos === 'NOUN' && prev && prev.pos === 'PRON' && SUBJECT_PRONOUNS.has(prev.lower) && (k === 1 || ['PUNCT', 'CCONJ', 'SCONJ'].includes(toks[k - 2]?.pos)) && toks[k + 1] && !['NOUN', 'PROPN'].includes(toks[k + 1].pos)) {
      t.pos = 'VERB';
      if (/s$/.test(t.lower) && prev.lower !== 'i' && prev.lower !== 'you' && prev.lower !== 'we' && prev.lower !== 'they') t.base = stripS(t.lower);
    }
    // will miss / had better hurry / can't swim: a noun right after a modal is a verb
    const modalBefore = prev && (prev.lower === 'better' || prev.lower === 'rather' || (prev.pos === 'AUX' && MODALS.has(prev.base)) || (['not', "n't"].includes(prev.lower) && toks[k - 2]?.pos === 'AUX' && MODALS.has(toks[k - 2].base)));
    if (['NOUN', 'ADJ'].includes(t.pos) && modalBefore && t.lower === t.base && !(t.pos === 'ADJ' && prev.base === 'be')) t.pos = 'VERB';
    // people use them: a noun between a noun and an object pronoun is a verb
    if (t.pos === 'NOUN' && prev && ['NOUN', 'PROPN', 'PRON'].includes(prev.pos) && ['me', 'him', 'us', 'them'].includes(toks[k + 1]?.lower)) t.pos = 'VERB';
    // tells us that life was hard: "that" + noun + verb after a reporting verb opens a clause
    if (t.lower === 'that' && t.pos === 'DET' && toks[k + 1]?.pos === 'NOUN' && ['AUX', 'VERB'].includes(toks[k + 2]?.pos) && prev && ((prev.pos === 'VERB' && REPORTING.has(prev.base)) || (prev.pos === 'PRON' && toks[k - 2]?.pos === 'VERB' && REPORTING.has(toks[k - 2].base)) || prev.pos === 'ADJ')) t.pos = 'SCONJ';
    // Both my parents work / The dogs bark loudly: a bare noun after a plural subject at
    // the start, before a preposition, adverb, determiner or the end, is its verb
    if (t.pos === 'NOUN' && t.lower === t.base && prev?.pos === 'NOUN' && prev.lower !== prev.base && /s$/.test(prev.lower) && toks.slice(0, k - 1).every((x) => x.pos === 'DET' || x.pos === 'NUM' || x.pos === 'ADJ' || ['my', 'your', 'his', 'her', 'its', 'our', 'their', 'both', 'all'].includes(x.lower)) && (!toks[k + 1] || ['ADP', 'ADV', 'DET', 'PUNCT', 'PRON'].includes(toks[k + 1].pos))) t.pos = 'VERB';
    // That song is great / these shoes: a demonstrative before a noun is its determiner
    if (['this', 'these', 'those'].includes(t.lower) && t.pos === 'PRON' && toks[k + 1]?.pos === 'NOUN') t.pos = 'DET';
    if (k === 0 && t.lower === 'that' && t.pos === 'PRON' && toks[k + 1]?.pos === 'NOUN') t.pos = 'DET';
    // I know that dogs bark: a plural noun then a bare noun ending the clause, after a
    // reporting verb's "that", is a subject and its verb
    if (t.lower === 'that' && ['DET', 'SCONJ'].includes(t.pos) && prev?.pos === 'VERB' && REPORTING.has(prev.base) && toks[k + 1]?.pos === 'NOUN' && toks[k + 1].lower !== toks[k + 1].base && toks[k + 2]?.pos === 'NOUN' && toks[k + 2].lower === toks[k + 2].base && (!toks[k + 3] || ['PUNCT', 'ADV', 'ADP', 'CCONJ'].includes(toks[k + 3].pos))) {
      t.pos = 'SCONJ';
      toks[k + 2].pos = 'VERB';
    }
    // had taken that job: "that" before a noun that isn't followed by a verb is a determiner
    if (t.lower === 'that' && ['SCONJ', 'PRON'].includes(t.pos) && toks[k + 1]?.pos === 'NOUN' && !['AUX', 'VERB'].includes(toks[k + 2]?.pos)) t.pos = 'DET';
    // found that people who…: that before a plural noun can't be its determiner, so after a
    // verb of saying or knowing it opens a clause
    if (t.lower === 'that' && t.pos === 'DET' && prev?.pos === 'VERB' && REPORTING.has(prev.base) && toks[k + 1]?.pos === 'NOUN' && (['people', 'children', 'men', 'women', 'police'].includes(toks[k + 1].lower) || (toks[k + 1].lower !== toks[k + 1].base && /s$/.test(toks[k + 1].lower)))) t.pos = 'SCONJ';
    // He's been / she's got: 's is has, not is.
    if (t.lower === "'s" && t.pos === 'AUX' && next && ['been', 'got', 'gotten'].includes(next.lower)) t.base = 'have';
    // They'd been / I'd better / she'd gone: 'd is had, not would.
    if (t.lower === "'d" && next && (next.lower === 'been' || next.lower === 'better' || (IRREGULAR.get(next.base)?.pp.includes(next.lower) && !IRREGULAR.get(next.base)?.past.includes(next.lower)))) t.base = 'have';
    // gonna / wanna / gotta + verb
    if (['gonna', 'wanna', 'gotta'].includes(t.lower)) {
      t.pos = 'VERB';
      t.base = { gonna: 'go', wanna: 'want', gotta: 'get' }[t.lower];
      if (toks[k + 1] && ['NOUN', 'PROPN'].includes(toks[k + 1].pos)) toks[k + 1].pos = 'VERB';
    }
    // Swimming is fun: an -ing word opening the sentence, tagged as a name.
    if (k === 0 && ['PROPN', 'NOUN'].includes(t.pos) && /ing$/.test(t.lower) && t.lower.length > 5 && toks[k + 1] && ['AUX', 'VERB'].includes(toks[k + 1].pos)) {
      t.pos = 'VERB';
      t.base = ingLemma(t.lower);
    }
    // people who sleep less: a bare noun right after who, before more words, is its verb
    if (prev?.lower === 'who' && prev.pos === 'PRON' && t.pos === 'NOUN' && t.lower === t.base && k >= 2 && ['NOUN', 'PRON', 'PROPN'].includes(toks[k - 2].pos) && toks[k + 1] && ['ADV', 'ADJ', 'ADP', 'DET', 'PRON'].includes(toks[k + 1].pos)) t.pos = 'VERB';
    // who lives / which costs: a verb right after a relative pronoun, tagged as a noun
    if (prev && ['who', 'which', 'that'].includes(prev.lower) && prev.pos === 'PRON' && t.pos === 'NOUN' && /s$/.test(t.lower)) {
      t.pos = 'VERB';
      t.base = t.lower.replace(/ies$/, 'y').replace(/(sh|ch|x|ss|o)es$/, '$1').replace(/s$/, '');
    }
    // made me laugh / let them go: object pronoun + bare verb, tagged as a noun
    const prev2 = toks[k - 2];
    if (prev2 && prev2.pos === 'VERB' && ['make', 'let', 'help', 'have', 'watch', 'see', 'hear'].includes(prev2.base) && ['me', 'him', 'her', 'us', 'them', 'you', 'it'].includes(prev?.lower) && t.pos === 'NOUN' && t.lower === t.base && (!toks[k + 1] || ['PUNCT', 'ADP', 'ADV', 'DET', 'CCONJ'].includes(toks[k + 1].pos))) t.pos = 'VERB';
    // I'm used to the noise / got used to getting up: used means accustomed, an
    // adjective, when "to" isn't followed by a verb's base form (is used to make paper
    // stays a passive).
    if (t.lower === 'used' && t.pos === 'VERB' && toks[k + 1]?.lower === 'to' && !(toks[k + 2]?.pos === 'VERB' && !/ing$/.test(toks[k + 2].lower))) {
      let m = k - 1;
      while (toks[m] && ['ADV', 'PART'].includes(toks[m].pos)) m--;
      if (toks[m] && ['be', 'get'].includes(toks[m].base)) {
        t.pos = 'ADJ';
        t.base = 'used';
        toks[k + 1].pos = 'ADP'; // to here is a preposition: used to getting up
      }
    }
    // looking forward to seeing, object to paying: to before an -ing form is a
    // preposition (bring and sing end in -ing too, so check the lemma)
    if (t.lower === 'to' && t.pos === 'PART' && toks[k + 1]?.pos === 'VERB' && /ing$/.test(toks[k + 1].lower) && toks[k + 1].base !== toks[k + 1].lower) t.pos = 'ADP';
    // went to bed, go to school: these nouns after go / come / get to aren't verbs
    if (t.pos === 'VERB' && TO_PLACES.has(t.lower) && prev?.lower === 'to' && ['go', 'come', 'get', 'return', 'walk', 'drive', 'run', 'hurry', 'send', 'take'].includes(toks[k - 2]?.base) && (!toks[k + 1] || ['PUNCT', 'ADP', 'CCONJ', 'ADV', 'SCONJ'].includes(toks[k + 1].pos))) {
      t.pos = 'NOUN';
      t.base = t.lower;
      prev.pos = 'ADP';
    }
    // It was late, so we went home: so after a comma, before a new subject, links clauses
    if (t.lower === 'so' && t.pos === 'ADV' && prev?.surface === ',' && toks[k + 1] && ['PRON', 'DET', 'PROPN', 'NOUN'].includes(toks[k + 1].pos)) t.pos = 'CCONJ';
    // I had my hair cut / she has a car: have before a noun phrase is the verb, unless
    // it's a question or an inversion (Has the train left? Had the train left, …)
    const question = toks[toks.length - 1]?.surface === '?';
    // (Have a seat. / Have fun!: first in a statement too)
    if (t.base === 'have' && t.pos === 'AUX' && k === 0 && !question && toks[k + 1]?.pos === 'VERB' && toks[k + 1].lower === toks[k + 1].base && !isPPWord(toks[k + 1].lower) && (!toks[k + 2] || toks[k + 2].pos === 'PUNCT')) toks[k + 1].pos = 'NOUN';
    if (t.base === 'have' && t.pos === 'AUX' && !question && toks[k + 1] && (['DET', 'NOUN', 'NUM', 'ADJ'].includes(toks[k + 1].pos) || ['my', 'your', 'his', 'her', 'its', 'our', 'their'].includes(toks[k + 1].lower))) t.pos = 'VERB';
    // have had / had had: the second had is the main verb, not a helper
    if (t.lower === 'had' && t.pos === 'AUX' && prev?.base === 'have' && prev.pos === 'AUX' && !['VERB', 'AUX'].includes(toks[k + 1]?.pos)) t.pos = 'VERB';
    // is fun / was nice tagged as a verb: a bare verb right after a form of be is not
    // grammatical, so it's a complement.
    if (t.pos === 'VERB' && prev && prev.pos === 'AUX' && BE_AFTER.has(prev.lower) && prev.base === 'be' && t.lower === t.base && !/(ing|ed)$/.test(t.lower)) t.pos = 'ADJ';
  });
  return toks;
}

// Raw tokens of one sentence (wink-reader.js) → Avalon tokens. Offsets are into the
// sentence text: each token is found from where the previous one ended.
export function normalize(raw, text = '') {
  // wink keeps I'm whole (tagged as a name) though it splits you're, he's, can't: split it
  // the same way, keeping the apostrophe as written.
  raw = raw.flatMap((r) => {
    const m = /^(i)(['’]m)$/i.exec(r.v);
    return m ? [{ ...r, v: m[1], pos: 'PRON', lemma: 'i' }, { ...r, v: m[2], pos: 'AUX', lemma: 'be' }] : [r];
  });
  let cursor = 0;
  const toks = raw.map((r, i) => {
    const surface = r.v;
    let start = text.indexOf(surface, cursor);
    if (start < 0 || start - cursor > 4) start = cursor; // not found nearby: keep going
    const space = i > 0 && start > cursor && /\s/.test(text.slice(cursor, start));
    const end = start + surface.length;
    cursor = end;
    const lower = straight(surface).toLowerCase();
    return { i, surface, lower, base: straight(r.lemma || surface).toLowerCase(), pos: r.pos, start, end, space, ent: r.ent || '' };
  });
  fixTags(toks);
  for (const t of toks) {
    t.kind = kindOf(t.pos, t.lower, t.base);
    if (t.lower === "'s" && t.pos === 'PART') t.kind = 'particle';
    if (['VERB', 'AUX'].includes(t.pos)) t.form = verbForm(t.lower, t.base);
    else if (['ADJ', 'ADV'].includes(t.pos)) t.form = adjForm(t.lower, t.base);
    else if (t.pos === 'NOUN') t.form = t.lower !== t.base && /s$/.test(t.lower) ? 'plural' : '';
    else if (t.kind === 'particle' && t.lower === "'s") t.form = 'possessive';
    else t.form = '';
  }
  return toks;
}

// The sentence as written, rebuilt from tokens (spaces where the text had them).
export const joinTokens = (toks) => toks.map((t, k) => (k && t.space ? ' ' : '') + t.surface).join('');

// Should the word show its base form above it (the English counterpart of furigana)?
export const showsBase = (t) => ['VERB', 'AUX', 'NOUN', 'ADJ', 'ADV'].includes(t.pos) && t.base && t.base !== t.lower && !["'s", "'re", "'m", "'ve", "'d", "'ll", "n't", 'ca', 'wo'].includes(t.lower);
