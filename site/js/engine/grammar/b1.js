// CEFR B1 grammar.

import { P, T, NEG, BE, ING, BASE, PP, ADJ_ADV, simple, active, ifClause, isWill, opener, introOf } from './common.js';

const MAIN_FUTURE = (m) => m.vg && (isWill(m.vg) || ['can', 'may', 'might', 'should', 'must'].includes(m.vg.time) || m.vg.imperative || m.vg.semi === 'goingTo');

export default [
  P('present-perfect-continuous', 'B1', 'Present perfect continuous', 'An activity that started in the past and is still going on (or just stopped): I’ve been waiting for an hour.', '現在完了進行形（have been＋-ing）: 過去から今まで続いている動作。', null, {
    group: 'tenses', ex: 'I have been learning English for three years.',
    vg: (g) => g.time === 'present' && g.perfect && g.progressive,
  }),
  P('past-perfect', 'B1', 'Past perfect', 'Something that happened before another past event: When I arrived, the film had started.', '過去完了（had＋過去分詞）: 過去のある時点より前の出来事。', null, {
    group: 'tenses', ex: 'When we arrived, the train had already left.',
    vg: (g) => g.time === 'past' && g.perfect && !g.progressive && active(g),
  }),
  P('used-to', 'B1', 'used to', 'Past habits and states that are no longer true: I used to live in Paris.', '過去の習慣・状態（used to＋原形）: 今はもう違う。', null, {
    group: 'tenses', ex: 'I used to play tennis every weekend.',
    vg: (g) => g.semi === 'usedTo',
  }),
  P('passive-present', 'B1', 'Passive (present simple)', 'Focusing on the action, not who does it: English is spoken here.', '受動態（現在）: am / is / are＋過去分詞。', null, {
    group: 'voice', ex: 'These cars are made in Germany.',
    vg: (g) => g.passive && g.time === 'present' && simple(g),
  }),
  P('passive-past', 'B1', 'Passive (past simple)', 'Focusing on what happened to something: The bridge was built in 1890.', '受動態（過去）: was / were＋過去分詞。', null, {
    group: 'voice', ex: 'The bridge was built in 1890.',
    vg: (g) => g.passive && g.time === 'past' && simple(g),
  }),
  P('zero-conditional', 'B1', 'Zero conditional', 'Things that are always true when something happens: If you heat ice, it melts.', 'ゼロ条件文: if＋現在形, 現在形（いつも成り立つこと）。', null, {
    group: 'conditionals', ex: 'If you heat ice, it melts.',
    clause: (c, m) => ifClause(c) && opener(c) === 'if' && c.vg?.time === 'present' && !c.vg.perfect && m.vg?.time === 'present' && !m.vg.imperative && simple(m.vg),
  }),
  P('first-conditional', 'B1', 'First conditional', 'A real possibility in the future: If it rains, we’ll stay at home.', '第一条件文: if＋現在形, will＋原形（実際に起こりうる未来の条件）。', null, {
    group: 'conditionals', ex: 'If it rains tomorrow, we will stay at home.',
    clause: (c, m) => ifClause(c) && ['if', 'unless', 'as long as', 'provided that', 'in case'].includes(opener(c)) && c.vg?.time === 'present' && MAIN_FUTURE(m),
  }),
  P('second-conditional', 'B1', 'Second conditional', 'An imagined or unlikely situation now or in the future: If I won the lottery, I would travel.', '第二条件文（仮定法過去）: if＋過去形, would＋原形（現在・未来の非現実的な仮定）。', null, {
    group: 'conditionals', ex: 'If I had more time, I would learn the piano.',
    clause: (c, m) => ifClause(c) && c.vg?.time === 'past' && !c.vg.perfect && ['would', 'could', 'might'].includes(m.vg?.time) && !m.vg.perfect,
  }),
  P('unless', 'B1', 'unless', 'If … not: You won’t pass unless you study.', '「〜しない限り」（＝ if … not）。', [{ s: 'unless' }], {
    group: 'conditionals', ex: 'You will miss the bus unless you hurry.',
  }),
  P('relative-clause', 'B1', 'Relative clauses (who / which / that)', 'A clause describing a noun: the man who lives next door, the book that I read.', '関係詞節: 名詞の後に who / which / that で説明を加える。', null, {
    group: 'clauses', ex: 'The woman who lives next door is a doctor.',
    clause: (c, m, chunks) => c.role === 'modifier' && c.roleInfo.clause && !c.roleInfo.content && ['who', 'which', 'that', 'whom'].includes(introOf(c, chunks)?.tokens[0].lower) && chunks[introOf(c, chunks).id - 1]?.tokens.slice(-1)[0].surface !== ',',
  }),
  P('relative-where', 'B1', 'Relative clauses (where / when / whose)', 'Describing a place (where), a time (when) or a possessor (whose): the town where I grew up.', '関係副詞 where / when、所有の whose。', null, {
    group: 'clauses', ex: 'This is the town where I grew up.',
    clause: (c, m, chunks) => c.role === 'modifier' && c.roleInfo.clause && ['where', 'when', 'whose'].includes(introOf(c, chunks)?.tokens[0].lower) && chunks[introOf(c, chunks).id - 1]?.tokens.slice(-1)[0].surface !== ',',
  }),
  P('contact-clause', 'B1', 'Relative clause without who / that', 'The relative word can be left out when it is the object: the film [I saw].', '目的格の関係代名詞の省略（the film I saw）。', null, {
    group: 'clauses', ex: 'The film we saw last night was brilliant.',
    clause: (c, m, chunks) => c.role === 'modifier' && c.roleInfo.clause && c.vg?.finite && !introOf(c, chunks) && m.type === 'NP',
  }),
  P('reported-speech', 'B1', 'Reported speech', 'Saying what someone said, usually moving tenses back: She said (that) she was tired.', '間接話法: said / told ＋ (that) 節。時制を一つ過去にずらす。', null, {
    group: 'reported', ex: 'She said that she was tired.',
    clause: (c, m) => c.role === 'quote' && m.vg && ['say', 'tell', 'ask', 'explain', 'reply', 'answer', 'promise', 'admit', 'claim', 'announce'].includes(m.vg.verb) && m.vg.time === 'past',
  }),
  P('think-that', 'B1', 'think / know / hope (that) …', 'Verbs followed by a that-clause (that can be left out): I think (that) you’re right.', 'that 節を目的語にとる動詞（think / know / hope ＋ (that) 節）。', null, {
    group: 'clauses', ex: 'I hope that you enjoy the party.',
    clause: (c, m, chunks) => c.role === 'quote' && ['', 'that'].includes(c.roleInfo.connector || '') && !['question', 'relative'].includes(introOf(c, chunks)?.role) && !introOf(c, chunks)?.wh && m.vg && ['think', 'know', 'hope', 'believe', 'feel', 'guess', 'suppose', 'expect', 'realize', 'realise', 'remember', 'forget', 'understand', 'agree', 'notice', 'decide'].includes(m.vg.verb),
  }),
  P('question-tag', 'B1', 'Question tags', 'A short question at the end to check or invite agreement: It’s cold, isn’t it?', '付加疑問（…, isn’t it?）: 確認・同意を求める。', [{ s: ',' }, { pos: 'AUX' }, { ...NEG, opt: true }, { pos: 'PRON' }, { s: '?' }], {
    group: 'questions', ex: 'It’s a beautiful day, isn’t it?',
  }),
  P('although', 'B1', 'although / though / even though', 'Contrast between two ideas: Although it was cold, we went out.', '譲歩（〜だけれども）。', [{ alt: [[T('even though')], [{ s: ['although', 'though'], pos: 'SCONJ' }]] }], {
    before: { not: { s: 'as' } }, // as though is as-if's
    group: 'linking', ex: 'Although it was raining, we went for a walk.',
  }),
  P('so-that-purpose', 'B1', 'so that (purpose)', 'Purpose with a clause: I left early so that I could catch the train.', '目的（〜するように）: so that ＋ 節（can / could / will がよく続く）。', [T('so that'), { pos: ['PRON', 'PROPN', 'DET', 'NOUN'] }], {
    group: 'linking', ex: 'I left early so that I could catch the train.',
  }),
  P('in-order-to', 'B1', 'in order to', 'A more formal way to give a purpose: in order to + verb.', '目的（〜するために）: in order to ＋原形。', [T('in order to', 'so as to'), { ...NEG, opt: true }, BASE], {
    group: 'verbs', ex: 'She works hard in order to save money.',
  }),
  P('so-adj-that', 'B1', 'so … that / such … that', 'Cause and result: It was so hot that we stayed inside.', '「とても〜なので…」: so＋形容詞＋that / such＋名詞＋that。', [{ alt: [[{ s: 'so' }, ADJ_ADV], [{ s: 'such' }, { s: ['a', 'an'], opt: true }, { pos: 'ADJ', opt: true }, { pos: 'NOUN' }]] }, { s: 'that' }], {
    group: 'linking', ex: 'The film was so boring that I fell asleep.',
  }),
  P('too-to', 'B1', 'too … to', 'More than possible for something: He’s too young to drive.', '「〜すぎて…できない」: too＋形容詞＋to＋原形。', [{ s: 'too' }, ADJ_ADV, { s: 'to' }, BASE], {
    group: 'comparison', ex: 'He is too young to drive a car.',
  }),
  P('enough-to', 'B1', '… enough to', 'As much as needed to do something: She’s old enough to vote.', '「…するのに十分〜」: 形容詞＋enough＋to＋原形。', [ADJ_ADV, { s: 'enough' }, { s: 'to' }, BASE], {
    group: 'comparison', ex: 'She is old enough to vote.',
  }),
  P('gerund-subject', 'B1', '-ing form as subject', 'An activity as the subject: Swimming is good exercise.', '動名詞が主語（〜することは）。', null, {
    group: 'verbs', ex: 'Swimming is good for your health.',
    vg: (g, c) => g.nonFinite === 'ing' && c.role === 'subject',
  }),
  P('make-let', 'B1', 'make / let + object + verb', 'Causing (make) or allowing (let) someone to do something: My parents let me stay up late.', '使役: make（〜させる）/ let（〜させてあげる）＋ 目的語 ＋ 原形。', [{ b: ['make', 'let', 'help'], pos: 'VERB' }, { pos: ['PRON', 'PROPN'] }, { pos: ['VERB'], form: 'base' }], {
    group: 'voice', ex: 'My parents let me stay up late.',
  }),
  P('both-either-neither', 'B1', 'both … and / either … or / neither … nor', 'Pairing two things: both A and B, either A or B, neither A nor B.', '相関接続詞: both A and B / either A or B / neither A nor B。', [{ alt: [[{ s: 'both' }, { gap: 4 }, { s: 'and' }], [{ s: 'either' }, { gap: 4 }, { s: 'or' }], [{ s: 'neither' }, { gap: 4 }, { s: 'nor' }]] }], {
    group: 'linking', ex: 'You can have either tea or coffee.',
  }),
  P('would-you-mind', 'B1', 'Would you mind + -ing?', 'A polite request: Would you mind opening the window?', '丁寧な依頼: Would you mind ＋ -ing?（〜していただけますか）', [{ s: ['would', 'do'] }, { s: 'you' }, { b: 'mind' }, ING], {
    group: 'phrases', ex: 'Would you mind closing the door?',
  }),
  P('present-perfect-ever', 'B1', 'ever / never / just / already / yet', 'Adverbs used with the present perfect: Have you ever been to Japan? I’ve just eaten.', '現在完了とよく使う副詞（ever / never / just / already / yet）。', [{ b: 'have', pos: 'AUX', form: ['pres', 'pres3'] }, { pos: ['PRON', 'PROPN'], opt: true }, { s: ['ever', 'never', 'just', 'already'] }, PP], {
    group: 'tenses', ex: 'Have you ever been to Japan?',
  }),
  P('might-could-possibility', 'B1', 'must / might / can’t (deduction)', 'Guessing about the present from evidence: She must be tired. That can’t be true.', '現在の推量: must（〜に違いない）、might（〜かもしれない）、can’t（〜のはずがない）＋ be。', [{ s: ['must', 'might', 'may', 'could', 'ca', "can't", 'cannot'] }, { ...NEG, opt: true }, { s: 'be' }, { pos: ['ADJ', 'DET', 'PRON', 'ADV', 'NOUN'] }], {
    group: 'modals', ex: 'You must be hungry after your long journey.',
  }),
];
