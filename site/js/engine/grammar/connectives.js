// Linking words that join one sentence to the last (however, therefore…), each
// with its logic function. They count only at the start of a sentence or clause.

import { P, T } from './common.js';

const C = (id, label, en, ja, words, logic, ex, { steps, ...extra } = {}) => P(id, 'extra', label, en, ja, steps || [T(...words)], { group: 'connectives', initial: true, logic, ex, ...extra });

export default [
  C('however', 'However', 'Contrast with what came before.', 'しかし（前の内容との対比・逆接）。', ['however'], 'contrast', 'The plan was good. However, it was too expensive.', {
    // not "However hard I try…" (no matter how)
    steps: [{ s: 'however' }, { not: { pos: ['ADJ', 'ADV'] } }],
  }),
  C('on-the-other-hand', 'On the other hand', 'Introduces the opposite side of a point.', '一方で（別の側面）。', ['on the other hand', 'in contrast', 'by contrast', 'conversely'], 'contrast', 'Cities are exciting. On the other hand, they can be very noisy.'),
  C('nevertheless', 'Nevertheless / Nonetheless', 'Even so: the point stands despite what was said.', 'それにもかかわらず。', ['nevertheless', 'nonetheless', 'even so', 'still', 'all the same'], 'concession', 'The hotel was old. Nevertheless, we had a great time.'),
  C('admittedly', 'Admittedly / Of course', 'Grants a point before arguing against it.', '確かに（譲歩して認める）。', ['admittedly', 'granted', 'of course', 'certainly', 'it is true that'], 'concession', 'Admittedly, the car is expensive, but it is very reliable.'),
  C('therefore', 'Therefore / As a result', 'What follows from what was said.', 'したがって・その結果。', ['therefore', 'as a result', 'consequently', 'thus', 'hence', 'accordingly', 'for this reason', 'so'], 'result', 'He missed the train. As a result, he was late for work.', {
    // ", so we stayed" is so-result's: hidden where that covers it
    generic: true,
    // not So tired was she… / So many people came (so + adjective or adverb)
    steps: [{ alt: [[T('therefore', 'as a result', 'consequently', 'thus', 'hence', 'accordingly', 'for this reason')], [{ s: 'so' }, { not: { pos: ['ADJ', 'ADV'] } }]] }],
  }),
  C('moreover', 'Moreover / Furthermore', 'Adds a further point, often a stronger one.', 'さらに（追加）。', ['moreover', 'furthermore', 'in addition', 'additionally', 'besides', 'what is more', "what's more", 'also'], 'addition', 'The flat is cheap. Moreover, it is close to the station.'),
  C('for-example', 'For example', 'Gives an example or evidence.', '例えば。', ['for example', 'for instance', 'to illustrate', 'such as'], 'example', 'Fruit is good for you. For example, oranges contain a lot of vitamins.'),
  C('in-other-words', 'In other words', 'Restates the point more simply.', '言い換えれば・つまり。', ['in other words', 'that is', 'that is to say', 'namely', 'put simply', 'to put it another way'], 'rephrase', 'He is a vegan. In other words, he does not eat any animal products.'),
  C('in-conclusion', 'In conclusion / To sum up', 'Draws the conclusion or sums up.', '結論として・まとめると。', ['in conclusion', 'to sum up', 'to conclude', 'in summary', 'in short', 'overall', 'all in all', 'on the whole', 'ultimately', 'in brief'], 'conclusion', 'In conclusion, regular exercise improves both body and mind.'),
  C('firstly', 'Firstly / Finally', 'Orders points or events.', '第一に・最後に（順序）。', ['firstly', 'first of all', 'first', 'secondly', 'second', 'thirdly', 'next', 'then', 'after that', 'afterwards', 'finally', 'lastly', 'to begin with', 'meanwhile', 'eventually', 'subsequently'], 'sequence', 'First of all, preheat the oven. Then mix the flour and eggs.'),
  C('because-of-this', 'This is because', 'Gives the reason for the previous sentence.', 'これは〜だからだ（理由）。', ['this is because', 'that is because', 'the reason is that', 'this is due to', 'the reason for this is'], 'cause', 'Many shops closed. This is because people now shop online.'),
  C('in-fact', 'In fact / Actually', 'Adds a stronger or more accurate point.', '実際は（強調・修正）。', ['in fact', 'actually', 'indeed', 'as a matter of fact', 'in reality'], 'addition', 'The test was not hard. In fact, it was quite easy.'),
  C('similarly', 'Similarly / Likewise', 'Points out something alike.', '同様に。', ['similarly', 'likewise', 'in the same way', 'equally'], 'addition', 'Cats need regular food. Similarly, dogs need daily walks.'),
  C('otherwise', 'Otherwise', 'What happens if not: a condition.', 'さもなければ。', ['otherwise', 'if not', 'or else'], 'condition', 'You need to leave now. Otherwise, you will miss your flight.'),
  C('instead', 'Instead / Rather', 'Replaces one idea with another.', 'その代わりに。', ['instead', 'rather', 'alternatively'], 'contrast', 'We did not take the bus. Instead, we walked.'),
  C('as-for', 'As for / Regarding', 'Introduces or shifts the topic.', '〜について言えば（話題の提示・転換）。', ['as for', 'regarding', 'with regard to', 'as far as', 'speaking of', 'when it comes to', 'concerning', 'by the way', 'incidentally'], 'topic', 'The food was great. As for the service, it was a little slow.'),
  C('to-this-end', 'To this end', 'Says what something is for.', 'この目的のために。', ['to this end', 'with this in mind', 'for this purpose'], 'purpose', 'We want to cut costs. To this end, we will close two offices.'),
];
