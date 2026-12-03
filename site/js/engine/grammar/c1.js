// CEFR C1 grammar.

import { P, T, GAP, NEG, BE, ING, BASE, PP, COMPARATIVE, ifClause } from './common.js';

const EVER = ['whatever', 'whoever', 'wherever', 'whenever', 'whichever'];
const SUBJ = { pos: ['PRON', 'PROPN', 'DET', 'NOUN'] };

export default [
  P('future-perfect-continuous', 'C1', 'Future perfect continuous', 'How long an activity will have lasted by a future time: By May I’ll have been living here for ten years.', '未来完了進行形（will have been＋-ing）。', null, {
    group: 'future', ex: 'By next June, I will have been working here for ten years.',
    vg: (g) => ['will', 'shall'].includes(g.time) && g.perfect && g.progressive,
  }),
  P('mixed-conditional', 'C1', 'Mixed conditionals', 'A past condition with a present result (or the reverse): If I had taken the job, I would be rich now.', '混合条件文: 過去の仮定＋現在の結果（またはその逆）。', null, {
    group: 'conditionals', ex: 'If I had taken that job, I would be living in London now.',
    clause: (c, m) => ifClause(c) && m.vg && ['would', 'could', 'might'].includes(m.vg.time) && c.vg?.time === 'past' && c.vg.perfect !== m.vg.perfect,
  }),
  P('inverted-conditional', 'C1', 'Inverted conditionals', 'Formal conditionals without if: Had I known… Should you need… Were I you…', '倒置による条件（Had I known… / Should you need… / Were I…）。', [{ s: ['had', 'should', 'were'] }, { pos: ['PRON', 'PROPN'] }, { ...NEG, opt: true }, { pos: ['VERB', 'AUX', 'DET', 'ADJ', 'PART'] }], {
    group: 'conditionals', initial: true, statement: true, ex: 'Had I known you were coming, I would have cooked dinner.',
  }),
  P('negative-inversion', 'C1', 'Inversion after negative adverbials', 'Emphatic word order after never, rarely, not only, hardly, no sooner…: Never have I seen such a mess.', '否定語句の後の倒置（Never have I… / Not only did…）。', [{ alt: [[T('not only', 'no sooner', 'only then', 'only when', 'only after', 'only by', 'not until', 'under no circumstances', 'at no time', 'on no account', 'in no way', 'little', 'never', 'rarely', 'seldom', 'hardly', 'scarcely', 'nowhere')]] }, { gap: 3 }, { pos: 'AUX', not: { s: 'to' } }, SUBJ], {
    group: 'emphasis', initial: true, statement: true, ex: 'Never have I seen such a beautiful sunset.',
  }),
  P('it-cleft', 'C1', 'Cleft sentences (It is … that)', 'Putting one part in focus: It was Tom who broke the window.', '強調構文（It is … that / who）: 強調したい部分を It is と that の間に置く。', null, {
    // the cleft found by roles.js (not It is a pity that…, where that opens the real subject)
    clause: (c) => !!c.roleInfo.cleft,
    group: 'emphasis', ex: 'It was my sister who told me the news.',
  }),
  P('wh-cleft', 'C1', 'Cleft sentences (What … is)', 'Focusing with what: What I need is a holiday.', '強調構文（What … is）: 「〜なのは…だ」。', [{ s: ['what', 'all'] }, { gap: 6 }, { b: 'be', pos: 'AUX' }], {
    group: 'emphasis', initial: true, statement: true, ex: 'What I really need is a long holiday.',
  }),
  P('the-more', 'C1', 'The more …, the more …', 'Two things changing together: The more you practise, the better you get.', '「〜すればするほど、ますます…」。', [{ s: 'the' }, COMPARATIVE, { gap: 6 }, { s: ',', opt: true }, { s: 'the' }, COMPARATIVE], {
    group: 'comparison', ex: 'The more you practise, the better you will become.',
  }),
  P('its-time', 'C1', 'It’s (high) time + past', 'Something should already be happening: It’s time we left.', '「もう〜する時間だ」（It’s time＋主語＋過去形）。', [T("it's time", 'it is time', "it's high time", 'it is high time', "it's about time", 'it is about time'), { pos: ['PRON', 'PROPN'] }, { form: ['past', 'ed'] }], {
    group: 'conditionals', ex: 'It is high time we went home.',
  }),
  P('if-only', 'C1', 'if only', 'A strong wish or regret: If only I had listened!', '強い願望・後悔（If only…!）。', [T('if only')], {
    group: 'conditionals', ex: 'If only I had more time!',
  }),
  P('impersonal-passive', 'C1', 'It is said that … / He is said to …', 'Reporting what people in general think, formally: It is believed that the painting is genuine.', '一般的な見方を伝える受動態（It is said that… / be said to…）。', [{ alt: [[{ s: 'it' }, BE, { pos: 'ADV', opt: true }, { s: ['said', 'believed', 'thought', 'reported', 'known', 'claimed', 'expected', 'considered', 'rumoured', 'rumored', 'estimated', 'understood', 'alleged'] }, { s: 'that' }], [BE, { s: ['said', 'believed', 'thought', 'reported', 'known', 'claimed', 'expected', 'considered', 'rumoured', 'rumored', 'alleged'] }, { s: 'to' }, BASE]] }], {
    group: 'voice', ex: 'It is believed that the painting is genuine.',
  }),
  P('perfect-participle', 'C1', 'Having + past participle', 'A completed action before the main one: Having finished the report, she went home.', '完了分詞構文（Having＋過去分詞）: 〜し終えてから。', [{ s: 'having' }, { s: 'not', opt: true }, { s: 'been', opt: true }, PP], {
    group: 'linking', initial: true, ex: 'Having finished her work, she went home.',
  }),
  P('no-matter', 'C1', 'no matter / whatever / however', 'Whatever the situation: No matter how hard I try, I can’t do it.', '「たとえ何（どんなに）〜でも」（no matter how / whatever / however）。', [{ alt: [[T('no matter')], [{ s: EVER }, GAP(6), { s: ',' }], [{ s: ',' }, { s: EVER }], [{ s: 'however' }, { pos: ['ADJ', 'ADV'] }]] }], {
    // whatever / whoever only when set off by a comma (Whatever happens, …; …, whatever
    // happens): Whoever wins gets a prize and Take whatever you want aren't "no matter"
    group: 'linking', ex: 'No matter how hard I try, I cannot understand him.',
  }),
  P('might-as-well', 'C1', 'might / may as well', 'There is no better option: We might as well go home.', '「〜したほうがましだ・〜してもいい」（might as well）。', [{ s: ['might', 'may'] }, { s: 'as' }, { s: 'well' }, BASE], {
    group: 'modals', ex: 'The last bus has gone, so we might as well walk.',
  }),
  P('needs-doing', 'C1', 'need + -ing (passive meaning)', 'Something needs to be done: The car needs washing.', '「〜される必要がある」（need＋-ing ＝ need to be done）。', [{ b: 'need', pos: 'VERB' }, { pos: 'VERB', form: 'ing' }], {
    group: 'voice', ex: 'The windows need cleaning.',
  }),
  P('fronting', 'C1', 'Fronting for emphasis', 'Moving an adverbial to the front with inversion: Down came the rain. Here comes the bus.', '倒置による強調（Here comes… / Down came…）。', [{ s: ['here', 'there', 'down', 'up', 'out', 'in', 'away', 'off'], pos: ['ADV', 'ADP', 'PRON'] }, { pos: 'VERB', b: ['come', 'go', 'stand', 'sit', 'lie', 'run', 'fly'] }, { pos: ['DET', 'NOUN', 'PROPN'] }], {
    group: 'emphasis', initial: true, ex: 'Here comes the bus.',
  }),
  P('do-emphasis', 'C1', 'Emphatic do', 'do / does / did before the verb for emphasis or contrast: I did lock the door!', '強調の do（I did lock the door!）。', [{ s: ['do', 'does', 'did'], pos: 'AUX' }, { pos: 'ADV', opt: true }, { pos: 'VERB', form: 'base' }], {
    group: 'emphasis', before: { pos: ['PRON', 'PROPN', 'NOUN'] }, statement: true, ex: 'I did lock the door, I promise.',
  }),
];
