// Runs the vendored browser bundle of wink-nlp under Node for tests and tools, so the
// exact code the worker runs is what gets tested.

import { winkNLP, model } from '../site/js/vendor/wink.js';
import { readSentences } from '../site/js/engine/wink-reader.js';

let nlp;
export function readText(text) {
  nlp ||= winkNLP(model);
  return readSentences(nlp, text);
}
