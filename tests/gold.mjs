// Prints the current breakdown of sentences in tests/gold.json's format, to start a new
// gold entry. Check every line by hand before adding it: the point of the gold set is
// that a person has confirmed each claim. Where Avalon is wrong, write the right
// answer and add "todo" saying what it gets wrong.
//
//   node tests/gold.mjs "I have had enough." "He got fired."

import { view } from './breakdown-view.mjs';

const texts = process.argv.slice(2);
if (!texts.length) {
  console.error('usage: node tests/gold.mjs "sentence" …');
  process.exit(2);
}
const out = [];
for (const text of texts) out.push({ text, ...(await view(text)) });
console.log(JSON.stringify(out, null, 2));
