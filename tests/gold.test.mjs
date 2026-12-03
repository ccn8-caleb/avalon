// The gold set: sentences whose whole breakdown a person has checked (tests/gold.json).
// Each entry records every claim Breakdown makes about the sentence (phrase roles and
// attachments, tenses, pattern chips, sentence type), in the form tests/breakdown-view.mjs
// gives. Any change to one of those claims fails here, so a change to the engine shows
// exactly which breakdowns it changes: check each one, then update the entry if the new
// breakdown is right.
//
// Entries:
//   { text, type, chunks, tenses, chips }   required: the right breakdown
//   note   why the sentence is here (often: what Avalon used to get wrong)
//   todo   Avalon still gets it wrong, and this says how; the entry records the right
//          answer. Its test passes while Avalon is wrong, and fails once it's right, so
//          the todo gets removed.
//
// To add one: node tests/gold.mjs "Sentence." prints the current breakdown in this
// format. Check every line before adding it.
//
//   node --test tests/gold.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { view } from './breakdown-view.mjs';

const GOLD = JSON.parse(readFileSync(new URL('gold.json', import.meta.url), 'utf8'));
const REQUIRED = ['text', 'type', 'chunks', 'tenses', 'chips'];
const OPTIONAL = ['note', 'todo'];
const LISTS = ['chunks', 'tenses', 'chips'];

test('gold entries are well formed', () => {
  const seen = new Set();
  GOLD.forEach((g, n) => {
    const where = `gold.json entry ${n + 1} (${g.text})`;
    for (const key of Object.keys(g)) assert.ok(REQUIRED.includes(key) || OPTIONAL.includes(key), `${where}: unknown key "${key}"`);
    for (const key of REQUIRED) assert.ok(key in g, `${where}: missing "${key}"`);
    for (const key of LISTS) assert.ok(Array.isArray(g[key]) && g[key].every((x) => typeof x === 'string'), `${where}: "${key}" must be a list of strings`);
    for (const key of ['text', 'type', ...OPTIONAL]) if (key in g) assert.ok(typeof g[key] === 'string' && g[key], `${where}: "${key}" must be a non-empty string`);
    assert.ok(!seen.has(g.text), `${where}: duplicate sentence`);
    seen.add(g.text);
  });
});

const expected = (g) => ({ type: g.type, chunks: g.chunks, tenses: g.tenses, chips: g.chips });

for (const g of GOLD) {
  if (g.todo) {
    test(`known issue: ${g.text}`, async () => {
      const got = await view(g.text);
      assert.notDeepEqual(got, expected(g), `"${g.text}" is now right: remove its todo ("${g.todo}")`);
    });
    continue;
  }
  test(`gold: ${g.text}`, async () => {
    assert.deepEqual(await view(g.text), expected(g));
  });
}
