// What each phrase is doing in the sentence (subject, object, complement, place,
// time, a clause describing a noun…) plus which phrase it attaches to (dep).
//
// Japanese marks roles with particles; English mostly with word order and
// prepositions. So roles here come from position around each verb group (the noun
// phrase before it is its subject, the ones after are objects or complements), from
// the preposition that opens a phrase, and from the word that opens a clause
// (because, who, that…). Like Reibun, it's a teaching heuristic, not a parser:
// ambiguous sentences get the most common reading.

import { coreTokens } from './phrases.js';
import { verbGroup } from './verbgroup.js';
import { IRREGULAR, LINKING, REPORTING, DITRANSITIVE, OBJECT_COMPLEMENT, TIME_WORDS, LINKING_ADVERBS, SUBORDINATORS, TAKES_INFINITIVE, TAKES_GERUND, PERSONAL_PRONOUNS, ADJ_PREPS, VERB_PREPS } from './lexicon.js';

const R = (ja, en, tone, hintJa, hintEn) => ({ ja, en, tone, hint: { ja: hintJa, en: hintEn } });
export const ROLES = {
  subject: R('主語', 'Subject', 'subject', '動作・状態の主体。英語では動詞の前に置かれる。', 'Who or what does the action or is described. In English it comes before the verb.'),
  expletive: R('形式主語（there / it）', 'Dummy subject', 'other', 'There is / It is の there・it。意味上の主語は動詞の後にある。', 'There or it filling the subject slot; the real subject comes after the verb.'),
  object: R('目的語', 'Object', 'object', '動作を受けるもの（〜を）。動詞の直後に置かれる。', 'What the action is done to. It comes straight after the verb.'),
  indirect: R('間接目的語', 'Indirect object', 'object', '「誰に」に当たる目的語。give me a book の me。', 'Who receives something: me in "give me a book". It comes before the direct object.'),
  complement: R('補語', 'Complement', 'topic', '主語や目的語が「何か・どんなか」を説明する語（be・become などの後）。', 'Says what the subject (or object) is or becomes, after be, become, seem, call…'),
  agent: R('動作主（by）', 'By whom', 'subject', '受動態の by: 実際にその動作をした人・もの。', 'With a passive verb, by marks who or what actually did it.'),
  time: R('時', 'Time', 'case', 'いつ・どのくらいの間（in 2020, on Monday, for two hours, yesterday）。', 'When or how long: in 2020, on Monday, for two hours, yesterday.'),
  place: R('場所', 'Place', 'case', 'どこで・どこに（in, at, on, under, near…）。', 'Where: in, at, on, under, near…'),
  direction: R('方向・相手', 'To / towards', 'case', 'to, into, towards: 行き先・向かう相手。', 'Where to, or to whom: to, into, towards.'),
  source: R('起点', 'From', 'case', 'from, out of: 出どころ・起点。', 'Where from: from, out of.'),
  with: R('同伴・道具', 'With', 'case', 'with / without: 一緒にいる相手、または道具・手段。', 'With or without: who you are with, or the tool you use.'),
  means: R('手段（by）', 'By (means)', 'case', 'by: 手段・方法（by bus, by working hard）。', 'How: by bus, by email.'),
  about: R('話題', 'About', 'case', 'about, regarding: 何についてか。', 'What it is about: about, regarding.'),
  comparison: R('比較', 'Compared to', 'case', 'than, as, like: 比べる対象。', 'What it is compared with: than, as, like.'),
  purpose: R('目的・受益', 'For', 'case', 'for: 目的・誰のためか。', 'For: the purpose, or who it is for.'),
  reason: R('原因', 'Because of', 'case', 'because of, due to: 原因・理由。', 'The cause: because of, due to, thanks to.'),
  condition: R('条件（〜がなければ）', 'Condition', 'case', 'but for / were it not for: 〜がなければ（but for your help ＝ あなたの助けがなかったら）。', 'But for, were it not for: what everything depended on (but for your help = if you hadn’t helped).'),
  concession: R('譲歩', 'Despite', 'case', 'despite, in spite of: 〜にもかかわらず。', 'Despite, in spite of: even with this.'),
  possessive: R('所有・名詞の修飾', 'Describes noun', 'modifier', "'s や of: 次（または前）の名詞の持ち主・内容を示す。", "'s or of: whose it is, or what the noun is of."),
  modifier: R('名詞の修飾', 'Describes noun', 'modifier', '直前の名詞を説明する語句・節（関係詞節など）。英語では名詞の後ろから修飾することが多い。', 'A phrase or clause describing a noun. In English these usually come after the noun (the book [that I read]).'),
  adverbial: R('副詞的修飾', 'Describes action', 'modifier', 'どのように・どのくらい・いつ動作が起こるかを説明する。', 'Says how, how much or how often the action happens.'),
  verbcomp: R('動詞の補部', 'Completes verb', 'clause', 'want to go の to go、enjoy swimming の swimming、look for my keys の for my keys など、前の動詞を完成させる部分。', 'A to-infinitive, -ing form or phrase completing the verb before it: want [to go], enjoy [swimming], look [for my keys], listen [to music].'),
  adjcomp: R('形容詞の補部', 'Completes adjective', 'clause', 'afraid of dogs の of dogs、be used to the noise の to the noise など、happy to help の to help など、前の形容詞を完成させる部分。', 'A phrase completing the adjective before it: afraid [of dogs], used [to the noise], happy [to help].'),
  clause: R('従属節', 'Linked clause', 'clause', 'because, if, when などで主節につながる節（理由・条件・時など）。', 'A clause linked to the main clause by because, if, when…: the reason, condition or time.'),
  quote: R('内容の節', 'Content clause', 'clause', 'say, think, know などの内容を表す節（that 節・wh 節）。', 'What is said, thought or known: the clause after say, think, know (often with that).'),
  relative: R('関係詞', 'Relative word', 'clause', 'who, which, that: 前の名詞を受けて、その名詞を説明する節を始める。', 'Who, which, that: stands for the noun before it and opens a clause describing it. What (what she said) stands for "the thing that".'),
  question: R('疑問詞', 'Question word', 'clause', 'what, where, why…: 何を尋ねているか。', 'What, where, why…: what is being asked.'),
  subordinator: R('接続詞（従属）', 'Linking word', 'clause', '従属節を始める語（because, if, when…）。', 'Opens a linked clause: because, if, when…'),
  coordinator: R('接続詞（等位）', 'And / but / or', 'other', 'and, but, or: 同じ種類の語句・節をつなぐ。', 'And, but, or: joins words or clauses of the same kind.'),
  conjunction: R('つなぎの副詞', 'Connector', 'clause', 'However, Therefore など: 前の文とこの文をつなぐ。', 'However, therefore…: connects this sentence to the one before.'),
  aux: R('助動詞（倒置）', 'Helper verb (inverted)', 'predicate', '疑問文や Never have I… などの倒置では、助動詞が主語の前に出る。', 'In questions (Did you…? Can she…?) and after never, rarely… (Never have I…), the helper verb moves in front of the subject.'),
  predicate: R('述語動詞', 'Predicate', 'predicate', '文の中心となる動詞（句）。', 'The core of the sentence: its main verb group.'),
  interjection: R('間投詞', 'Interjection', 'other', '感動・応答・呼びかけ。', 'An exclamation, answer or call.'),
  noun: R('名詞句', 'Noun phrase', 'other', '役割がはっきりしない名詞句（呼びかけなど）。', 'A noun phrase whose role isn’t clear from position (a name being called…).'),
};

export const ROLE_TONES = ['topic', 'subject', 'object', 'case', 'modifier', 'clause', 'predicate', 'other'];

