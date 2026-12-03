// Verb groups: what is stacked onto the main verb, in order. The English counterpart
// of Reibun's conjugation chains, read left to right:
//
//   would have been eaten   → would (conditional) + have…-en (perfect) + been…-en (passive) + eat
//   isn't going to rain     → is…going to (future plan) + n't (negative) + rain
//   to have finished        → to (infinitive) + have…-ed (perfect) + finish
//
// Works on one VP chunk, optionally with an auxiliary fronted in a question
// ("Did | you | see"). Settles ambiguous -ed forms on the tokens it reads (after have
// or be they are past participles), so patterns can test `form`.

import { coreTokens } from './phrases.js';
import { IRREGULAR, MODALS } from './lexicon.js';

export const CLASSES = {
  regular: { ja: '規則動詞', en: 'Regular verb' },
  irregular: { ja: '不規則動詞', en: 'Irregular verb' },
  be: { ja: 'be動詞', en: 'The verb be' },
  have: { ja: 'have（一般動詞）', en: 'The verb have' },
  do: { ja: 'do（一般動詞）', en: 'The verb do' },
  modal: { ja: '法助動詞', en: 'Modal verb' },
};

const L = (id, ja, en) => ({ id, ja, en });
export const LAYERS = {
  infinitive: L('infinitive', 'to不定詞', 'to-infinitive'),
  will: L('modal', 'will（未来・意志）', 'will: future, intention'),
  would: L('modal', 'would（仮定・過去の習慣・丁寧）', 'would: hypothetical, past habit, polite'),
  shall: L('modal', 'shall（提案・意志）', 'shall: offer, suggestion'),
  should: L('modal', 'should（助言・当然）', 'should: advice, expectation'),
  can: L('modal', 'can（能力・可能性・許可）', 'can: ability, possibility, permission'),
  could: L('modal', 'could（過去の能力・可能性・丁寧な依頼）', 'could: past ability, possibility, polite request'),
  may: L('modal', 'may（許可・推量）', 'may: permission, possibility'),
  might: L('modal', 'might（弱い推量）', 'might: weaker possibility'),
  must: L('modal', 'must（義務・強い確信）', 'must: obligation, certainty'),
  ought: L('modal', 'ought to（当然・助言）', 'ought to: what is right or expected'),
  goingTo: L('semi', 'be going to（予定・予測）', 'be going to: plan, prediction'),
  haveTo: L('semi', 'have to（外的な義務）', 'have to: obligation'),
  gotTo: L('semi', 'have got to（義務・口語）', 'have got to: obligation (informal)'),
  usedTo: L('semi', 'used to（過去の習慣・状態）', 'used to: past habit or state'),
  ableTo: L('semi', 'be able to（能力）', 'be able to: ability'),
  supposedTo: L('semi', 'be supposed to（予定・義務）', 'be supposed to: expectation, duty'),
  aboutTo: L('semi', 'be about to（まさに〜しようとしている）', 'be about to: on the point of'),
  hadBetter: L('semi', 'had better（〜したほうがよい）', 'had better: strong advice'),
  wouldRather: L('semi', 'would rather（むしろ〜したい）', 'would rather: preference'),
  mightAsWell: L('semi', 'might as well（〜したほうがましだ）', 'might as well: no better option'),
  doSupport: L('do', 'do（否定・疑問・強調の助動詞）', 'do: carries tense for not, questions, emphasis'),
  negative: L('negative', '否定（not）', 'Negative: not'),
  never: L('negative', '否定（never）', 'Negative: never'),
  perfect: L('perfect', '完了（have＋過去分詞）', 'Perfect: have + past participle'),
  progressive: L('progressive', '進行（be＋-ing）', 'Progressive: be + -ing'),
  passive: L('passive', '受動態（be＋過去分詞）', 'Passive: be + past participle'),
  getPassive: L('passive', '受動態（get＋過去分詞）', 'Passive: get + past participle'),
  adverb: L('adverb', '副詞', 'Adverb'),
  marker: L('marker', '前置詞', 'Preposition before -ing'),
};

