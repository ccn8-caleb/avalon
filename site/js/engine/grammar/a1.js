// CEFR A1 grammar.

import { P, T, NEG, BE, ING, BASE, simple, active } from './common.js';

const TIME = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'morning', 'afternoon', 'evening', 'night', 'weekend', 'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'summer', 'winter', 'spring', 'autumn', 'christmas', 'birthday', 'noon', 'midnight', "o'clock"];

export default [
  // --- Tenses ------------------------------------------------------------------------
  P('be-present', 'A1', 'am / is / are', 'The verb be in the present: who or what someone or something is.', 'be動詞の現在形（am / is / are）。', null, {
    group: 'tenses', quiet: true, ex: 'My sister is a nurse.',
    vg: (g) => g.verb === 'be' && g.time === 'present' && simple(g) && !g.semi,
  }),
  P('present-simple', 'A1', 'Present simple', 'Habits, facts and things that are generally true: I work, she works.', '現在形: 習慣・事実・一般的な真理。三人称単数には -s が付く。', null, {
    group: 'tenses', quiet: true, ex: 'She works in a bank.',
    vg: (g) => g.time === 'present' && simple(g) && active(g) && g.verb !== 'be' && !g.semi && !g.imperative,
  }),
  P('present-continuous', 'A1', 'Present continuous', 'Something happening now or around now: am / is / are + -ing.', '現在進行形（be＋-ing）: 今まさに・最近起きていること。予定にも使う。', null, {
    group: 'tenses', ex: 'They are watching a film right now.',
    vg: (g) => g.time === 'present' && g.progressive && !g.perfect && active(g) && !g.semi,
  }),
  P('was-were', 'A1', 'was / were', 'The verb be in the past.', 'be動詞の過去形（was / were）。', null, {
    group: 'tenses', quiet: true, ex: 'I was tired yesterday.',
    vg: (g) => g.verb === 'be' && g.time === 'past' && simple(g) && !g.semi,
  }),
  P('there-is', 'A1', 'there is / there are', 'Saying that something exists or is somewhere: There is a cat in the garden.', '「〜がある・いる」: There is / are ＋ 名詞。', [{ alt: [
    [{ s: 'there' }, { b: 'be', not: { s: 'been' } }, { ...NEG, opt: true }],
    // Is there a bank…? / Will there be food?: be before there, then the subject (not I'll be there tomorrow)
    [{ b: 'be', pos: 'AUX' }, { s: 'there' }, { not: { pos: ['NOUN', 'PROPN', 'ADV', 'PUNCT', 'SCONJ', 'ADP', 'CCONJ', 'NUM'] } }],
    [{ pos: 'AUX', b: ['will', 'would', 'can', 'could', 'may', 'might', 'must', 'should'] }, { s: 'there' }, { b: 'be' }],
  ] }], {
    group: 'nouns', ex: 'There are two books on the table.',
  }),
  P('imperative', 'A1', 'Imperative', 'Telling someone to do something: Open the door. Don’t run.', '命令文: 動詞の原形で始める。否定は Don’t ＋原形。', null, {
    group: 'questions', ex: 'Please close the window.',
    vg: (g) => g.imperative,
  }),
  P('can-ability', 'A1', 'can / can’t', 'Ability, possibility or permission: I can swim. Can I sit here?', '能力・可能・許可（can＋原形）。', null, {
    group: 'modals', ex: 'I can play the guitar.',
    vg: (g) => g.time === 'can' && !g.perfect,
  }),
  P('would-like', 'A1', 'would like', 'A polite way to say what you want: I’d like a coffee.', '「〜が欲しい・〜したい」の丁寧な言い方。', [{ s: ['would', "'d"] }, { b: 'like' }], {
    group: 'phrases', ex: 'I would like a cup of tea, please.',
  }),
  P('have-got', 'A1', 'have got', 'Possession (mainly British): I’ve got a car.', '所有（主にイギリス英語）: have got ＝ have。', [{ b: 'have' }, { ...NEG, opt: true }, { s: 'got' }, { not: { s: 'to' } }], {
    group: 'tenses', ex: 'I have got two brothers.',
  }),
  P('like-ing', 'A1', 'like / love / hate + -ing', 'Talking about likes and dislikes: I like swimming.', '好き嫌い: like / love / hate ＋ -ing。', [{ b: ['like', 'love', 'hate', 'enjoy'], pos: 'VERB' }, ING], {
    group: 'verbs', ex: 'I love cooking for my friends.',
  }),
  P('do-questions', 'A1', 'Questions with do / does / did', 'Questions with a normal verb need do: Do you like tea? Where does she live?', '一般動詞の疑問文: do / does / did を主語の前に置く。', null, {
    group: 'questions', ex: 'Do you live near here?',
    vg: (g) => g.question && g.steps.some((s) => s.key === 'doSupport'),
  }),
  P('dont-doesnt', 'A1', 'don’t / doesn’t / didn’t', 'Negatives with a normal verb need do: I don’t eat meat.', '一般動詞の否定: do / does / did ＋ not ＋原形。', [{ b: 'do', pos: 'AUX' }, NEG, BASE], {
    group: 'questions', ex: 'He doesn’t like coffee.',
  }),
  P('wh-questions', 'A1', 'Wh- questions', 'Questions with what, where, when, who, why, how…', '疑問詞で始まる疑問文。', [{ s: ['what', 'where', 'when', 'who', 'why', 'how', 'which', 'whose'] }], {
    group: 'questions', start: true, question: true, quiet: true, ex: 'Where do you work?',
  }),
  P('possessive-s', 'A1', "Possessive 's", "Whose something is: Tom's bike, my parents' house.", "所有格の 's（〜の）。", [{ form: 'possessive' }], {
    group: 'nouns', ex: "This is my brother's car.",
  }),
  P('articles', 'A1', 'a / an / the', 'Articles: a / an for one of many, the for a particular one.', '冠詞: a / an（不特定の一つ）、the（特定のもの）。', [{ s: ['a', 'an', 'the'], pos: 'DET' }], {
    group: 'nouns', quiet: true, ex: 'I saw a dog in the park.',
  }),
  P('demonstratives', 'A1', 'this / that / these / those', 'Pointing to things near (this, these) or far (that, those).', '指示語: this・these（近く）、that・those（遠く）。', [{ alt: [[{ s: ['this', 'that', 'these', 'those'], pos: 'DET' }], [{ s: ['this', 'these', 'those'], pos: 'PRON' }]] }], {
    group: 'nouns', quiet: true, ex: 'These shoes are too small.',
  }),
  P('prep-time', 'A1', 'in / on / at (time)', 'at a time, on a day, in a month or year: at 7 o’clock, on Monday, in July.', '時の前置詞: at（時刻）、on（曜日・日付）、in（月・年・季節）。', [{ s: ['in', 'on', 'at'] }, { pos: ['DET', 'NUM'], opt: true }, { alt: [[{ s: TIME }], [{ pos: 'NUM', s: /^(1[5-9]|20)\d\d$/ }]] }], {
    group: 'phrases', ex: 'The shop opens at nine o’clock on Saturday.',
  }),
  P('because', 'A1', 'because', 'Giving a reason: I stayed at home because I was ill.', '理由（〜なので）。', [{ s: 'because', not: { pos: 'ADP' } }, { not: { s: 'of' } }], {
    group: 'linking', ex: 'I took a taxi because it was raining.',
  }),
  P('and-but-or', 'A1', 'and / but / or', 'Joining words or clauses: and adds, but contrasts, or gives a choice.', '等位接続詞: and（追加）、but（対比）、or（選択）。', [{ s: ['and', 'but', 'or'], pos: 'CCONJ' }], {
    group: 'linking', quiet: true, ex: 'I like tea but my wife likes coffee.',
  }),
];