// Words that link clauses, with their meaning (subordinators, coordinators, to).
export const CONNECTORS = {
  ...SUBORDINATORS,
  and: { ja: '並列・追加（そして）', en: 'and: adds' },
  but: { ja: '逆接（しかし）', en: 'but: contrast' },
  or: { ja: '選択（または）', en: 'or: alternative' },
  so: { ja: '結果（だから）', en: 'so: result' },
  yet: { ja: '逆接（それでも）', en: 'yet: contrast' },
  nor: { ja: '否定の並列（〜もまた…ない）', en: 'nor: and not' },
  to: { ja: '目的（〜するために）', en: 'to-infinitive: purpose (in order to)' },
  'in order': { ja: '目的（〜するために）', en: 'in order to: purpose' },
  'so as': { ja: '目的（〜するために）', en: 'so as to: purpose' },
  'the … the': { ja: '比例（〜すればするほど…）', en: 'the more …, the more …: two things changing together' },
  'so … that': { ja: '結果（とても〜なので…）', en: 'so … that: the result' },
  'it … that': { ja: '強調構文（〜なのは…だ）', en: 'it is … that: puts the part before that in focus' },
  '-ing': { ja: '分詞構文（〜して・〜しながら）', en: 'participle clause: while, as, because…' },
  after: { ja: '時（〜した後で）', en: 'after' },
  before: { ja: '時（〜する前に）', en: 'before' },
  by: { ja: '手段（〜することによって）', en: 'by: means' },
  without: { ja: '〜せずに', en: 'without' },
  'as soon as': { ja: '〜するとすぐに', en: 'as soon as' },
  'as long as': { ja: '〜する限り・〜さえすれば', en: 'as long as: condition' },
  'even though': { ja: '譲歩（〜にもかかわらず）', en: 'even though: concession' },
  'even if': { ja: '譲歩の条件（たとえ〜でも）', en: 'even if' },
  'so that': { ja: '目的（〜するように）', en: 'so that: purpose' },
  'in case': { ja: '〜する場合に備えて', en: 'in case: precaution' },
  'as if': { ja: 'まるで〜のように', en: 'as if' },
  'as though': { ja: 'まるで〜のように', en: 'as though' },
  'now that': { ja: '今や〜なので', en: 'now that: reason' },
  'provided that': { ja: '〜という条件で', en: 'provided that: condition' },
};

const PREP_ROLE = {
  of: 'possessive',
  by: 'means',
  to: 'direction', into: 'direction', onto: 'direction', towards: 'direction', toward: 'direction',
  from: 'source', 'out of': 'source', 'away from': 'source',
  with: 'with', without: 'with',
  about: 'about', regarding: 'about', concerning: 'about', 'as for': 'about',
  than: 'comparison', like: 'comparison', as: 'comparison', unlike: 'comparison',
  for: 'purpose',
  during: 'time', since: 'time', until: 'time', till: 'time', before: 'time', after: 'time', throughout: 'time', within: 'time',
  'because of': 'reason', 'due to': 'reason', 'thanks to': 'reason',
  despite: 'concession', 'in spite of': 'concession',
  'instead of': 'adverbial', 'such as': 'modifier', 'as well as': 'with', 'in addition to': 'with', 'apart from': 'adverbial', 'according to': 'source', 'in terms of': 'about', 'on behalf of': 'purpose', 'regardless of': 'concession',
};
const PLACE_PREPS = new Set(['in', 'at', 'on', 'under', 'over', 'behind', 'near', 'between', 'among', 'across', 'through', 'along', 'around', 'above', 'below', 'beside', 'inside', 'outside', 'against', 'past', 'beyond', 'opposite', 'next to', 'in front of', 'on top of', 'up', 'down', 'off', 'beneath', 'underneath', 'upon', 'close to', 'ahead of', 'round', 'via']);

const PLACE_ADVERBS = new Set(['here', 'there', 'everywhere', 'somewhere', 'anywhere', 'nowhere', 'abroad', 'upstairs', 'downstairs', 'outside', 'inside', 'nearby', 'overseas']);
// Verbs whose if / whether clause is what is asked or known (I wonder if…)
const ASKS = new Set(['wonder', 'ask', 'see', 'check', 'know', 'doubt', 'decide', 'enquire', 'inquire', 'care', 'remember', 'forget', 'understand', 'question']);
// Words that, put first, make the helper or be come before the subject (Never have I…)
const INVERTS = new Set(['so', 'such', 'not', 'never', 'rarely', 'seldom', 'little', 'hardly', 'scarcely', 'barely', 'nowhere', 'only', 'neither', 'nor', 'no']);
const isVP = (c) => c?.type === 'VP' && !c.fronted;
// afraid [of dogs], used [to getting up]: the phrase after an adjective that takes it
const completesAdj = (prev, marker) => prev?.type === 'ADJP' && ADJ_PREPS.get(prev.tokens[prev.head]?.lower)?.includes(marker);
const isNP = (c) => c?.type === 'NP' && !c.wh && !c.theComp;
const headTok = (c) => c.tokens[c.head];
const endsWithComma = (c) => c.tokens?.[c.tokens.length - 1]?.surface === ',';
const BOUNDARY = new Set(['SBAR', 'WH']);

function isTimeNP(c) {
  const core = coreTokens(c).filter((t) => !c.marker || !c.marker.split(' ').includes(t.lower));
  const h = headTok(c);
  if (core.some((t) => ['DATE', 'TIME', 'DURATION'].includes(t.ent) && t.pos !== 'ADP')) return true;
  // more time, no time, enough time: an amount of time is a thing you have, not when
  if (c.type === 'NP' && ['more', 'less', 'enough', 'much', 'no', 'any', 'plenty', 'little', 'some'].includes(core[0]?.lower)) return false;
  // a present, the future: as a noun phrase these are things (the time is at present, in the future)
  if (c.type === 'NP' && ['present', 'past', 'future'].includes(h?.lower)) return false;
  if (h && TIME_WORDS.has(h.lower)) return true;
  if (h && h.pos === 'NUM' && /^(1[5-9]|20)\d\d$/.test(h.lower)) return true; // in 1990
  return false;
}

// Fixed phrases that look like places or times but say how: in common, at least…
const IDIOM_PP = new Map(Object.entries({
  'in common': 'adverbial', 'in general': 'adverbial', 'in particular': 'adverbial', 'in fact': 'adverbial', 'at least': 'adverbial', 'at all': 'adverbial', 'at most': 'adverbial',
  'in advance': 'time', 'at once': 'time', 'at first': 'time', 'at last': 'time', 'in time': 'time', 'on time': 'time', 'at present': 'time',
  'on purpose': 'adverbial', 'by chance': 'adverbial', 'by accident': 'adverbial', 'by mistake': 'adverbial', 'in person': 'adverbial', 'in public': 'adverbial', 'in private': 'adverbial',
  'in charge': 'adverbial', 'in a hurry': 'adverbial', 'on foot': 'means', 'by heart': 'adverbial', 'in love': 'adverbial', 'in trouble': 'adverbial', 'in danger': 'adverbial',
}));

function ppRole(c, vp) {
  const m = c.marker;
  const idiom = IDIOM_PP.get(coreTokens(c).map((t) => t.lower).join(' '));
  if (idiom) return idiom;
  // under no circumstances, in no way, on no account: how strongly, not where
  if (coreTokens(c).some((t) => t.lower === 'no') && ['circumstances', 'circumstance', 'account', 'way', 'condition', 'case'].includes(headTok(c)?.lower)) return 'adverbial';
  if (m === 'by' && vp?.vg?.passive) return 'agent';
  if (m === 'by' && isTimeNP(c)) return 'time'; // by next year: a deadline
  if (m === 'for' && isTimeNP(c)) return 'time';
  if (['in', 'at', 'on'].includes(m) && isTimeNP(c)) return 'time';
  if (PREP_ROLE[m]) return PREP_ROLE[m];
  if (PLACE_PREPS.has(m)) return 'place';
  return 'adverbial';
}