const NEG = new Set(['not', "n't"]);
const MODAL_KEY = { will: 'will', "'ll": 'will', wo: 'will', would: 'would', "'d": 'would', shall: 'shall', sha: 'shall', should: 'should', can: 'can', ca: 'can', could: 'could', may: 'may', might: 'might', must: 'must', ought: 'ought' };

const isPP = (t) => t && ['pastpart', 'ed'].includes(t.form);
// come, become, run: the participle looks like the base form. Had (have had enough)
// is tagged past: after have it is the participle.
const ppLikeBase = (t) => t && ((t.form === 'base' && IRREGULAR.get(t.base)?.pp.includes(t.lower)) || (t.lower === 'had' && t.pos === 'VERB'));

function classOf(head) {
  if (head.base === 'be') return 'be';
  if (MODALS.has(head.base) && head.kind === 'modal') return 'modal';
  if (head.pos === 'VERB' && head.base === 'have') return 'have';
  if (head.pos === 'VERB' && head.base === 'do') return 'do';
  if (IRREGULAR.has(head.base)) return 'irregular';
  return 'regular';
}

// Principal parts for the inspector: write – wrote – written.
export function principalParts(base) {
  const irr = IRREGULAR.get(base);
  if (irr) return [base, irr.past.join('/'), irr.pp.join('/')];
  const stem = base.endsWith('e') ? base.slice(0, -1) : /[^aeiou]y$/.test(base) ? base.slice(0, -1) + 'i' : base;
  const ed = /[^aeiou]y$/.test(base) ? stem + 'ed' : stem + 'ed';
  return [base, ed, ed];
}

