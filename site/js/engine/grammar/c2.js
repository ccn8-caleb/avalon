// CEFR C2 grammar.

import { P, T, NEG, BE, BASE } from './common.js';

export default [
  P('subjunctive', 'C2', 'Subjunctive (that he go)', 'After suggest, insist, essential… formal English uses the base form: I insist that he leave.', '仮定法現在: suggest / insist / essential などの後の that 節で原形を使う。', [{ alt: [[{ b: ['suggest', 'recommend', 'insist', 'demand', 'propose', 'require', 'request', 'ask', 'urge'] }], [{ s: ['essential', 'vital', 'important', 'necessary', 'crucial', 'imperative'] }]] }, { s: 'that' }, { s: ['he', 'she', 'it'], pos: 'PRON' }, { s: 'not', opt: true }, { pos: ['VERB', 'AUX'], form: 'base' }], {
    group: 'conditionals', ex: 'The doctor recommended that she rest for a week.',
  }),
  P('were-to', 'C2', 'If … were to', 'A very hypothetical future condition: If the company were to close, many would lose their jobs.', '仮定（if … were to＋原形）: 万一〜したら。', [{ s: 'if' }, { gap: 4 }, { s: 'were' }, { s: 'to' }, BASE], {
    group: 'conditionals', ex: 'If the factory were to close, hundreds would lose their jobs.',
  }),
  P('but-for', 'C2', 'But for / Were it not for', 'Formal “if it weren’t for”: But for your help, I would have failed.', '「〜がなければ」（But for / Were it not for / Had it not been for）。', [T('but for', 'were it not for', 'had it not been for', 'if it were not for', "if it weren't for", 'if it had not been for', "if it hadn't been for")], {
    group: 'conditionals', ex: 'But for your help, I would have failed.',
  }),
  P('lest', 'C2', 'lest', 'Formal: so that … not, for fear that: He spoke quietly lest he wake the baby.', '「〜しないように」（lest＋原形 / should）。', [{ s: 'lest' }], {
    group: 'linking', ex: 'She wrote it down lest she forget.',
  }),
  P('be-to', 'C2', 'be to + verb', 'Formal arrangements and instructions: The President is to visit Japan.', '予定・義務（be to＋原形）: 公式の予定・指示。', [{ s: ['am', 'is', 'are', 'was', 'were'] }, { s: 'to' }, { pos: ['VERB', 'AUX'], form: 'base' }], {
    group: 'future', ex: 'The President is to visit Japan next month.',
  }),
  P('so-inversion', 'C2', 'So / Such + inversion', 'Formal emphasis: So difficult was the exam that nobody passed.', '倒置による強調（So + 形容詞 + be + 主語 + that…）。', [{ s: ['so', 'such'] }, { pos: ['ADJ', 'ADV'], opt: true }, { b: 'be', pos: 'AUX' }, { gap: 4 }, { s: 'that' }], {
    group: 'emphasis', initial: true, ex: 'So difficult was the exam that nobody passed.',
  }),
  P('nominal-relative', 'C2', 'Whatever / whoever as subject or object', 'Free relative clauses: Whoever wins will get a prize.', '複合関係詞（Whoever / Whatever …）が主語・目的語になる。', [{ s: ['whoever', 'whatever', 'whichever'] }, { gap: 6, stop: /^,$/ }, { kind: ['modal', 'aux'] }], {
    // not across a comma: Whatever happens, I will… is no-matter's
    group: 'clauses', initial: true, ex: 'Whoever finishes first will win a prize.',
  }),
];