// Index of the verb group a chunk at k belongs with: the nearest one before it in the
// same clause, else the next one.
function ownerVP(chunks, k) {
  for (let j = k - 1; j >= 0; j--) {
    const c = chunks[j];
    if (isVP(c)) return j;
    if (BOUNDARY.has(c.type) || (c.type === 'CONJ' && j < k - 1)) break;
  }
  for (let j = k + 1; j < chunks.length; j++) if (isVP(chunks[j])) return j;
  return -1;
}

function setRole(b, role, dep, info = {}) {
  b.role = role;
  b.dep = dep;
  b.roleInfo = { ...b.roleInfo, ...info };
}

// Adds b.role / b.roleInfo / b.dep (index of the chunk it attaches to, -1 for the
// root) and b.vg (verb-group analysis) to each chunk.
export function assignRoles(chunks, { question = false } = {}) {
  for (const b of chunks) {
    b.role = null;
    b.dep = -1;
    b.roleInfo = {};
    b.vg = b.type === 'VP' ? verbGroup(b) : null;
  }

  // The more you practise, the better you get: "the" + a comparative opening each half
  // says how much; it isn't a subject or object.
  const COMPARATIVES = new Set(['more', 'less', 'fewer', 'better', 'worse', 'further', 'farther']);
  chunks.forEach((b, k) => {
    const t = coreTokens(b);
    if (b.type === 'NP' && t.length === 2 && t[0].lower === 'the' && (COMPARATIVES.has(t[1].lower) || t[1].form === 'comparative') && (k === 0 || endsWithComma(chunks[k - 1]))) b.theComp = true;
  });
  const theComps = chunks.map((c, k) => (c.theComp ? k : -1)).filter((k) => k >= 0);

  // Questions: a helper verb in front of the subject (Did | you | see…?). The verb
  // group is read with the helper put back.
  chunks.forEach((b, k) => {
    if (b.type !== 'VP') return;
    const onlyAux = coreTokens(b).every((t) => t.pos === 'AUX' || ['not', "n't"].includes(t.lower));
    const subj = chunks[k + 1];
    // Had it [not] been for…, Should you not need it…: not between the subject and the verb
    const neg = chunks[k + 2]?.type === 'ADVP' && coreTokens(chunks[k + 2]).every((t) => ['not', 'never'].includes(t.lower)) ? chunks[k + 2] : null;
    const main = chunks[k + (neg ? 3 : 2)];
    // (not after its own subject: I had [my hair] cut, There are [two cats] sleeping)
    if (onlyAux && !isNP(chunks[k - 1]) && isNP(subj) && main?.type === 'VP' && main.vg && coreTokens(main).every((t) => t.pos !== 'AUX' || ['being', 'been', 'be', 'have'].includes(t.lower)) && (['base', 'ing', 'pastpart', 'ed'].includes(headTok(main).form) || headTok(main).lower === headTok(main).base || IRREGULAR.get(headTok(main).base)?.pp.includes(headTok(main).lower))) {
      b.fronted = true;
      // No sooner had we [sat]…: after a fronted have, sat / put is the participle
      const mh = headTok(main);
      if (headTok(b).base === 'have' && mh.form === 'past' && IRREGULAR.get(mh.base)?.pp.includes(mh.lower)) mh.form = 'pastpart';
      main.vg = verbGroup(main, [...coreTokens(b), ...(neg ? coreTokens(neg) : [])]);
      b.vg = null; // the helper is read as part of the main verb's group
      // Had I known, … / Should you need help, …: an inverted condition, not a question
      if (!question && k === 0 && ['had', 'should', 'were'].includes(headTok(b).lower) && chunks.slice(k + 2).some((c, m) => endsWithComma(c) && chunks.slice(k + 3 + m).some(isVP))) main.invertedIf = true;
      // Not only did he… / Never have I…: inversion after a fronted phrase, not a question
      else if (question || k === 0 || ['WH'].includes(chunks[k - 1].type) || chunks[k - 1].wh) main.vg.question = true;
      setRole(b, 'aux', main.id);
      if (neg) setRole(neg, 'adverbial', main.id);
    }
  });

  const vps = chunks.map((c, k) => (isVP(c) ? k : -1)).filter((k) => k >= 0);
  // The noun phrase that opens a parenthesis of participles (NP, participle…, verb) ending
  // right before chunk k, where the participle at j is inside it; -1 if there is none.
  const parenStart = (k) => {
    if (!endsWithComma(chunks[k - 1] || {})) return -1;
    const inside = (x) => (x.type === 'VP' ? !!x.vg?.nonFinite : ['PP', 'NP', 'CONJ', 'ADVP', 'ADJP'].includes(x.type) && !x.wh);
    for (let m = k - 2; m >= 0; m--) {
      if (isNP(chunks[m]) && endsWithComma(chunks[m]) && chunks[m + 1].type === 'VP' && chunks[m + 1].vg?.nonFinite) return chunks.slice(m + 1, k).every(inside) ? m : -1;
      if (!inside(chunks[m])) return -1;
    }
    return -1;
  };

  // written in 1920 and [translated] into…: an -ed verb joined by and / or to a
  // participle is a participle too
  vps.forEach((k, n) => {
    const g = chunks[k].vg;
    const before = chunks[vps[n - 1]]?.vg;
    const h = headTok(chunks[k]);
    if (n === 0 || !g?.finite || g.steps.length || chunks[k - 1]?.type !== 'CONJ' || !['and', 'or'].includes(headTok(chunks[k - 1]).lower) || before?.nonFinite !== 'pastpart') return;
    if (!(['past', 'ed', 'pastpart'].includes(h.form) && (/ed$/.test(h.lower) || IRREGULAR.get(h.base)?.pp.includes(h.lower)))) return;
    g.finite = false;
    g.nonFinite = 'pastpart';
    g.time = null;
    h.form = 'pastpart';
  });

  // --- Clauses: each verb group's introducer and subject -----------------------
  const clauseOf = new Map(); // vp index → { intro, subject }
  for (const k of vps) {
    const vp = chunks[k];
    let intro = -1;
    let from = 0;
    // The children, [having eaten], went… / The book, [written in 1920 and translated…],
    // remains…: participles set off by commas sit between the subject and its verb
    const parenSubject = parenStart(k);
    let appositive = -1;
    for (let j = parenSubject >= 0 ? parenSubject - 1 : k - 1; j >= 0; j--) {
      const c = chunks[j];
      if (isVP(c)) {
        from = j + 1;
        break;
      }
      if (BOUNDARY.has(c.type) || (c.type === 'PP' && c.wh)) {
        intro = j;
        from = j + 1;
        break;
      }
      // the woman [whose car] was stolen, I know [which bus] goes there: a wh noun phrase
      // opens the clause and can be its subject
      if (c.type === 'NP' && c.wh && j > 0) {
        intro = j;
        from = j;
        break;
      }
      if (c.type === 'CONJ') {
        intro = j;
        from = j + 1;
        break;
      }
    }
    let subject = -1;
    // Is [he] happy?  — be or a helper verb first, the subject after it
    const startsClause = from === k && (k === 0 || ['WH', 'SBAR'].includes(chunks[k - 1]?.type) || (chunks[k - 1]?.type === 'NP' && chunks[k - 1].wh));
    const onlyHelper = coreTokens(vp).every((t) => t.pos === 'AUX' || ['not', "n't"].includes(t.lower));
    if (question && startsClause && vp.vg?.finite && isNP(chunks[k + 1]) && onlyHelper) {
      clauseOf.set(k, { intro, subject: k + 1, from, inverted: true });
      continue;
    }
    // Were it not for…, / Had it not been for…,: an inverted condition with no other verb
    if (!question && k === 0 && ['were', 'had'].includes(headTok(vp).lower) && isNP(chunks[k + 1]) && onlyHelper && chunks.slice(k + 1).some(endsWithComma)) {
      vp.invertedIf = true;
      clauseOf.set(k, { intro, subject: k + 1, from, inverted: true });
      continue;
    }
    // So tired was she…, Such was his anger…, Not only is he rich…: after a fronted
    // phrase, be comes before its subject
    const fronted = chunks.slice(from, k);
    const opener = fronted.length ? coreTokens(fronted[0]).map((t) => t.lower) : [];
    if (!question && onlyHelper && vp.vg?.verb === 'be' && isNP(chunks[k + 1]) && from === 0 && fronted.every((c) => ['ADJP', 'ADVP', 'PP'].includes(c.type)) && (INVERTS.has(opener[0]) || opener[1] === 'no')) {
      clauseOf.set(k, { intro, subject: k + 1, from, inverted: true });
      continue;
    }
    if (vp.vg?.finite) {
      // the fronted helper's subject sits between the helper and the verb
      const fr = parenSubject >= 0 ? parenSubject : chunks[k - 2]?.fronted ? k - 1 : chunks[k - 3]?.fronted && chunks[k - 1]?.role === 'adverbial' && chunks[k - 1].dep === k ? k - 2 : -1;
      if (fr >= 0) subject = fr;
      else {
        for (let j = k - 1; j >= from; j--) {
          const c = chunks[j];
          if (c.fronted) continue;
          // (need it, return it: a noun phrase closed by a comma after a verb is its object)
          if (isNP(c) && endsWithComma(c) && j === k - 1 && isVP(chunks[j - 1])) break;
          if (isNP(c) && !c.poss && !isTimeNP(c)) {
            subject = j;
            // My brother, [a doctor], works…: a noun phrase between commas after another
            // describes it; the first is the subject
            const a = chunks[j - 1];
            if (endsWithComma(c) && j === k - 1 && j - 1 >= from && isNP(a) && endsWithComma(a) && !a.poss && chunks[j - 2]?.type !== 'CONJ' && ![a, c].some((x) => headTok(x).pos === 'NUM')) {
              appositive = j;
              subject = j - 1;
              break;
            }
            // the earliest noun phrase of a run (The book [on the table] is…)
            for (let m = j - 1; m >= from; m--) {
              const d = chunks[m];
              if (isNP(d) && !d.poss && !isTimeNP(d) && m + 1 < j && chunks.slice(m + 1, j).every((x) => x.type === 'PP' || x.poss)) subject = m;
              else if (!(d.type === 'PP' || d.poss || d.type === 'ADVP')) break;
            }
            break;
          }
          if (c.type === 'NP' && c.wh) {
            subject = j;
            break;
          }
        }
        // Time flies / Last week was busy: with no other candidate, a time phrase right
        // before the verb is its subject (Yesterday, I… has I as the subject instead).
        const before = chunks[k - 1];
        if (subject < 0 && k - 1 === from && (from === 0 || intro >= 0) && isNP(before) && !before.poss && isTimeNP(before) && !endsWithComma(before) && !question) subject = k - 1;
      }
    }
    clauseOf.set(k, { intro, subject, from, appositive });
  }

  // will sing and [dance], has washed and [dried]: a verb joined by and / or, with no
  // subject or helper of its own, shares the helpers of the verb before it
  for (const k of vps) {
    const cl = clauseOf.get(k);
    const g = chunks[k].vg;
    const intro = chunks[cl.intro];
    const prev = chunks[vps.filter((v) => v < k).pop()];
    if (!g || g.steps.length || cl.subject >= 0 || intro?.type !== 'CONJ' || !['and', 'or'].includes(headTok(intro).lower) || !prev?.vg?.finite) continue;
    const helpers = coreTokens(prev).filter((t) => t.pos === 'AUX' && !['not', "n't"].includes(t.lower));
    if (!helpers.length || !prev.vg.steps.some((x) => ['modal', 'perfect', 'progressive', 'passive', 'semi'].includes(x.id))) continue;
    // (the first reading made dried a past; after has it may be the participle again)
    const h = headTok(chunks[k]);
    const was = h.form;
    if (was === 'past' && (/ed$/.test(h.lower) || IRREGULAR.get(h.base)?.pp.includes(h.lower))) h.form = 'ed';
    const shared = verbGroup(chunks[k], helpers);
    if (shared && shared.steps.length) {
      chunks[k].vg = shared;
      chunks[k].sharedHelpers = true;
    } else h.form = was;
  }

  // made [me] laugh, let them go, saw him leave: an object plus a bare infinitive.
  const OBJ = new Set(['me', 'him', 'her', 'us', 'them']);
  const BARE = new Set(['make', 'let', 'help', 'have', 'see', 'watch', 'hear', 'feel', 'notice', 'bid']);
  for (const k of vps) {
    const cl = clauseOf.get(k);
    const vg = chunks[k].vg;
    const prev = vps.filter((v) => v < k).pop();
    if (!vg?.finite || vg.steps.length || vg.form !== 'base' || cl.intro >= 0 || cl.subject !== k - 1 || prev !== k - 2) continue;
    // have our kitchen painted / get the car fixed: the participle completes have / get
    const pp = ['past', 'ed', 'pastpart'].includes(headTok(chunks[k]).form) || IRREGULAR.get(vg.verb)?.pp.includes(headTok(chunks[k]).lower); // cut, put
    if (['have', 'get'].includes(chunks[prev].vg?.verb) && pp) {
      vg.finite = false;
      vg.nonFinite = 'pastpart';
      vg.time = null;
      vg.causative = true;
      headTok(chunks[k]).form = 'pastpart';
      cl.subject = -1;
      continue;
    }
    if (BARE.has(chunks[prev].vg?.verb) || OBJ.has(headTok(chunks[cl.subject]).lower)) {
      vg.finite = false;
      vg.nonFinite = 'bare';
      vg.time = null;
      cl.subject = -1;
    }
  }

  // Reduced relative clauses: The house [I live in] is old. A noun phrase, then a
  // clause with its own subject, then a verb with no subject of its own.
  for (const k of vps) {
    const cl = clauseOf.get(k);
    if (cl.subject >= 0 || !chunks[k].vg?.finite || cl.intro >= 0) continue;
    const prevVp = vps.filter((v) => v < k).pop();
    if (prevVp == null) continue;
    const pcl = clauseOf.get(prevVp);
    if (pcl.intro >= 0 || pcl.subject < 1) continue;
    const ante = pcl.subject - 1;
    if (isNP(chunks[ante]) && !chunks[ante].poss && chunks[prevVp].vg?.finite) {
      pcl.reduced = ante;
      cl.subject = ante;
    }
  }

  // …and after the verb: This is the best film [I have ever seen]. A noun phrase after
  // a verb, then a new subject and verb with no linking word: the clause describes the
  // noun. Not after tell / ask… (I told the boy [I was tired] is what was told).
  const TELLS = new Set(['tell', 'ask', 'show', 'promise', 'warn', 'remind', 'teach', 'inform', 'assure', 'convince', 'persuade']);
  for (const k of vps) {
    const cl = clauseOf.get(k);
    if (cl.intro >= 0 || cl.subject < 1 || cl.reduced != null || !chunks[k].vg?.finite) continue;
    const prevVp = vps.filter((v) => v < k).pop();
    const ante = cl.subject - 1;
    const a = chunks[ante];
    if (prevVp == null || ante <= prevVp || !isNP(a) || !['NOUN', 'PROPN'].includes(headTok(a).pos) || a.poss || endsWithComma(a) || isTimeNP(a) || PERSONAL_PRONOUNS.has(headTok(a).lower)) continue;
    if (!chunks[prevVp].vg || TELLS.has(chunks[prevVp].vg.verb) || chunks.slice(prevVp + 1, ante).some((c) => !['NP', 'PP', 'ADJP', 'ADVP'].includes(c.type))) continue;
    cl.reduced = ante;
  }

  // --- The main predicate ----------------------------------------------------
  // so + adjective / adverb, or such: the start of so … that, such … that
  const startsSoSuch = (c) => {
    const t = coreTokens(c);
    return (t[0]?.lower === 'so' && ['ADJ', 'ADV'].includes(t[1]?.pos) && t[1].lower !== 'that') || (t[0]?.lower === 'such' && c.type !== 'VP');
  };
  // It + be (+ not) + the focus + that / who: where a cleft's clause starts. The focus is
  // a place, time, name or pronoun phrase (It is a pity that… is not a cleft), or any
  // noun phrase before who.
  const cleftAt = (() => {
    const [it, be] = chunks;
    if (!it || !isNP(it) || headTok(it).lower !== 'it' || !isVP(be) || be.vg?.verb !== 'be' || be.vg.passive || coreTokens(be).some((t) => t.pos === 'VERB')) return -1;
    const i = chunks.findIndex((c, m) => m > 2 && ['that', 'who'].includes(coreTokens(c)[0]?.lower) && ['WH', 'SBAR'].includes(c.type));
    if (i < 0) return -1;
    const focus = chunks.slice(2, i);
    if (!focus.every((c) => ['NP', 'PP', 'ADVP'].includes(c.type) && !c.wh)) return -1;
    const who = coreTokens(chunks[i])[0].lower === 'who';
    return focus.every((c) => who || c.type !== 'NP' || isTimeNP(c) || ['PROPN', 'PRON'].includes(headTok(c).pos)) ? i : -1;
  })();
  // It + be (or seem…) + an adjective or noun phrase + that: where the real subject starts
  const extraposedAt = (() => {
    const [it, be, comp, that] = chunks;
    if (cleftAt >= 0 || !it || !isNP(it) || headTok(it).lower !== 'it' || !isVP(be) || !['be', 'seem', 'appear'].includes(be.vg?.verb) || be.vg.passive) return -1;
    if (!comp || !(comp.type === 'ADJP' || (isNP(comp) && !isTimeNP(comp))) || !that || coreTokens(that)[0]?.lower !== 'that' || !['WH', 'SBAR'].includes(that.type)) return -1;
    return 3;
  })();
  const kindOfClause = (k) => {
    const cl = clauseOf.get(k);
    const vp = chunks[k];
    if (cl.reduced != null) return 'relative';
    if (vp.invertedIf) return 'inverted-if';
    // written in 1920 and [translated]: non-finite verbs can be joined like clauses
    if (!vp.vg?.finite) return chunks[cl.intro]?.type === 'CONJ' && chunks[vps.filter((v) => v < k).pop()]?.vg?.nonFinite ? 'coord' : 'nonfinite';
    const intro = chunks[cl.intro];
    if (!intro) return 'main';
    if (intro.type === 'CONJ') return 'coord';
    const word = coreTokens(intro)[0]?.lower;
    if (word === 'that' || word === 'who') {
      // It was [in Paris] that they met: a cleft puts the part before that in focus;
      // the clause isn't describing it
      if (cl.intro === cleftAt) return 'cleft';
      // It is a pity [that he left], It's important [that you rest]: "it" stands in for the
      // clause, the real subject
      if (word === 'that' && cl.intro === extraposedAt) return 'extraposed';
      // so tired that…, such a mess that…: the clause says what resulted
      const pv = vps.filter((v) => v < k).pop();
      if (word === 'that' && pv != null && chunks.slice(clauseOf.get(pv).from, cl.intro).some(startsSoSuch)) return 'result';
      // the fact [that he lied]: after these nouns a complete clause is what the noun says
      const noun = chunks[cl.intro - 1];
      if (word === 'that' && isNP(noun) && cl.subject >= 0 && ['fact', 'possibility', 'belief', 'impression', 'rumour', 'rumor', 'likelihood', 'notion', 'assumption', 'evidence', 'sign'].includes(headTok(noun).lower)) return 'content-noun';
    }
    if (intro.type === 'WH' || (intro.type === 'NP' && intro.wh) || (intro.type === 'PP' && intro.wh)) {
      const before = chunks[cl.intro - 1];
      // Whatever happens, I will…: an -ever clause set off by a comma is a concession
      const nextVp = vps.find((v) => v > k);
      if (/ever$/.test(headTok(intro).lower) && nextVp != null && chunks.slice(k, nextVp).some(endsWithComma)) return 'adverbial';
      if (!before || (before.type === 'ADVP' && cl.intro === 1)) return 'wh-main';
      // Take [whatever you want], I like [what you did]: the thing itself, the verb's
      // object, not an indirect question (as after know, ask, wonder…)
      const word = headTok(intro).lower;
      if (isVP(before) && before.vg && (/ever$/.test(word) || (word === 'what' && !REPORTING.has(before.vg.verb) && !['see', 'check', 'find out', 'discover', 'tell'].includes(before.vg.base)))) return 'object-clause';
      if (isVP(before) || before.type === 'ADJP') return 'content';
      // tell [me] where…, ask him what…: pronouns aren't described by relative clauses
      if (headTok(intro).lower === 'what' || headTok(intro).lower === 'how' || (isNP(before) && PERSONAL_PRONOUNS.has(headTok(before).lower))) return 'content';
      if (intro.type === 'PP' || isNP(before) || before.type === 'PP') return 'relative';
      return 'content';
    }
    // I wonder [whether he'll come], ask her [if she wants tea], the question is [whether…]:
    // after a verb of asking or knowing, whether / if opens what is asked, not a condition
    if (intro.type === 'SBAR' && ['whether', 'if'].includes(intro.marker) && !endsWithComma(chunks[cl.intro - 1] || {})) {
      const asker = isVP(chunks[cl.intro - 1]) ? chunks[cl.intro - 1] : isNP(chunks[cl.intro - 1]) && isVP(chunks[cl.intro - 2]) ? chunks[cl.intro - 2] : null;
      const v = asker?.vg;
      if (v && !v.nonFinite && (ASKS.has(v.verb) || (intro.marker === 'whether' && (REPORTING.has(v.verb) || (v.verb === 'be' && asker === chunks[cl.intro - 1]))))) return 'content';
    }
    if (intro.type === 'SBAR' && intro.marker === 'that') {
      const before = chunks[cl.intro - 1];
      if (before && isNP(before) && PERSONAL_PRONOUNS.has(headTok(before).lower)) return 'content'; // tells us that…
      if (before && isNP(before)) return before.tokens.some((t) => ['fact', 'idea', 'news', 'belief', 'hope', 'feeling', 'possibility', 'chance'].includes(t.lower)) ? 'content-noun' : 'relative';
      return 'content';
    }
    return 'adverbial';
  };
  const kinds = new Map(vps.map((k) => [k, kindOfClause(k)]));
  // The letter [that she wrote] was never sent: the verb after a relative clause takes
  // the noun the clause describes as its subject.
  for (const k of vps) {
    const cl = clauseOf.get(k);
    if (cl.intro >= 0 || !chunks[k].vg?.finite) continue;
    // (The government, which had promised [to cut taxes], announced…: past the infinitive)
    const prev = vps.filter((v) => v < k && kinds.get(v) !== 'nonfinite').pop();
    if (prev == null || !['relative', 'content-noun'].includes(kinds.get(prev))) continue;
    // the man who called [me] is…: a noun right after the relative verb is its object
    if (cl.subject >= 0 && !(cl.subject > prev && chunks.slice(prev + 1, cl.subject).every((x) => !isNP(x)))) continue;
    const pcl = clauseOf.get(prev);
    const ante = pcl.reduced ?? pcl.intro - 1;
    if (ante >= 0 && isNP(chunks[ante])) cl.subject = ante;
    else if (ante >= 0 && chunks[ante].type === 'PP' && isNP(chunks[ante - 1])) cl.subject = ante - 1;
  }
  // the first half of the more …, the more … depends on the second
  if (theComps.length >= 2) {
    const first = vps.find((v) => v > theComps[0]);
    const second = vps.find((v) => v > theComps[1]);
    if (first != null && second != null && first < theComps[1] && kinds.get(first) === 'main' && kinds.get(second) === 'main') kinds.set(first, 'the-more');
  }
  let root = vps.find((k) => kinds.get(k) === 'main' || kinds.get(k) === 'wh-main');
  // I think [he left]: a second clause with no linking word after a reporting verb.
  for (const k of vps) {
    if (kinds.get(k) !== 'main' || k === root) continue;
    // (skipping relative clauses: I think the girl [you met] is nice)
    const prev = vps.filter((v) => v < k && kinds.get(v) !== 'relative').pop();
    const pv = chunks[prev];
    // …a comma in between ends the clause instead (Had I known, I would have…)
    if (pv?.vg && (REPORTING.has(pv.vg.verb) || pv.vg.semi === 'wouldRather') && clauseOf.get(k).subject >= 0 && !chunks.slice(prev, k).some(endsWithComma)) kinds.set(k, 'content');
  }
  // [What she said] surprised everyone: a wh-clause opening a statement, then a verb
  // with no subject of its own: the clause is that verb's subject.
  for (const k of vps) {
    if (question || kinds.get(k) !== 'wh-main') continue;
    const next = vps.find((v) => v > k);
    const ncl = next != null ? clauseOf.get(next) : null;
    if (!ncl || ncl.intro >= 0 || !chunks[next].vg?.finite || chunks.slice(k + 1, next).some(endsWithComma)) continue;
    // What surprised [me] most was…, Whoever finds [the key] will…: the phrases in between
    // belong to the wh-clause (a statement can't start with a wh-clause on its own)
    const between = chunks.slice(k + 1, next);
    if (between.every((c) => ['NP', 'PP', 'ADVP', 'ADJP'].includes(c.type) && !c.wh)) ncl.subject = -1;
    if (ncl.subject >= 0) continue;
    kinds.set(k, 'subject-clause');
    kinds.set(next, 'main');
    if (root === k) root = next;
  }
  if (root == null) root = vps.find((k) => kinds.get(k) === 'coord') ?? vps.find((k) => kinds.get(k) !== 'relative' && kinds.get(k) !== 'nonfinite') ?? vps[0];
  const rootChunk = root != null ? chunks[root] : null;

  // --- Verb groups -------------------------------------------------------------
  for (const k of vps) {
    const vp = chunks[k];
    const cl = clauseOf.get(k);
    const kind = kinds.get(k);
    const intro = chunks[cl.intro];
    const prevVp = vps.filter((v) => v < k).pop();
    if (k === root) {
      setRole(vp, 'predicate', -1);
      const firstContent = chunks.findIndex((c) => !['INTJ', 'ADVP'].includes(c.type) && !(c.type === 'ADVP' && endsWithComma(c)));
      // (If it rains, [bring] an umbrella: after a linked clause and its comma too)
      const afterClause = k > 0 && endsWithComma(chunks[k - 1]) && vps.some((v) => v < k && ['adverbial', 'inverted-if'].includes(kinds.get(v)));
      // (have and do are tagged present: Have a seat. Do your homework.)
      if (vp.vg && vp.vg.finite && cl.subject < 0 && (vp.vg.form === 'base' || (['have', 'do'].includes(vp.vg.verb) && headTok(vp).lower === vp.vg.verb)) && vp.vg.time === 'present' && !vp.vg.question && (firstContent === k || afterClause) && !vp.vg.steps.some((s) => s.id === 'modal' || s.id === 'semi' || s.id === 'do' && !vp.vg.negative)) vp.vg.imperative = true;
      if (question && vp.vg) vp.vg.question = true;
      // Sit down and [listen]: a verb joined to an imperative is one too
      if (vp.vg?.imperative) for (const v of vps) if (v > k && kinds.get(v) === 'coord' && clauseOf.get(v).subject < 0 && chunks[v].vg?.finite && !chunks[v].vg.steps.length && chunks[v].vg.form === 'base') chunks[v].vg.imperative = true;
      continue;
    }
    switch (kind) {
      case 'relative': {
        const ante = cl.reduced ?? (intro?.type === 'PP' ? cl.intro - 1 : cl.intro - 1);
        setRole(vp, 'modifier', ante >= 0 ? ante : -1, { clause: true });
        break;
      }
      case 'content':
      case 'content-noun': {
        const sayer = vps.filter((v) => v < k && kinds.get(v) !== 'relative').pop(); // not a relative clause's verb
        const target = kind === 'content-noun' ? cl.intro - 1 : chunks[cl.intro - 1]?.type === 'ADJP' ? cl.intro - 1 : sayer ?? root;
        setRole(vp, kind === 'content-noun' ? 'modifier' : 'quote', target ?? -1, { connector: intro?.marker || 'that', clause: true, content: kind === 'content-noun' });
        break;
      }
      case 'coord': {
        // written in 1920 and [translated]…: a participle joined to one takes its role
        const pv = prevVp != null ? chunks[prevVp] : null;
        if (vp.vg.nonFinite && pv?.vg?.nonFinite && pv.role) {
          setRole(vp, pv.role, pv.dep, { ...pv.roleInfo, coord: true });
          break;
        }
        // He said he'd be here, [but] he hasn't arrived: after a comma, and/but join the
        // main clause, not the clause inside it
        const toRoot = endsWithComma(chunks[cl.intro - 1] || {}) && root != null && root < k && ['content', 'relative', 'nonfinite', 'adverbial', 'result'].includes(kinds.get(prevVp));
        setRole(vp, 'clause', toRoot ? root : prevVp ?? root ?? -1, { connector: headTok(intro).lower, coord: true });
        break;
      }
      case 'inverted-if':
        setRole(vp, 'clause', root != null && root !== k ? root : -1, { connector: 'if', inverted: true });
        break;
      case 'object-clause':
        setRole(vp, 'object', prevVp ?? root ?? -1, { clause: true });
        break;
      case 'the-more':
        setRole(vp, 'clause', root != null && root !== k ? root : -1, { connector: 'the … the' });
        break;
      case 'result':
        setRole(vp, 'clause', prevVp ?? root ?? -1, { connector: 'so … that' });
        break;
      case 'extraposed':
        setRole(vp, 'subject', root != null && root !== k ? root : -1, { clause: true, real: true });
        break;
      case 'cleft':
        setRole(vp, 'clause', root != null && root !== k ? root : -1, { connector: 'it … that', cleft: true });
        break;
      case 'subject-clause':
        setRole(vp, 'subject', vps.find((v) => v > k) ?? -1, { clause: true });
        break;
      case 'adverbial':
        setRole(vp, 'clause', root != null && root !== k ? root : -1, { connector: intro.marker });
        break;
      case 'nonfinite':
        nonFiniteRole(chunks, k, vp, prevVp, root, clauseOf);
        break;
      default:
        setRole(vp, 'clause', root ?? -1, { connector: '' });
    }
  }

  // --- Everything else -----------------------------------------------------------
  const subjects = new Map(); // chunk index → vp index
  for (const [k, cl] of clauseOf) {
    if (cl.subject < 0 || chunks[cl.subject].role != null) continue;
    subjects.set(cl.subject, k);
    // Tom and Mary went: every noun phrase of a coordinated subject
    // (a comma alone doesn't make a list: When she was eighteen, she moved…)
    // (and / or / nor join subjects; so, but, yet join clauses)
    for (let j = cl.subject, conj = false; (chunks[j - 1]?.type === 'CONJ' && ['and', 'or', 'nor'].includes(headTok(chunks[j - 1]).lower)) || (conj && endsWithComma(chunks[j - 1] || {}) && isNP(chunks[j - 1])); ) {
      conj = true;
      const first = chunks[j - 1].type === 'CONJ' ? j - 2 : j - 1;
      if (!isNP(chunks[first]) || chunks[first].role) break;
      subjects.set(first, k);
      chunks[j].roleInfo.coord = true;
      j = first;
    }
  }

  for (const cl of clauseOf.values()) if (cl.appositive >= 0 && cl.subject === cl.appositive - 1) setRole(chunks[cl.appositive], 'modifier', cl.subject, { appositive: true });

  // Objects and complements after each verb group.
  for (const k of vps) {
    const vp = chunks[k];
    if (!vp.vg) continue;
    // get up early: a phrasal verb isn't the linking get / turn
    const linking = vp.vg.phrasal ? false : LINKING.has(vp.vg.verb) && !vp.vg.passive && !(vp.vg.verb === 'keep' || vp.vg.verb === 'get') ? true : ['get', 'keep', 'turn', 'grow'].includes(vp.vg.verb) ? null : false;
    const args = [];
    for (let j = k + 1; j < chunks.length; j++) {
      const c = chunks[j];
      if (isVP(c) || BOUNDARY.has(c.type) || c.type === 'CONJ' || c.fronted) break;
      // (Not only is [he] rich: an inverted subject sits between be and what follows)
      if (subjects.get(j) === k && clauseOf.get(k)?.inverted) continue;
      if (subjects.has(j)) break;
      // after be / become, a time word is what the subject is: is a holiday, is Monday
      if ((isNP(c) && !c.poss && (!isTimeNP(c) || (linking === true && !args.length && j === k + 1))) || c.type === 'ADJP' || (c.type === 'NP' && c.wh === undefined && c.poss)) {
        if (c.poss) continue;
        args.push(j);
        if (endsWithComma(c)) break;
      } else if (c.type === 'PP' || c.type === 'ADVP' || isTimeNP(c)) {
        if (args.length) break; // objects come before prepositional phrases
      }
    }
    const verb = vp.vg.verb;
    args.forEach((j, n) => {
      const c = chunks[j];
      if (c.role) return;
      const adj = c.type === 'ADJP';
      // there is [a cat]: the real subject
      const there = clauseOf.get(k)?.subject >= 0 && headTok(chunks[clauseOf.get(k).subject])?.lower === 'there' && verb === 'be';
      if (n === 0) {
        if (there) return setRole(c, 'subject', k, { real: true });
        if (headTok(c).lower === 'there') return setRole(c, 'place', k); // I will be there
        if (adj && linking !== false) return setRole(c, 'complement', k);
        if (linking === true) return setRole(c, 'complement', k);
        if (adj) return setRole(c, 'adverbial', k);
        return setRole(c, 'object', k);
      }
      if (n === 1) {
        const first = chunks[args[0]];
        if (adj || (OBJECT_COMPLEMENT.has(verb) && !DITRANSITIVE.has(verb))) return setRole(c, 'complement', k, { ofObject: true });
        if (first.role === 'object' && DITRANSITIVE.has(verb)) {
          first.role = 'indirect';
          return setRole(c, 'object', k);
        }
        if (first.role === 'object' && OBJECT_COMPLEMENT.has(verb)) return setRole(c, 'complement', k, { ofObject: true });
      }
    });
  }

  chunks.forEach((b, k) => {
    if (b.role) return;
    const own = ownerVP(chunks, k);
    const ownChunk = own >= 0 ? chunks[own] : null;
    const next = chunks[k + 1];
    const prev = chunks[k - 1];
    if (subjects.has(k)) {
      const vk = subjects.get(k);
      const v = chunks[vk];
      if (headTok(b).lower === 'there' && v.vg?.verb === 'be') return setRole(b, 'expletive', vk);
      if (k === 0 && extraposedAt >= 0 && vk === 1) return setRole(b, 'expletive', vk); // It [is a pity that…]
      return setRole(b, 'subject', vk);
    }
    switch (b.type) {
      case 'NP': {
        if (b.wh) {
          const vk = vps.find((v) => v > k);
          const cl = vk != null ? clauseOf.get(vk) : null;
          const sentenceStart = k === 0;
          return setRole(b, (sentenceStart && kinds.get(vk) !== 'subject-clause') || kinds.get(vk) === 'content' || kinds.get(vk) === 'wh-main' ? 'question' : 'relative', vk ?? -1, { subjectOfClause: cl?.subject === k });
        }
        if (b.poss) {
          const j = chunks.findIndex((c, m) => m > k && (c.type === 'NP' || c.type === 'PP'));
          return setRole(b, 'possessive', j >= 0 ? j : own, { poss: true });
        }
        if (b.theComp) return setRole(b, 'adverbial', vps.find((v) => v > k) ?? root ?? -1);
        // [Neither] the manager nor the staff: the first half of a pair of linking words
        const pair = { both: 'and', either: 'or', neither: 'nor' }[coreTokens(b).length === 1 && headTok(b).lower];
        if (pair && chunks.slice(k + 1).some((c) => c.type === 'CONJ' && headTok(c).lower === pair)) return setRole(b, 'coordinator', k + 1, { connector: headTok(b).lower });
        // Tom and [Mary]: same role as the first conjunct
        // (but not a time word after a place: to work, but today…)
        if (prev?.type === 'CONJ' && chunks[k - 2] && ['NP', 'PP'].includes(chunks[k - 2].type) && chunks[k - 2].role && !isVP(next) && !(isTimeNP(b) && chunks[k - 2].role !== 'time')) {
          const first = chunks[k - 2];
          return setRole(b, first.role, first.dep, { coord: true });
        }
        if (isTimeNP(b)) return setRole(b, 'time', own);
        return setRole(b, 'noun', root ?? -1);
      }
      case 'PP': {
        if (b.wh) return setRole(b, 'relative', vps.find((v) => v > k) ?? -1, { marker: b.marker });
        if (completesAdj(prev, b.marker)) return setRole(b, 'adjcomp', k - 1, { marker: b.marker });
        // But for [your help], / Were it not for [your help],: what everything depended on
        const negatedIf = ownChunk?.invertedIf && chunks.slice(0, k).some((c) => coreTokens(c).some((t) => t.lower === 'not'));
        if (b.marker === 'for' && ((k === 1 && prev?.type === 'CONJ' && headTok(prev).lower === 'but') || negatedIf)) return setRole(b, 'condition', root != null && root !== k ? root : own, { marker: 'for' });
        // looking [for someone], listen [to music]: the preposition the verb takes
        if (own >= 0 && own < k && VERB_PREPS.get(ownChunk.vg?.verb)?.includes(b.marker) && !isTimeNP(b) && chunks.slice(own + 1, k).every((c) => isNP(c) || c.type === 'ADVP')) return setRole(b, 'verbcomp', own, { marker: b.marker });
        const role = ppRole(b, ownChunk);
        // of, and phrases sitting between a subject and its verb, describe the noun.
        const nounBefore = prev && (prev.type === 'NP' || prev.type === 'PP') && !prev.wh;
        const beforeVerb = own > k;
        if (nounBefore && (role === 'possessive' || beforeVerb || role === 'modifier')) return setRole(b, role === 'modifier' ? 'modifier' : role, k - 1, { marker: b.marker, nounMod: true });
        if (b.poss) {
          const j = chunks.findIndex((c, m) => m > k && (c.type === 'NP' || c.type === 'PP'));
          return setRole(b, role, j >= 0 ? j : own, { marker: b.marker });
        }
        return setRole(b, role, own, { marker: b.marker });
      }
      case 'ADJP':
        if (ownChunk?.vg && LINKING.has(ownChunk.vg.verb)) return setRole(b, 'complement', own);
        return setRole(b, 'adverbial', own);
      case 'ADVP': {
        const lower = coreTokens(b).map((t) => t.lower).join(' ');
        if (k === 0 && (LINKING_ADVERBS.has(lower) || endsWithComma(b) && LINKING_ADVERBS.has(coreTokens(b)[0].lower))) return setRole(b, 'conjunction', root ?? -1, { connector: lower });
        // tomorrow, tonight: when; here, there, everywhere: where
        if (TIME_WORDS.has(lower)) return setRole(b, 'time', own);
        if (PLACE_ADVERBS.has(lower)) return setRole(b, 'place', own);
        return setRole(b, 'adverbial', own);
      }
      case 'SBAR': {
        // (that people [who sleep less] are…: past a relative clause inside it)
        const vk = vps.find((v) => v > k && !['relative', 'nonfinite'].includes(kinds.get(v))) ?? vps.find((v) => v > k);
        return setRole(b, 'subordinator', vk ?? -1, { connector: b.marker });
      }
      case 'WH': {
        const vk = vps.find((v) => v > k);
        const cl = vk != null ? clauseOf.get(vk) : null;
        const kind = vk != null ? kinds.get(vk) : null;
        const role = ['relative', 'subject-clause', 'object-clause'].includes(kind) ? 'relative' : ['adverbial', 'result', 'cleft', 'extraposed', 'content-noun'].includes(kind) ? 'subordinator' : 'question';
        return setRole(b, role, vk ?? -1, { subjectOfClause: cl?.subject === k || (cl && cl.subject < 0 && kind === 'relative') });
      }
      case 'CONJ': {
        const j = k + 1 < chunks.length ? k + 1 : -1;
        if (k === 0) return setRole(b, 'conjunction', root ?? -1, { connector: headTok(b).lower });
        return setRole(b, 'coordinator', j, { connector: headTok(b).lower });
      }
      case 'INTJ':
        return setRole(b, 'interjection', -1);
      case 'VP':
        return setRole(b, 'predicate', -1);
      default:
        return setRole(b, 'noun', root ?? -1);
    }
  });
  // A chunk never attaches to itself.
  for (const b of chunks) if (b.dep === b.id) b.dep = -1;
  return chunks;
}