export function verbGroup(b, fronted = []) {
  const core = [...fronted, ...coreTokens(b).filter((t) => !(b.marker && t.i < firstVerbIdx(b)))];
  const steps = []; // { i, surface, key }
  const layer = (key, toks) => steps.push({ key, ...LAYERS[key], tokens: toks.map((t) => t.i), surface: toks.map((t) => t.surface).join(' ') });
  let mainIdx = -1;
  for (let k = 0; k < core.length; k++) {
    const t = core[k];
    const nx = core[k + 1];
    const after = (pred) => {
      let m = k + 1;
      while (core[m] && (['ADV', 'PART'].includes(core[m].pos) && core[m].lower !== 'to')) m++;
      return core[m] && pred(core[m]) ? core[m] : null;
    };
    if (t.lower === 'to' && t.pos === 'PART') {
      layer('infinitive', [t]);
      continue;
    }
    if (t.kind === 'modal' || (MODAL_KEY[t.lower] && t.pos === 'AUX' && t.base !== 'have')) {
      if (t.lower === 'ought' && nx?.lower === 'to') {
        layer('ought', [t, nx]);
        k++;
      } else if ((t.lower === 'would' || t.lower === "'d") && nx?.lower === 'rather') {
        layer('wouldRather', [t, nx]);
        k++;
      } else if (['might', 'may'].includes(t.lower) && nx?.lower === 'as' && core[k + 2]?.lower === 'well') {
        layer('mightAsWell', [t, nx, core[k + 2]]);
        k += 2;
      } else layer(MODAL_KEY[t.lower] || 'will', [t]);
      continue;
    }
    if (['had', "'d"].includes(t.lower) && nx?.lower === 'better') {
      layer('hadBetter', [t, nx]);
      k++;
      continue;
    }
    if (NEG.has(t.lower)) {
      layer('negative', [t]);
      continue;
    }
    if (t.lower === 'never') {
      layer('never', [t]);
      continue;
    }
    // semi-modals with to (gonna and gotta have it built in)
    const spoken = { gonna: 'goingTo', gotta: 'gotTo' }[t.lower];
    if ((spoken && nx && ['VERB', 'AUX'].includes(nx.pos)) || (nx?.lower === 'to' && core[k + 2] && ['VERB', 'AUX'].includes(core[k + 2].pos))) {
      const semi = spoken ? spoken : t.lower === 'going' ? 'goingTo' : t.base === 'have' && t.pos === 'VERB' ? 'haveTo' : t.base === 'have' ? 'haveTo' : t.lower === 'used' ? 'usedTo' : t.lower === 'able' ? 'ableTo' : t.lower === 'supposed' ? 'supposedTo' : t.lower === 'about' ? 'aboutTo' : t.lower === 'got' ? 'gotTo' : null;
      if (semi) {
        // the be / have before it was part of the semi-modal (is going to, has got to)
        const prev = steps[steps.length - 1];
        const merge = prev && ['progressive', 'passive', 'perfect'].includes(prev.key) && prev.tokens.length === 1 && core.find((x) => x.i === prev.tokens[0])?.base === (semi === 'gotTo' ? 'have' : 'be');
        if (merge) steps.pop();
        const lead = merge ? [core.find((x) => x.i === prev.tokens[0])] : [];
        layer(semi, spoken ? [...lead, t] : [...lead, t, nx]);
        if (!spoken) k++;
        continue;
      }
    }
    if (t.pos === 'AUX' && t.base === 'do' && after((x) => x.pos === 'VERB' || x.pos === 'AUX')) {
      layer('doSupport', [t]);
      continue;
    }
    if (t.base === 'have' && t.pos === 'AUX' && after((x) => isPP(x) || ppLikeBase(x))) {
      const v = after((x) => isPP(x) || ppLikeBase(x));
      v.form = 'pastpart';
      layer('perfect', [t]);
      continue;
    }
    if (t.base === 'be' && after((x) => x.form === 'ing' && (x.pos === 'VERB' || x.pos === 'AUX'))) {
      layer('progressive', [t]);
      continue;
    }
    if ((t.base === 'be' || (t.base === 'get' && t.pos === 'VERB' && nx && isPP(nx) && nx.pos === 'VERB')) && after((x) => isPP(x) && x.pos === 'VERB')) {
      after((x) => isPP(x)).form = 'pastpart';
      layer(t.base === 'get' ? 'getPassive' : 'passive', [t]);
      continue;
    }
    if (t.pos === 'ADV' || t.pos === 'PART') {
      if (!t.phrasal) layer('adverb', [t]);
      continue;
    }
    if (t.pos === 'VERB' || t.pos === 'AUX') mainIdx = k;
  }
  // Yes, I can. / I would rather you didn't: with no verb after it, the modal heads the group
  if (mainIdx < 0) mainIdx = core.findLastIndex((t) => t.pos === 'AUX' && (t.kind === 'modal' || MODAL_KEY[t.lower]) && t.base !== 'have');
  if (mainIdx < 0) return null;
  const head = core[mainIdx];
  const particle = coreTokens(b).find((t) => t.phrasal);
  const keys = steps.map((s) => s.key);
  const has = (...ks) => ks.some((k) => keys.includes(k));
  // The finite word: the first verb-like word (modals, auxiliaries, the verb itself).
  const finiteTok = core.find((t) => (t.pos === 'AUX' || t.pos === 'VERB') && !(t.lower === 'to'));
  const nonFinite = has('infinitive') ? 'infinitive' : !has('doSupport') && finiteTok && ['ing', 'pastpart'].includes(finiteTok.form) ? finiteTok.form : null;
  if (!nonFinite && finiteTok?.form === 'ed') finiteTok.form = 'past'; // walked, got fired: a finite -ed is past
  const modalStep = steps.find((s) => s.id === 'modal');
  const semiStep = steps.find((s) => s.id === 'semi');
  let time = null;
  if (!nonFinite) {
    if (modalStep) time = modalStep.key;
    // A finite -ed word is past (walked, got fired): nothing before it makes it a participle.
    else if (finiteTok) time = ['past', 'ed'].includes(finiteTok.form) ? 'past' : 'present';
  }
  return {
    head: head.i,
    base: particle ? `${head.base} ${particle.lower}` : head.base,
    verb: head.base,
    cls: classOf(head),
    form: head.form,
    steps,
    finite: !nonFinite,
    nonFinite, // 'infinitive' | 'ing' | 'pastpart' | null
    time, // 'present' | 'past' | modal key ('will', 'would', 'can'…) | null
    semi: semiStep?.key || null,
    perfect: has('perfect'),
    progressive: has('progressive'),
    passive: has('passive', 'getPassive'),
    negative: has('negative', 'never'),
    marker: b.marker || null,
    phrasal: Boolean(particle),
  };
}

