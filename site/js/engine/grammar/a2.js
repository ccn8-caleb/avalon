// CEFR A2 grammar.

import { P, T, NEG, BE, ING, BASE, ADJ_ADV, COMPARATIVE, simple, active } from './common.js';

export default [
  P('past-simple', 'A2', 'Past simple', 'A finished action or state in the past: I visited Rome last year.', '過去形: 過去に終わった動作・状態。規則動詞は -ed。', null, {
    group: 'tenses', ex: 'We visited my grandparents last weekend.',
    vg: (g) => g.time === 'past' && simple(g) && active(g) && g.verb !== 'be' && !g.semi,
  }),
  P('past-continuous', 'A2', 'Past continuous', 'An action in progress at a time in the past: I was reading when you called.', '過去進行形（was / were＋-ing）: 過去のある時点で進行中だった動作。', null, {
    group: 'tenses', ex: 'I was cooking dinner when the phone rang.',
    vg: (g) => g.time === 'past' && g.progressive && !g.perfect && active(g),
  }),
  P('present-perfect', 'A2', 'Present perfect', 'A past action connected to now (experience, result, unfinished time): I have lost my keys.', '現在完了（have＋過去分詞）: 経験・完了・結果・継続。今とのつながりを表す。', null, {
    group: 'tenses', ex: 'I have finished my homework.',
    vg: (g) => g.time === 'present' && g.perfect && !g.progressive && active(g),
  }),
  P('going-to', 'A2', 'be going to', 'Plans and predictions from what you can see: I’m going to study medicine. It’s going to rain.', '予定・意図、根拠のある予測（be going to＋原形）。', null, {
    group: 'future', ex: 'She is going to study medicine next year.',
    vg: (g) => g.semi === 'goingTo',
  }),
  P('will-future', 'A2', 'will (future)', 'Predictions, promises, offers and decisions made now: I’ll help you.', '未来（will＋原形）: 予測・その場の決定・約束・申し出。', null, {
    group: 'future', ex: 'I think it will be sunny tomorrow.',
    vg: (g) => ['will', 'shall'].includes(g.time) && simple(g) && active(g),
  }),
  P('comparative', 'A2', 'Comparatives', 'Comparing two things: bigger, more expensive, better (than).', '比較級: -er / more ＋ 形容詞（than 〜）。', [COMPARATIVE, { s: 'than', opt: true }], {
    group: 'comparison', ex: 'My new phone is lighter than my old one.', generic: true,
    before: { not: { s: 'no' } }, // No sooner … than is negative-inversion's
  }),
  P('superlative', 'A2', 'Superlatives', 'The most of a group: the tallest, the most beautiful, the best.', '最上級: the ＋ -est / most ＋ 形容詞。', [{ s: ['the', 'my', 'your', 'his', 'her', 'our', 'their'] }, { alt: [[{ form: 'superlative', pos: ['ADJ', 'ADV'] }], [{ s: ['most', 'least'] }, { pos: ['ADJ', 'ADV'] }]] }], {
    group: 'comparison', ex: 'This is the most beautiful beach in the country.',
  }),
  P('as-as', 'A2', 'as … as', 'Saying two things are equal (or not): She’s as tall as her mother.', '同等比較: as ＋ 形容詞 ＋ as。', [{ s: 'as' }, { pos: 'ADV', opt: true }, ADJ_ADV, { s: 'as' }], {
    group: 'comparison', ex: 'The test was not as difficult as I expected.',
  }),
  P('must', 'A2', 'must / mustn’t', 'Strong obligation (often from the speaker) or a rule; mustn’t is a prohibition.', '義務（must）・禁止（mustn’t）。話し手の判断による義務。', null, {
    group: 'modals', ex: 'You must wear a seatbelt.',
    vg: (g) => g.time === 'must' && !g.perfect,
  }),
  P('have-to', 'A2', 'have to', 'Obligation, often from rules or circumstances: I have to wear a uniform.', '義務（have to＋原形）: 規則・状況による義務。', null, {
    group: 'modals', ex: 'We have to leave early tomorrow.',
    vg: (g) => g.semi === 'haveTo' && !g.negative,
  }),
  P('should', 'A2', 'should / shouldn’t', 'Advice and opinions: You should see a doctor.', '助言（should＋原形）: 〜したほうがいい。', null, {
    group: 'modals', ex: 'You should drink more water.',
    // not Should you need help, …: there should means if
    vg: (g, c) => g.time === 'should' && !g.perfect && !c.invertedIf,
  }),
  P('could-past-ability', 'A2', 'could', 'Past ability, polite requests and possibility: I could swim when I was five. Could you help me?', 'could: 過去の能力・丁寧な依頼・可能性。', null, {
    group: 'modals', ex: 'I could read when I was four.',
    vg: (g) => g.time === 'could' && !g.perfect,
  }),
  P('may-might', 'A2', 'may / might', 'Possibility: It might rain later. Also polite permission: May I come in?', '可能性・推量（may / might＋原形）、丁寧な許可（May I…?）。', null, {
    group: 'modals', ex: 'It might snow tonight.',
    vg: (g) => ['may', 'might'].includes(g.time) && !g.perfect,
  }),
  P('be-able-to', 'A2', 'be able to', 'Ability, especially where can has no form: I’ll be able to drive soon.', '能力（be able to＋原形）: can が使えない時制でも使える。', null, {
    group: 'modals', ex: 'I was able to finish the race.',
    vg: (g) => g.steps.some((s) => s.key === 'ableTo'),
  }),
  P('too-adj', 'A2', 'too + adjective', 'More than is good or possible: It’s too hot.', '「〜すぎる」: too ＋ 形容詞・副詞。', [{ s: 'too' }, ADJ_ADV], {
    group: 'comparison', generic: true, ex: 'This coffee is too hot.',
  }),
  P('adj-enough', 'A2', 'adjective + enough', 'As much as needed: He isn’t old enough.', '「十分〜」: 形容詞・副詞 ＋ enough。', [ADJ_ADV, { s: 'enough' }], {
    group: 'comparison', generic: true, ex: 'The room is big enough for four people.',
  }),
  P('frequency-adverbs', 'A2', 'Adverbs of frequency', 'How often: always, usually, often, sometimes, rarely, never.', '頻度の副詞（always, usually, often…）。一般動詞の前、be動詞の後に置く。', [{ s: ['always', 'usually', 'often', 'sometimes', 'rarely', 'seldom', 'never', 'normally', 'occasionally', 'hardly ever'], pos: 'ADV' }], {
    group: 'tenses', quiet: true, ex: 'I usually get up at seven.',
  }),
  P('quantifiers', 'A2', 'some / any / much / many / a lot of', 'How much or how many: some, any, much (uncountable), many (countable), a lot of.', '数量の表現: some / any / much / many / a lot of。', [{ alt: [[T('a lot of', 'lots of', 'a few', 'a little')], [{ s: ['some', 'any', 'much', 'many'], pos: ['DET', 'ADJ'] }]] }], {
    group: 'nouns', quiet: true, ex: 'There isn’t much milk, but there are some eggs.',
  }),
  P('to-purpose', 'A2', 'to + verb (purpose)', 'Why someone does something: I went to the shop to buy bread.', '目的の不定詞: 〜するために。', null, {
    group: 'verbs', ex: 'I went to the shop to buy some bread.',
    vg: (g, c) => g.nonFinite === 'infinitive' && c.role === 'clause' && c.roleInfo.purpose && !g.marker,
  }),
  P('verb-to', 'A2', 'verb + to-infinitive', 'Verbs followed by to + verb: want, decide, hope, plan, need…', '不定詞を目的語にとる動詞（want / decide / hope ＋ to＋原形）。', null, {
    group: 'verbs', ex: 'I want to learn Spanish.',
    // not know [what to do]: that's a question word + to
    vg: (g, c) => g.nonFinite === 'infinitive' && c.role === 'verbcomp' && !c.roleInfo.wh,
  }),
  P('verb-ing', 'A2', 'verb + -ing', 'Verbs followed by an -ing form: enjoy, finish, mind, avoid, keep…', '動名詞を目的語にとる動詞（enjoy / finish / avoid ＋ -ing）。', null, {
    group: 'verbs', ex: 'She has finished writing her report.',
    vg: (g, c) => g.nonFinite === 'ing' && c.role === 'verbcomp',
  }),
  P('so-result', 'A2', 'so (result)', 'Giving the result: It was late, so we went home.', '結果（それで・だから）。', [{ s: ',' }, { s: 'so', pos: ['CCONJ', 'ADV', 'SCONJ'] }, { not: { pos: ['ADJ', 'ADV'] } }], {
    group: 'linking', ex: 'It was raining, so we stayed at home.',
  }),
  P('when-clause', 'A2', 'when (time clause)', 'Saying when something happens: When I got home, I had dinner.', '時を表す節（〜するとき）。未来のことでも現在形を使う。', null, {
    group: 'linking', ex: 'When I arrived, everyone was dancing.',
    clause: (c) => c.role === 'clause' && ['when', 'while', 'before', 'after', 'as soon as', 'until'].includes(c.roleInfo.connector),
  }),
  P('like-would', 'A2', 'Would you like…?', 'Offering and inviting: Would you like some tea?', '申し出・勧誘（Would you like…?）。', [{ s: 'would' }, { s: 'you' }, { b: 'like' }], {
    group: 'phrases', ex: 'Would you like to come to the party?',
  }),
];
