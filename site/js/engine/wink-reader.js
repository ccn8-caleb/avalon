// Reads text with wink-nlp and returns plain data (structured-clone safe, so it can
// cross the worker boundary):
//
//   [{ text, offset, tokens: [{ v, pos, lemma, type, ent }] }]   one item per sentence
//
// v is the token as written (contractions split: "can't" → "ca" + "n't"), pos is the
// Universal Dependencies tag, ent the named-entity type covering it (DATE, TIME…).
// Character offsets are worked out later, in tokens.js, by finding each token in the
// sentence text. Shared by the worker (tokenizer-worker.js) and the Node tests.

export function readSentences(nlp, text) {
  const its = nlp.its;
  const doc = nlp.readDoc(text);
  const ent = new Map();
  doc.entities().each((e) => {
    const [from, to] = e.out(its.span);
    const type = e.out(its.type);
    for (let k = from; k <= to; k++) ent.set(k, type);
  });
  const out = [];
  let cursor = 0;
  doc.sentences().each((s) => {
    const raw = s.out();
    const at = text.indexOf(raw, cursor);
    const offset = at >= 0 ? at : cursor;
    cursor = offset + raw.length;
    const tokens = [];
    s.tokens().each((t) => {
      if (t.out(its.pos) === 'SPACE' || t.out(its.type) === 'tabCRLF') return; // line breaks
      tokens.push({ v: t.out(), pos: t.out(its.pos), lemma: t.out(its.lemma), type: t.out(its.type), ent: ent.get(t.index()) || '' });
    });
    out.push({ text: raw, offset, tokens });
  });
  return out;
}
