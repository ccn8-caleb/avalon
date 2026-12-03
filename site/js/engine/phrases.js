// Phrase chunking: the English counterpart of Reibun's bunsetsu. Each chunk is one
// phrase built on a head word:
//
//   [The old man]NP [had never seen]VP [the sea]NP [before]ADVP [he moved]… [to Brighton]PP
//
//   NP    noun phrase (determiners, adjectives, nouns: "the old man", "she")
//   PP    preposition + its noun phrase ("to Brighton"); the preposition is the marker,
//         like a Japanese particle, and decides the phrase's role
//   VP    verb group: auxiliaries, modals, negation and the main verb ("had never seen",
//         "is going to leave"); infinitives keep their "to", and a preposition before
//         an -ing verb is its marker ("after leaving")
//   ADJP  adjective standing alone ("very happy")
//   ADVP  adverb ("quickly", "however")
//   SBAR  subordinating word(s) opening a clause ("because", "as soon as")
//   WH    question or relative word ("who", "which", "that")
//   CONJ  coordinating conjunction ("and", "but")
//   INTJ  interjection ("oh", "yes")
//
// Punctuation goes with the phrase before it. It's chunking by rule over UD tags: a
// teaching aid, not a parser.

import { WH_WORDS, PHRASAL_PARTICLES, PHRASAL_VERBS, TIME_WORDS, REPORTING, DITRANSITIVE } from './lexicon.js';

export const PHRASE_TYPES = {
  NP: { ja: '名詞句', en: 'Noun phrase' },
  PP: { ja: '前置詞句', en: 'Prepositional phrase' },
  VP: { ja: '動詞句', en: 'Verb phrase' },
  ADJP: { ja: '形容詞句', en: 'Adjective phrase' },
  ADVP: { ja: '副詞句', en: 'Adverb phrase' },
  SBAR: { ja: '従属接続詞', en: 'Subordinator' },
  WH: { ja: '疑問詞・関係詞', en: 'Question / relative word' },
  CONJ: { ja: '等位接続詞', en: 'Conjunction' },
  INTJ: { ja: '間投詞', en: 'Interjection' },
};

// Multi-word linking words, longest first.
const MULTI_SUB = ['as soon as', 'as long as', 'as far as', 'as though', 'as if', 'even though', 'even if', 'so that', 'in order that', 'in case', 'provided that', 'providing that', 'now that', 'given that', 'except that', 'rather than', 'no matter how', 'no matter what', 'whether or not', 'by the time', 'the moment', 'every time', 'each time', 'only if'].map((s) => s.split(' '));
const MULTI_PREP = ['in front of', 'in spite of', 'on top of', 'in addition to', 'as well as', 'because of', 'instead of', 'according to', 'due to', 'out of', 'thanks to', 'next to', 'apart from', 'ahead of', 'regardless of', 'in terms of', 'on behalf of', 'by means of', 'in charge of', 'as for', 'such as', 'up to', 'close to', 'away from'].map((s) => s.split(' '));
// Semi-modals that join the verb group: is going to leave, has to go, used to live.
const SEMI = [
  ['going', 'to'],
  ['have', 'to'],
  ['has', 'to'],
  ['had', 'to'],
  ['having', 'to'],
  ['used', 'to'],
  ['ought', 'to'],
  ['able', 'to'],
  ['supposed', 'to'],
  ['about', 'to'],
  ['had', 'better'],
  ["'d", 'better'],
  ['would', 'rather'],
  ["'d", 'rather'],
  ['got', 'to'],
  ['might', 'as', 'well'],
  ['may', 'as', 'well'],
];
const PREDET = new Set(['such', 'quite', 'rather', 'what', 'half', 'all', 'both', 'many']);
const DEICTIC_TIME = new Set(['yesterday', 'today', 'tomorrow', 'tonight', 'now', 'tomorrow']);
const PREP_LIKE = new Set(['since', 'before', 'after', 'until', 'till', 'than', 'like', 'as']);
// Adverbs that can follow a preposition (near here, until now, from there)
const ADV_OBJECTS = new Set(['here', 'there', 'now', 'then', 'today', 'tomorrow', 'yesterday', 'tonight', 'later', 'abroad', 'upstairs', 'downstairs', 'outside', 'inside', 'home', 'everywhere', 'somewhere', 'nowhere', 'anywhere']);
const POSS_DET = new Set(['my', 'your', 'his', 'her', 'its', 'our', 'their', 'whose']);
const NEG = new Set(['not', "n't", 'never']);
const VP_ADV = new Set(['not', "n't", 'never', 'always', 'often', 'usually', 'sometimes', 'rarely', 'seldom', 'ever', 'just', 'already', 'still', 'also', 'really', 'probably', 'definitely', 'certainly', 'even', 'only', 'recently', 'finally', 'actually', 'hardly', 'barely', 'nearly', 'almost', 'soon', 'yet', 'simply', 'clearly', 'completely', 'totally', 'fully', 'mostly', 'quickly', 'slowly', 'suddenly', 'immediately', 'carefully', 'easily', 'possibly', 'perhaps', 'apparently', 'obviously', 'rather', 'quite', 'all', 'both']);

