// CEFR B2 grammar.

import { P, T, NEG, BE, ING, BASE, PP, simple, active, ifClause, opener, introOf } from './common.js';

export default [
  P('past-perfect-continuous', 'B2', 'Past perfect continuous', 'An activity going on up to a point in the past: I had been working all day.', '過去完了進行形（had been＋-ing）。', null, {
    group: 'tenses', ex: 'She had been working there for ten years when she retired.',
    vg: (g) => g.time === 'past' && g.perfect && g.progressive,
  }),
  P('future-continuous', 'B2', 'Future continuous', 'An action in progress at a future time: This time tomorrow I’ll be flying to Rome.', '未来進行形（will be＋-ing）。', null, {
    group: 'future', ex: 'This time tomorrow I will be lying on a beach.',
    vg: (g) => ['will', 'shall'].includes(g.time) && g.progressive && !g.perfect,
  }),
  P('future-perfect', 'B2', 'Future perfect', 'Something completed before a future time: By June I’ll have finished.', '未来完了（will have＋過去分詞）: 未来のある時点までに完了していること。', null, {
    group: 'future', ex: 'By next year, I will have finished my degree.',
    vg: (g) => ['will', 'shall'].includes(g.time) && g.perfect && !g.progressive,
  }),
  P('third-conditional', 'B2', 'Third conditional', 'Imagining a different past: If I had known, I would have told you.', '第三条件文（仮定法過去完了）: if＋had＋過去分詞, would have＋過去分詞。', null, {
    group: 'conditionals', ex: 'If I had known about the party, I would have come.',
    clause: (c, m) => ifClause(c) && c.vg?.time === 'past' && c.vg.perfect && ['would', 'could', 'might'].includes(m.vg?.time) && m.vg.perfect,
  }),
  P('wish-past', 'B2', 'wish / if only + past', 'Wanting the present to be different: I wish I had more time.', '現在の願望（wish＋過去形）: 今そうでないことを望む。', null, {
    group: 'conditionals', ex: 'I wish I had a bigger flat.',
    clause: (c, m) => c.role === 'quote' && m.vg?.verb === 'wish' && (c.vg?.time === 'past' || c.vg?.time === 'could') && !c.vg.perfect,
  }),
  P('wish-past-perfect', 'B2', 'wish + past perfect', 'Regret about the past: I wish I hadn’t said that.', '過去への後悔（wish＋過去完了）。', null, {
    group: 'conditionals', ex: 'I wish I had studied harder at school.',
    clause: (c, m) => c.role === 'quote' && m.vg?.verb === 'wish' && c.vg?.time === 'past' && c.vg.perfect,
  }),
  P('wish-would', 'B2', 'wish + would', 'Wanting someone else to change their behaviour: I wish you would stop.', '他者の行動への不満・願望（wish＋would）。', null, {
    group: 'conditionals', ex: 'I wish you would listen to me.',
    clause: (c, m) => c.role === 'quote' && m.vg?.verb === 'wish' && c.vg?.time === 'would',
  }),
  P('passive-perfect', 'B2', 'Passive (perfect and continuous)', 'Passives in other tenses: has been built, is being repaired, had been sold.', '受動態（完了・進行）: has been done / is being done など。', null, {
    group: 'voice', ex: 'The road is being repaired at the moment.',
    vg: (g) => g.passive && ['present', 'past'].includes(g.time) && (g.perfect || g.progressive),
  }),
  P('passive-modal', 'B2', 'Passive with modals', 'will / can / must / should + be + past participle: It must be done today.', '助動詞を含む受動態（must be done / will be sent）。', null, {
    group: 'voice', ex: 'The work must be finished by Friday.',
    vg: (g) => g.passive && g.time && !['present', 'past'].includes(g.time) && !g.perfect,
  }),
  P('passive-infinitive', 'B2', 'Passive infinitive and -ing', 'to be + past participle, being + past participle: I don’t like being told what to do.', '受動態の不定詞・動名詞（to be done / being done）。', null, {
    group: 'voice', ex: 'Nobody likes being told what to do.',
    vg: (g) => g.passive && !g.finite,
  }),
  P('causative-have', 'B2', 'have / get something done', 'Arranging for someone else to do something: I had my hair cut.', '使役（have / get ＋ 目的語 ＋ 過去分詞）: 〜してもらう・〜される。', [{ b: ['have', 'get'], pos: 'VERB' }, { pos: ['DET', 'PRON'], opt: true }, { pos: 'ADJ', opt: true }, { pos: ['NOUN', 'PRON'], not: { s: ['i', 'you', 'he', 'she', 'we', 'they'] } }, { alt: [[{ pos: 'VERB', form: ['pastpart', 'ed', 'past'] }], [{ pos: 'VERB', s: ['cut', 'set', 'put', 'done', 'fixed'] }]] }], {
    group: 'voice', ex: 'We are having our kitchen painted next week.',
  }),
  P('modal-perfect', 'B2', 'must / might / can’t have + past participle', 'Deduction about the past: She must have forgotten. He can’t have seen us.', '過去の推量（must have / might have / can’t have＋過去分詞）。', null, {
    group: 'modals', ex: 'They must have missed the train.',
    vg: (g) => ['must', 'might', 'may', 'can', 'could'].includes(g.time) && g.perfect && (g.time !== 'could' || g.negative),
  }),
  P('should-have', 'B2', 'should have / could have + past participle', 'Criticism, regret or a missed possibility: You should have told me. We could have won.', '過去への後悔・非難（should have）、実現しなかった可能性（could have）。', null, {
    group: 'modals', ex: 'You should have told me the truth.',
    vg: (g) => (g.time === 'should' || g.time === 'ought' || (g.time === 'could' && !g.negative)) && g.perfect,
  }),
  P('had-better', 'B2', 'had better', 'Strong advice, often with a warning: You’d better leave now.', '強い忠告（had better＋原形）: 〜したほうがいい（さもないと…）。', null, {
    group: 'modals', ex: 'You had better hurry or you will miss the bus.',
    vg: (g) => g.semi === 'hadBetter',
  }),
  P('would-rather', 'B2', 'would rather', 'Preference: I’d rather stay in tonight.', '好み（would rather＋原形）: むしろ〜したい。', null, {
    group: 'modals', ex: 'I would rather stay at home tonight.',
    vg: (g) => g.semi === 'wouldRather',
  }),
  P('be-supposed-to', 'B2', 'be supposed to', 'What is expected or arranged: You’re supposed to wear a tie.', '予定・義務（be supposed to）: 〜することになっている。', null, {
    group: 'modals', ex: 'We are supposed to be there at eight.',
    vg: (g) => g.semi === 'supposedTo',
  }),
  P('be-about-to', 'B2', 'be about to', 'Something will happen very soon: The film is about to start.', '「まさに〜しようとしている」（be about to＋原形）。', null, {
    group: 'future', ex: 'Hurry up, the film is about to start.',
    vg: (g) => g.semi === 'aboutTo',
  }),
  P('be-likely-to', 'B2', 'be likely / bound / sure to', 'How probable something is: Prices are likely to rise.', '可能性・確実性（be likely to / be bound to / be sure to）。', [BE, { s: ['likely', 'unlikely', 'bound', 'sure', 'certain'] }, { s: 'to' }, BASE], {
    group: 'future', ex: 'Prices are likely to rise next year.',
  }),
  P('used-to-ing', 'B2', 'be / get used to + -ing', 'Being or becoming accustomed to something: I’m used to getting up early.', '「〜に慣れている / 慣れる」（be / get used to ＋ 名詞・-ing）。', [{ b: ['be', 'get'] }, { pos: 'ADV', opt: true }, { s: 'used' }, { s: 'to' }, { not: { form: 'base', pos: 'VERB' } }], {
    group: 'verbs', ex: 'I am used to getting up early.',
  }),
  P('non-defining-relative', 'B2', 'Non-defining relative clauses', 'Extra information about a noun, between commas: My brother, who lives in Leeds, is a teacher.', '非制限用法の関係詞節: カンマで区切り、補足情報を加える（that は使わない）。', null, {
    group: 'clauses', ex: 'My brother, who lives in Leeds, is a teacher.',
    clause: (c, m, chunks) => c.role === 'modifier' && c.roleInfo.clause && ['who', 'which', 'whose', 'where', 'whom'].includes(introOf(c, chunks)?.tokens[0].lower) && chunks[introOf(c, chunks).id - 1]?.tokens.slice(-1)[0].surface === ',',
  }),
  P('participle-clause', 'B2', 'Participle clauses', 'An -ing or -ed clause instead of a full clause: Walking home, I saw an accident.', '分詞構文: -ing / 過去分詞で始まる節（〜しながら・〜して）。', null, {
    group: 'linking', ex: 'Walking along the beach, we found a starfish.',
    vg: (g, c) => (g.nonFinite === 'ing' || g.nonFinite === 'pastpart') && c.role === 'clause' && !g.marker,
  }),
  P('reduced-relative', 'B2', 'Participle after a noun', 'An -ing or past participle describing a noun: the man sitting there, a letter written in 1900.', '名詞を後ろから修飾する分詞（the man sitting there）。', null, {
    group: 'clauses', ex: 'The man sitting next to me was reading a newspaper.',
    vg: (g, c) => (g.nonFinite === 'ing' || g.nonFinite === 'pastpart') && c.role === 'modifier',
  }),
  P('despite', 'B2', 'despite / in spite of', 'Contrast with a noun or -ing: Despite the rain, we went out.', '「〜にもかかわらず」（despite / in spite of ＋ 名詞・-ing）。', [{ alt: [[T('in spite of')], [{ s: 'despite' }]] }], {
    group: 'linking', ex: 'Despite the bad weather, we enjoyed the trip.',
  }),
  P('whereas', 'B2', 'whereas / while (contrast)', 'Comparing two different facts: I like tea, whereas my wife prefers coffee.', '対比（〜であるのに対して）。', [{ s: 'whereas' }], {
    group: 'linking', ex: 'I love the city, whereas my wife prefers the countryside.',
  }),
  P('in-case', 'B2', 'in case', 'Doing something as a precaution: Take an umbrella in case it rains.', '「〜するといけないから・〜の場合に備えて」。', [T('in case'), { not: { s: 'of' } }], {
    group: 'conditionals', ex: 'Take an umbrella in case it rains.',
  }),
  P('provided-that', 'B2', 'as long as / provided (that)', 'A condition that must be met: You can go as long as you’re back by ten.', '条件（〜さえすれば・〜という条件で）。', [T('as long as', 'provided that', 'providing that', 'provided', 'on condition that')], {
    group: 'conditionals', ex: 'You can borrow my car as long as you drive carefully.',
  }),
  P('as-if', 'B2', 'as if / as though', 'How something seems: He looks as if he hasn’t slept.', '「まるで〜のように」。', [T('as if', 'as though')], {
    group: 'linking', ex: 'She looks as if she has seen a ghost.',
  }),
  P('not-only', 'B2', 'not only … but also', 'Adding a second, often stronger, point: She not only sings but also writes songs.', '「〜だけでなく…も」。', [{ s: 'not' }, { s: 'only' }, { gap: 8 }, { s: 'but' }, { s: 'also', opt: true }], {
    group: 'linking', ex: 'He is not only clever but also very kind.',
  }),
  P('whether', 'B2', 'whether (or not)', 'An indirect yes/no question or two alternatives: I don’t know whether he’s coming.', '「〜かどうか」。', [{ s: 'whether' }], {
    group: 'clauses', ex: 'I am not sure whether he will come.',
  }),
  P('embedded-question', 'B2', 'Indirect questions', 'A question inside a sentence keeps statement word order: Can you tell me where the station is?', '間接疑問: 疑問詞＋主語＋動詞の語順になる。', null, {
    group: 'questions', ex: 'Can you tell me where the station is?',
    // (also if / whether: I wonder if he'll come)
    clause: (c, m, chunks) => c.role === 'quote' && (introOf(c, chunks)?.role === 'question' || !!introOf(c, chunks)?.wh || ['if', 'whether'].includes(c.roleInfo.connector)),
  }),
  P('reporting-verbs', 'B2', 'Reporting verbs + to / -ing', 'Verbs that summarise what someone said: She advised me to rest. He denied stealing it.', '伝達動詞（advise / warn / deny / suggest…）の型。', [{ b: ['advise', 'warn', 'remind', 'persuade', 'encourage', 'invite', 'urge', 'beg', 'order', 'forbid'], pos: 'VERB' }, { pos: ['PRON', 'PROPN', 'NOUN'] }, { s: 'to', opt: true }, { s: 'not', opt: true }, BASE], {
    group: 'reported', ex: 'The doctor advised me to rest.',
  }),
  P('suggest-ing', 'B2', 'suggest / recommend + -ing', 'Making a suggestion: He suggested going to the beach.', '提案（suggest / recommend ＋ -ing）。', [{ b: ['suggest', 'recommend', 'propose'], pos: 'VERB' }, ING], {
    group: 'reported', ex: 'She suggested going for a walk.',
  }),
];
