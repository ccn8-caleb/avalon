// Logic functions: what a pattern does in an argument. They let a paragraph be read as
// a chain (claim → cause → example → contrast → conclusion…). Connectives
// (connectives.js) carry their function inline; other patterns that link ideas are
// tagged here, in one place, so the tagging is easy to review.

export const LOGIC = [
  { id: 'addition', ja: '添加', en: 'Adding', hint: { ja: '内容を付け加える', en: 'Adds another point' } },
  { id: 'contrast', ja: '対比・逆接', en: 'Contrast', hint: { ja: '反対・違う内容を示す', en: 'Sets up an opposing or different point' } },
  { id: 'concession', ja: '譲歩', en: 'Concession', hint: { ja: '一部を認めつつ主張する', en: 'Grants a point, then holds the claim' } },
  { id: 'cause', ja: '理由・原因', en: 'Cause', hint: { ja: '理由や原因を述べる', en: 'Gives a reason or cause' } },
  { id: 'result', ja: '結果・帰結', en: 'Result', hint: { ja: '結果やそこから導かれることを述べる', en: 'States what follows from it' } },
  { id: 'condition', ja: '条件', en: 'Condition', hint: { ja: '成り立つ条件を示す', en: 'Says when or if something holds' } },
  { id: 'purpose', ja: '目的', en: 'Purpose', hint: { ja: '何のためかを示す', en: 'Says what it is for' } },
  { id: 'example', ja: '例示', en: 'Example', hint: { ja: '具体例・根拠を挙げる', en: 'Gives an example or evidence' } },
  { id: 'rephrase', ja: '言い換え・要約', en: 'Rephrasing', hint: { ja: '別の言葉で言い直す・まとめる', en: 'Restates or condenses' } },
  { id: 'conclusion', ja: '結論', en: 'Conclusion', hint: { ja: '結論・まとめを述べる', en: 'Draws the conclusion' } },
  { id: 'sequence', ja: '順序', en: 'Sequence', hint: { ja: '順番・時間の流れを示す', en: 'Orders steps or events' } },
  { id: 'topic', ja: '話題', en: 'Topic', hint: { ja: '話題を示す・変える', en: 'Introduces or shifts the topic' } },
];

export const LOGIC_OF_PATTERN = {
  cause: ['because'],
  result: ['so-result', 'so-adj-that', 'too-to'],
  contrast: ['whereas'],
  concession: ['although', 'despite', 'no-matter'],
  condition: ['zero-conditional', 'first-conditional', 'second-conditional', 'third-conditional', 'mixed-conditional', 'unless', 'in-case', 'provided-that', 'inverted-conditional', 'were-to', 'but-for'],
  purpose: ['to-purpose', 'so-that-purpose', 'in-order-to', 'lest'],
  addition: ['not-only', 'both-either-neither'],
  sequence: ['when-clause', 'perfect-participle'],
};