const isSym = (t) => t?.kind === 'symbol';
const OPENERS = /^[“"‘'(\[]$/;
const isVerbish = (t) => t && (t.pos === 'VERB' || t.pos === 'AUX');
const isNominal = (t) => t && ['NOUN', 'PROPN', 'PRON', 'NUM'].includes(t.pos);

function seqAt(toks, k, words) {
  for (let j = 0; j < words.length; j++) if (toks[k + j]?.lower !== words[j]) return false;
  return true;
}
const multiAt = (toks, k, list) => list.find((w) => seqAt(toks, k, w));

// Does a noun phrase start at k (possibly after adverbs and adjectives)?
function startsNP(toks, k) {
  const t = toks[k];
  if (!t) return false;
  if (PREDET.has(t.lower) && toks[k + 1]?.pos === 'DET') return true;
  if (['DET', 'NUM', 'NOUN', 'PROPN', 'PRON'].includes(t.pos)) return true;
  if (t.pos === 'ADJ') return true;
  if (t.pos === 'ADV') {
    let j = k;
    while (toks[j]?.pos === 'ADV') j++;
    return toks[j]?.pos === 'ADJ' && isNominal(toks[j + 1]);
  }
  return false;
}

// End (exclusive) of the noun phrase starting at k. A possessive 's closes it.
function npEnd(toks, k) {
  let j = k;
  const t = toks[j];
  if (t.pos === 'PRON' && !POSS_DET.has(t.lower)) {
    j++;
    // all of them, each of us: keep it simple, the pronoun alone
    return j;
  }
  let sawNoun = false;
  if (PREDET.has(t.lower) && toks[k + 1]?.pos === 'DET') j++; // such | a beautiful sunset
  while (j < toks.length) {
    const x = toks[j];
    if (x.lower === "'s" && x.pos === 'PART') return j + 1;
    if (x.pos === 'DET' || (x.pos === 'PRON' && POSS_DET.has(x.lower))) {
      // such a / quite a / all the / half the: a predeterminer before the article
      const pre = j === k + 1 && PREDET.has(toks[k].lower);
      if (!pre && (sawNoun || j > k)) break; // a new determiner starts a new phrase
      j++;
      continue;
    }
    if (x.pos === 'NUM' || (x.lower === "o'clock" && j > k)) {
      j++;
      continue;
    }
    // The longer you wait, the harder it gets: the + a comparative is one phrase
    if (x.pos === 'ADV' && j === k + 1 && toks[k].lower === 'the' && (x.form === 'comparative' || ['more', 'less'].includes(x.lower))) {
      j++;
      break;
    }
    if (x.pos === 'ADV') {
      // very old, more expensive: an adverb inside the phrase before an adjective
      let m = j;
      while (toks[m]?.pos === 'ADV') m++;
      if (!sawNoun && toks[m]?.pos === 'ADJ') {
        j = m;
        continue;
      }
      break;
    }
    if (x.pos === 'ADJ') {
      if (sawNoun) break;
      j++;
      continue;
    }
    if (x.pos === 'NOUN' || x.pos === 'PROPN') {
      if ((sawNoun || j > k) && DEICTIC_TIME.has(x.lower)) break; // about New York | yesterday, popular | today
      sawNoun = true;
      j++;
      continue;
    }
    // first-class tickets: hyphenated compounds come as word - word
    if (x.surface === '-' && !x.space && toks[j + 1] && !toks[j + 1].space && j > k) {
      j++;
      continue;
    }
    break;
  }
  return Math.max(j, k + 1);
}

// End (exclusive) of the verb group starting at k, and where its main verb is.
function vpEnd(toks, k) {
  let j = k;
  let main = -1;
  let last = -1;
  const take = () => (last = j++);
  while (j < toks.length) {
    const x = toks[j];
    const semi = SEMI.find((w) => seqAt(toks, j, w));
    // is used to make paper: after be, used is a passive, not the past habit
    const usedAfterBe = semi?.[0] === 'used' && j > k && toks.slice(k, j).some((t) => t.base === 'be');
    if (semi && !usedAfterBe && (semi[1] !== 'to' || isVerbish(toks[j + 2]) || toks[j + 2]?.pos === 'ADV')) {
      // has to go, is going to leave, had better hurry
      if (semi[0] === 'have' || semi[0] === 'has' || semi[0] === 'had' || semi[0] === 'having' || semi[0] === 'going' || semi[0] === 'used' || semi[0] === 'able' || semi[0] === 'supposed' || semi[0] === 'about' || semi[0] === 'ought' || semi[0] === 'got' || semi[1] !== 'to') {
        j += semi.length;
        last = j - 1;
        continue;
      }
    }
    if (x.lower === 'to' && x.pos === 'PART' && j === k) {
      take();
      continue;
    }
    if (x.pos === 'AUX') {
      take();
      continue;
    }
    // can either stay or…, will both sing and dance: the pair word sits inside the group
    if (['either', 'neither', 'both'].includes(x.lower) && j > k && isVerbish(toks[j + 1])) {
      j++;
      continue;
    }
    // gonna leave / gotta go: one verb group, like going to and have got to
    if (x.pos === 'VERB' && ['gonna', 'gotta'].includes(x.lower) && toks[j + 1]?.pos === 'VERB') {
      take();
      continue;
    }
    if (x.pos === 'VERB') {
      main = j;
      take();
      // got fired, get married: get + a past participle is a passive
      const nx = toks[j];
      if (x.base === 'get' && nx?.pos === 'VERB' && ['ed', 'pastpart'].includes(nx.form) && nx.base !== 'get') {
        main = j;
        take();
      }
      break;
    }
    if ((x.pos === 'ADV' || x.pos === 'PART') && (VP_ADV.has(x.lower) || NEG.has(x.lower)) && j > k) {
      // keep adverbs inside the group only when a verb follows (has never been)
      let m = j;
      while (toks[m] && (toks[m].pos === 'ADV' || toks[m].pos === 'PART') && (VP_ADV.has(toks[m].lower) || NEG.has(toks[m].lower))) m++;
      if (isVerbish(toks[m]) || toks[m]?.lower === 'to') {
        j = m;
        continue;
      }
      // is not / isn't (copula + negation, nothing after): negation stays
      if (toks.slice(j, m).some((t) => NEG.has(t.lower))) {
        j = m;
        last = m - 1;
      }
      break;
    }
    break;
  }
  if (main < 0) {
    // no main verb: the last auxiliary is the head (copula is / was, or an ellipsis)
    for (let m = j - 1; m >= k; m--) if (isVerbish(toks[m])) return { end: j, main: m };
    return { end: Math.max(j, k + 1), main: k };
  }
  // Phrasal particle: give up, pick (it) up, find out.
  const p = toks[j];
  if (p && PHRASAL_PARTICLES.has(p.lower) && ['ADP', 'ADV', 'PART'].includes(p.pos)) {
    const pair = `${toks[main].base} ${p.lower}`;
    const after = toks[j + 1];
    // (smoke in here: in + here is a place, not a particle)
    const nothingAfter = !after || isSym(after) || ['CCONJ', 'SCONJ', 'ADP'].includes(after.pos) || (after.pos === 'ADV' && !startsNP(toks, j + 1) && !(p.pos === 'ADP' && ADV_OBJECTS.has(after.lower)));
    const timeAfter = after && startsNP(toks, j + 1) && TIME_WORDS.has(toks[npEnd(toks, j + 1) - 1]?.lower);
    if ((PHRASAL_VERBS.has(pair) && !timeAfter) || nothingAfter) {
      p.phrasal = true;
      j++;
    }
  }
  return { end: j, main };
}

function headOf(type, toks) {
  const find = (pred) => {
    for (let m = toks.length - 1; m >= 0; m--) if (pred(toks[m])) return m;
    return -1;
  };
  let h = -1;
  if (type === 'NP' || type === 'PP') {
    h = find((t) => ['NOUN', 'PROPN', 'PRON', 'NUM'].includes(t.pos) && !(t.pos === 'PRON' && POSS_DET.has(t.lower) && t !== toks[toks.length - 1]));
    if (h < 0) h = find((t) => t.pos === 'ADJ' || t.pos === 'VERB');
  } else if (type === 'VP') h = find((t) => t.pos === 'VERB');
  if (type === 'VP' && h < 0) h = find((t) => t.pos === 'AUX');
  if (type === 'ADJP') h = find((t) => t.pos === 'ADJ');
  if (type === 'ADVP') h = find((t) => t.pos === 'ADV');
  if (h < 0) h = toks.findIndex((t) => !isSym(t));
  return Math.max(h, 0);
}

export function chunk(tokens) {
  const out = [];
  let pending = []; // opening quotes / brackets wait for the next phrase
  const push = (type, from, to, extra = {}) => {
    const toks = [...pending, ...tokens.slice(from, to)];
    pending = [];
    out.push({ type, tokens: toks, ...extra });
  };
  let k = 0;
  while (k < tokens.length) {
    const t = tokens[k];
    const prev = tokens[k - 1];
    if (isSym(t)) {
      if (OPENERS.test(t.surface) && (k === 0 || tokens[k - 1].space !== false || t.space) && tokens[k + 1] && !isSym(tokens[k + 1]) && (t.space || k === 0)) pending.push(t);
      else if (out.length) out[out.length - 1].tokens.push(t);
      else pending.push(t);
      k++;
      continue;
    }
    const sub = multiAt(tokens, k, MULTI_SUB);
    if (sub && !(sub[0] === 'as' && sub[1] === 'well')) {
      push('SBAR', k, k + sub.length, { marker: sub.join(' ') });
      k += sub.length;
      continue;
    }
    // in order to + verb: the marker of an infinitive
    if (seqAt(tokens, k, ['in', 'order', 'to']) || seqAt(tokens, k, ['so', 'as', 'to'])) {
      const { end } = vpEnd(tokens, k + 2);
      push('VP', k, end, { marker: tokens.slice(k, k + 2).map((x) => x.lower).join(' ') });
      k = end;
      continue;
    }
    const prep = multiAt(tokens, k, MULTI_PREP);
    if ((prep || t.pos === 'ADP') && !t.phrasal) {
      const len = prep ? prep.length : 1;
      const at = k + len;
      const marker = (prep || [t.lower]).join(' ');
      const nx = tokens[at];
      if (nx && nx.pos === 'VERB' && nx.form === 'ing') {
        // after leaving, by working hard
        const { end } = vpEnd(tokens, at);
        push('VP', k, end, { marker });
        k = end;
        continue;
      }
      if (nx && WH_WORDS.has(nx.lower) && !startsNP(tokens, at + 1)) {
        push('PP', k, at + 1, { marker, wh: true });
        k = at + 1;
        continue;
      }
      if (nx && startsNP(tokens, at)) {
        const end = npEnd(tokens, at);
        push('PP', k, end, { marker, poss: tokens[end - 1]?.lower === "'s" });
        k = end;
        continue;
      }
      // near here, until now, since then: a preposition before a place or time adverb
      if (nx && ((nx.pos === 'ADV' && ADV_OBJECTS.has(nx.lower)) || (t.lower === 'at' && ['least', 'most', 'all', 'once', 'first', 'last'].includes(nx.lower)))) {
        push('PP', k, at + 1, { marker });
        k = at + 1;
        continue;
      }
      // stranded: the house I live in / what are you looking at
      if (out.length && t.pos === 'ADP' && !prep) {
        t.stranded = true;
        out[out.length - 1].tokens.push(t);
        k++;
        continue;
      }
      push('PP', k, at, { marker });
      k = at;
      continue;
    }
    if (t.pos === 'CCONJ') {
      push('CONJ', k, k + 1);
      k++;
      continue;
    }
    if (t.pos === 'INTJ') {
      push('INTJ', k, k + 1);
      k++;
      continue;
    }
    // since 3 o'clock, before lunch, than me: a preposition when no verb follows its noun.
    if (t.pos === 'SCONJ' && PREP_LIKE.has(t.lower) && startsNP(tokens, k + 1)) {
      const end = npEnd(tokens, k + 1);
      if (!isVerbish(tokens[end])) {
        push('PP', k, end, { marker: t.lower });
        k = end;
        continue;
      }
    }
    // Don't touch that!: "that" with nothing after it is a pronoun
    if (t.pos === 'SCONJ' && t.lower === 'that' && (!tokens[k + 1] || isSym(tokens[k + 1]))) {
      push('NP', k, k + 1);
      k++;
      continue;
    }
    if (t.pos === 'SCONJ') {
      // "that" after a noun opens a relative clause: chunk it as WH
      const relThat = t.lower === 'that' && prev && ['NOUN', 'PROPN'].includes(prev.pos);
      push(relThat ? 'WH' : 'SBAR', k, k + 1, { marker: t.lower });
      k++;
      continue;
    }
    // when / where opening a time or place clause (When I arrived, …; I was asleep when
    // it rang) rather than a question or relative clause.
    if (['when', 'where', 'whenever', 'wherever'].includes(t.lower)) {
      // ("Where are you going?" she asked: quotes and brackets don't count)
      const isQuestion = [...tokens].reverse().find((x) => !/^[”"’')\]]$/.test(x.surface))?.surface === '?' && k === tokens.findIndex((x) => !isSym(x));
      const word = [...tokens.slice(0, k)].reverse().find((x) => !isSym(x)); // London, where…
      const relative = word && ((t.lower === 'when' && TIME_WORDS.has(word.lower)) || (t.lower === 'where' && ['NOUN', 'PROPN'].includes(word.pos)));
      const p2 = tokens[k - 2];
      const content = prev && ((prev.pos === 'VERB' && REPORTING.has(prev.base)) || (prev.pos === 'PRON' && p2?.pos === 'VERB' && (REPORTING.has(p2.base) || DITRANSITIVE.has(p2.base))) || prev.pos === 'ADP');
      if (!isQuestion && !relative && !content && !t.lower.startsWith('wh' + 'atever')) {
        push('SBAR', k, k + 1, { marker: t.lower });
        k++;
        continue;
      }
    }
    // Question and relative words. which / whose / what + noun is a noun phrase.
    if (WH_WORDS.has(t.lower) || (t.lower === 'that' && t.pos === 'PRON' && prev && (isNominal(prev) || prev.pos === 'ADP'))) {
      if (['which', 'whose', 'what', 'whichever', 'whatever'].includes(t.lower) && ['NOUN', 'ADJ'].includes(tokens[k + 1]?.pos)) {
        const end = npEnd(tokens, k + 1);
        push('NP', k, end, { wh: true });
        k = end;
        continue;
      }
      // how long / how much / how often
      if (t.lower === 'how' && ['ADJ', 'ADV'].includes(tokens[k + 1]?.pos)) {
        push('WH', k, k + 2, { marker: t.lower });
        k += 2;
        continue;
      }
      push('WH', k, k + 1, { marker: t.lower });
      k++;
      continue;
    }
    const toVerb = (m) => tokens[m]?.lower === 'to' && tokens[m].pos === 'PART' && (isVerbish(tokens[m + 1]) || (tokens[m + 1]?.pos === 'ADV' && isVerbish(tokens[m + 2])));
    // decided [not to go]: not / never before a to-infinitive belongs to it
    if (['not', 'never'].includes(t.lower) && toVerb(k + 1)) {
      const { end } = vpEnd(tokens, k + 1);
      push('VP', k, end);
      k = end;
      continue;
    }
    if (isVerbish(t) || toVerb(k)) {
      const { end } = vpEnd(tokens, k);
      push('VP', k, end);
      k = end;
      continue;
    }
    if (startsNP(tokens, k)) {
      // An adjective not followed by a noun is an adjective phrase (is very happy).
      let m = k;
      while (tokens[m]?.pos === 'ADV') m++;
      // (sure [what to do], not sure [where]: a question word after it doesn't start its noun)
      if (tokens[m]?.pos === 'ADJ' && (!startsNP(tokens, m + 1) || WH_WORDS.has(tokens[m + 1]?.lower)) && !['NOUN', 'PROPN', 'NUM'].includes(tokens[m + 1]?.pos)) {
        let end = m + 1;
        if (tokens[end]?.lower === 'enough') end++;
        push('ADJP', k, end);
        k = end;
        continue;
      }
      const end = npEnd(tokens, k);
      push('NP', k, end, { poss: tokens[end - 1]?.lower === "'s" });
      k = end;
      continue;
    }
    if (t.pos === 'ADV' || t.pos === 'PART') {
      let end = k + 1;
      while (tokens[end]?.pos === 'ADV') end++;
      if (tokens[end]?.pos === 'ADJ' && !startsNP(tokens, end + 1)) {
        push('ADJP', k, end + 1);
        k = end + 1;
        continue;
      }
      push('ADVP', k, end);
      k = end;
      continue;
    }
    push('NP', k, k + 1);
    k++;
  }
  if (pending.length && out.length) out[out.length - 1].tokens.push(...pending);
  return out.map((c, id) => {
    // the woman [whose car] was stolen: whose + noun opens a relative clause
    if (c.type === 'NP' && c.tokens[0].lower === 'whose') c.wh = true;
    // popular (today): an adjective left on its own is an adjective phrase
    if (c.type === 'NP' && c.tokens.filter((t) => !isSym(t)).every((t) => t.pos === 'ADJ')) c.type = 'ADJP';
    const head = headOf(c.type, c.tokens);
    return {
      id,
      ...c,
      head, // index into tokens
      text: joinText(c.tokens),
      start: c.tokens[0].start,
      end: c.tokens[c.tokens.length - 1].end,
    };
  });
}

const joinText = (toks) => toks.map((t, k) => (k && t.space ? ' ' : '') + t.surface).join('');

// Tokens without punctuation.
export const coreTokens = (b) => {
  const core = b.tokens.filter((t) => !isSym(t));
  return core.length ? core : b.tokens;
};
export const headToken = (b) => b.tokens[b.head];