function firstVerbIdx(b) {
  const t = b.tokens.find((x) => x.pos === 'VERB' || x.pos === 'AUX' || (x.lower === 'to' && x.pos === 'PART'));
  return t ? t.i : Infinity;
}

const ASPECT = (c, t) => {
  if (c.perfect && c.progressive) return t('完了進行', 'perfect continuous');
  if (c.perfect) return t('完了', 'perfect');
  if (c.progressive) return t('進行', 'continuous');
  return t('単純', 'simple');
};

// The traditional tense name: "past perfect", "future continuous", "conditional perfect"…
export function tenseName(c, t) {
  if (!c) return '';
  if (c.nonFinite === 'infinitive') return t('to不定詞', 'to-infinitive') + (c.perfect ? t('（完了）', ' (perfect)') : '');
  if (c.nonFinite === 'ing') return c.marker ? t(`前置詞＋動名詞（${c.marker}）`, `${c.marker} + -ing`) : t('-ing形（動名詞・分詞）', '-ing form (gerund / participle)');
  if (c.nonFinite === 'pastpart') return t('過去分詞', 'past participle');
  if (c.nonFinite === 'bare') return t('原形不定詞', 'bare infinitive');
  if (c.imperative) return t('命令文', 'imperative');
  if (c.semi === 'goingTo') return t('未来（be going to）', 'future (going to)');
  if (c.semi === 'usedTo') return t('過去の習慣（used to）', 'past habit (used to)');
  const asp = ASPECT(c, t);
  if (c.time === 'present') return c.semi ? t(`現在・${LAYERS[c.semi].ja}`, `present, ${c.semi === 'haveTo' ? 'have to' : LAYERS[c.semi].en.split(':')[0]}`) : t(`現在${asp}`, `present ${asp}`);
  if (c.time === 'past') return c.semi ? t(`過去・${LAYERS[c.semi].ja}`, `past, ${c.semi === 'haveTo' ? 'had to' : LAYERS[c.semi].en.split(':')[0]}`) : t(`過去${asp}`, `past ${asp}`);
  if (c.time === 'will' || c.time === 'shall') return t(`未来${asp}`, `future ${asp}`);
  if (c.time === 'would') return c.perfect ? t('仮定法過去完了（would have）', 'conditional perfect (would have)') : t(`would＋原形${c.progressive ? '（進行）' : ''}`, `conditional${c.progressive ? ' continuous' : ''} (would)`);
  return t(`法助動詞 ${c.time}${c.perfect ? '＋完了' : ''}`, `modal ${c.time}${c.perfect ? ' + perfect' : ''}${c.progressive ? ' + continuous' : ''}`);
}

// "past perfect, passive, negative" — a short summary for the skeleton line.
export function summarize(c, t) {
  if (!c) return '';
  const parts = [tenseName(c, t)];
  if (c.passive) parts.push(t('受動態', 'passive'));
  if (c.negative) parts.push(t('否定', 'negative'));
  if (c.question) parts.push(t('疑問', 'question'));
  return parts.join(t('・', ', '));
}