// Infinitives, -ing forms and participles without a finite helper.
function nonFiniteRole(chunks, k, vp, prevVp, root, clauseOf) {
  const vg = vp.vg;
  if (!vg) return setRole(vp, 'adverbial', root ?? -1);
  const prev = chunks[k - 1];
  const prevV = prevVp != null ? chunks[prevVp] : null;
  const pverb = prevV?.vg?.verb;
  const directAfterVerb = prev && prevVp === k - 1;
  if (completesAdj(prev, vg.marker)) return setRole(vp, 'adjcomp', k - 1, { marker: vg.marker });
  // looking forward [to seeing you], object [to paying]: to + -ing completes the verb
  if (vg.marker === 'to' && vg.nonFinite === 'ing' && prevVp != null) return setRole(vp, 'verbcomp', prevVp, { marker: 'to' });
  if (vg.marker && !['in order', 'so as'].includes(vg.marker)) return setRole(vp, 'clause', root != null && root !== k ? root : prevVp ?? -1, { connector: vg.marker });
  if (vg.nonFinite === 'bare' || vg.causative) return setRole(vp, 'verbcomp', prevVp ?? -1, { bare: vg.nonFinite === 'bare', causative: vg.causative });
  if (vg.nonFinite === 'infinitive') {
    if (vg.marker) return setRole(vp, 'clause', prevVp ?? root ?? -1, { connector: vg.marker, purpose: true });
    // know [what to do], not sure [where to go]: a question word + to-infinitive
    if (prev && (prev.type === 'WH' || prev.wh)) return chunks[k - 2]?.type === 'ADJP' ? setRole(vp, 'adjcomp', k - 2) : setRole(vp, 'verbcomp', prevVp ?? root ?? -1, { wh: true });
    if (directAfterVerb && (TAKES_INFINITIVE.has(pverb) || prevV.vg.verb === 'be')) return setRole(vp, 'verbcomp', prevVp);
    // is said [to have left], was asked [to wait]: after a passive verb of saying or asking
    if (directAfterVerb && prevV.vg.passive && (REPORTING.has(pverb) || ['think', 'consider', 'expect', 'suppose', 'tell', 'ask', 'allow', 'require', 'force', 'encourage', 'invite', 'advise', 'order', 'warn', 'permit', 'forbid', 'teach'].includes(pverb))) return setRole(vp, 'verbcomp', prevVp);
    if (prev?.type === 'ADJP') return setRole(vp, 'adjcomp', k - 1); // important [to drink], happy [to help]
    if (prev && isNP(prev) && prevV && TAKES_INFINITIVE.has(pverb) && prev.role !== 'subject') return setRole(vp, 'verbcomp', prevVp);
    if (prev && isNP(prev) && !endsWithComma(prev) && k > 1) return setRole(vp, 'modifier', k - 1, { clause: true });
    if (k === 0 && root != null && root !== k) return setRole(vp, 'clause', root, { connector: 'to', purpose: true });
    return setRole(vp, 'clause', prevVp ?? root ?? -1, { connector: 'to', purpose: true });
  }
  if (vg.nonFinite === 'ing') {
    if (directAfterVerb && (TAKES_GERUND.has(pverb) || (prevV.vg.verb === 'be' && !prevV.vg.steps.length))) return setRole(vp, prevV.vg.verb === 'be' ? 'complement' : 'verbcomp', prevVp);
    // Swimming is fun: an -ing phrase as the subject of the next verb
    const nextVp = chunks.findIndex((c, m) => m > k && isVP(c));
    if (k === 0 && nextVp > 0 && clauseOf.get(nextVp)?.subject < 0 && !endsWithComma(chunks[nextVp - 1])) {
      clauseOf.get(nextVp).subject = k;
      return setRole(vp, 'subject', nextVp, { gerund: true });
    }
    if (prev && isNP(prev) && !endsWithComma(prev)) return setRole(vp, 'modifier', k - 1, { clause: true });
    return setRole(vp, 'clause', root != null && root !== k ? root : -1, { connector: '-ing' });
  }
  // the letter written by her: a participle describing the noun before it
  if (prev && (isNP(prev) || prev.type === 'PP')) return setRole(vp, 'modifier', k - 1, { clause: true });
  return setRole(vp, 'clause', root != null && root !== k ? root : -1, { connector: '' });
}

// Main predicate and its direct dependents: the sentence's skeleton.
export function skeleton(chunks) {
  const root = chunks.find((b) => b.role === 'predicate') || chunks.find((b) => b.type === 'VP') || chunks[chunks.length - 1];
  if (!root) return null;
  return {
    root: root.id,
    args: chunks.filter((b) => b.dep === root.id).map((b) => b.id),
  };
}
