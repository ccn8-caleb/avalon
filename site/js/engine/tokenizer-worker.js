// Tokenizer worker (module worker): builds wink-nlp once and reads text on request.
// Loaded by tokenizer.js as tokenizer-worker.js?v=<build>; the same ?v= goes on the
// wink bundle so a deploy never mixes versions.

import { readSentences } from './wink-reader.js';

const ready = import(`../vendor/wink.js${self.location.search}`).then(({ winkNLP, model }) => winkNLP(model));

ready.then(
  () => self.postMessage({ type: 'ready' }),
  (err) => self.postMessage({ type: 'error', error: String(err?.message || err || 'the language model failed to load') })
);

self.onmessage = async (e) => {
  const { id, text } = e.data;
  try {
    const nlp = await ready;
    self.postMessage({ type: 'result', id, sentences: readSentences(nlp, text) });
  } catch (err) {
    self.postMessage({ type: 'result', id, error: String(err?.message || err) });
  }
};
