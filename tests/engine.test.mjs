// Engine tests: run with `node --test tests/*.test.mjs` (no downloads needed: the language model
// is the vendored bundle in site/js/vendor/wink.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readText } from './wink-node.mjs';
import { analyzeText } from '../site/js/engine/analyze.js';
import { PATTERNS, PATTERN_BY_ID, GROUPS, LEVELS, LOGIC_BY_ID, visiblePatterns } from '../site/js/engine/patterns.js';
import { LOGIC_OF_PATTERN } from '../site/js/engine/grammar/logic.js';
import '../site/js/engine/c8.js';
import { logicFlow, paragraphChart } from '../site/js/c8/breakdown/discourse.js';
import { threadEdges, arcDepths } from '../site/js/c8/breakdown/threads.js';
import { tenseName, principalParts } from '../site/js/engine/verbgroup.js';
import { IRREGULAR } from '../site/js/engine/lexicon.js';

const analyze = async (text) => (await analyzeText(text, readText))[0];
const ids = (s) => s.patterns.map((p) => p.id);
const patternIds = (s) => visiblePatterns(s.patterns).map((p) => p.id);
const en = (ja, e) => e;
const roles = (s) => s.chunks.map((b) => `${b.text.replace(/[.,!?]$/, '')}:${b.role}`);
const chunkAt = (s, text) => s.chunks.find((b) => b.text.replace(/[.,!?]$/, '') === text);

for (const p of PATTERNS) {
  test(`pattern ${p.id}: ${p.ex}`, async () => {
    assert.ok(p.ex, `${p.id} has no example sentence`);
    const found = (await analyzeText(p.ex, readText)).flatMap(ids);
    assert.ok(found.includes(p.id), `expected ${p.id}, got [${found.join(', ')}]`);
  });
}

test('pattern ids are unique and groups exist', () => {
  const seen = new Set();
  for (const p of PATTERNS) {
    assert.ok(!seen.has(p.id), `duplicate pattern id ${p.id}`);
    seen.add(p.id);
    assert.ok(GROUPS.some((g) => g.id === p.group), `${p.id}: unknown group ${p.group}`);
    assert.ok(LEVELS.includes(p.level), `${p.id}: bad level ${p.level}`);
    assert.ok(p.steps || p.vg || p.clause, `${p.id}: needs steps, vg or clause`);
  }
});

test('logic tags name real patterns and functions', () => {
  for (const [logic, list] of Object.entries(LOGIC_OF_PATTERN)) {
    assert.ok(LOGIC_BY_ID.has(logic), `unknown logic function ${logic}`);
    for (const id of list) assert.ok(PATTERN_BY_ID.has(id), `logic.js: unknown pattern ${id}`);
  }
  for (const p of PATTERNS.filter((x) => x.group === 'connectives')) assert.ok(p.logic, `${p.id} has no logic function`);
});

// The starter sentences (site/data/samples.json) must show the patterns they're there for.
const samples = JSON.parse(readFileSync(new URL('../site/data/samples.json', import.meta.url), 'utf8'));
for (const smp of samples) {
  test(`sample ${smp.id} shows ${smp.focus.join(', ')}`, async () => {
    const found = (await analyzeText(smp.en, readText)).flatMap(patternIds);
    for (const id of smp.focus) {
      assert.ok(PATTERN_BY_ID.has(id), `${smp.id}: unknown pattern ${id}`);
      assert.ok(found.includes(id), `${smp.id}: expected ${id}, got [${found.join(', ')}]`);
    }
  });
}

// False positives: sentences that must NOT show a pattern.
const NOT = {
  'first-conditional': ['If you heat ice, it melts.', 'I wonder if he will come.', 'Ask her if she wants tea.'],
  'zero-conditional': ["I don't know if he is coming."],
  'second-conditional': ['If I had known, I would have told you.'],
  'third-conditional': ['If I had more time, I would learn the piano.'],
  'mixed-conditional': ['Had it not been for the rain, we would have won.'],
  'relative-clause': ['I think that he is right.', 'My brother, who lives in Leeds, is a teacher.', 'It was John who broke the window.', 'It was in Paris that they met.', 'Such was his anger that nobody dared to speak.', 'The film was so boring that I fell asleep.', 'The fact that he lied surprised everyone.', 'It is a pity that he left.'],
  'contact-clause': ['She is the woman whose car was stolen.'],
  'present-perfect': ['I had finished my work.', 'I have a car.'],
  'passive-past': ['She was tired.', 'He was reading.'],
  'passive-present': ['I am used to the noise.', "I'm not used to it."],
  'used-to': ['Paper is used to make books.', 'I am used to the noise.'],
  'think-that': ["I don't know where he lives.", 'Had I known, I would have stayed.', 'Do you know what time the train leaves?', 'I know which bus goes there.'],
  'to-purpose': ['She went to bed.', "I'm looking forward to seeing you.", 'We decided not to go out.', 'The report is believed to have been written by an expert.', "I'd like you to meet my friend."],
  'participle-clause': ["It's too cold to go swimming.", 'She is said to have been living abroad.', 'Had it not been for the rain, we would have won.'],
  'although': ['He talks as though he owned the place.'],
  'verb-to': ['It is important to drink water.', 'I am happy to help.'],
  'do-questions': ['Not only did he lose, but he also got injured.', 'Rarely do we eat out.'],
  'therefore': ['It was late, so we went home.', 'So tired was she that she fell asleep.'],
  'embedded-question': ['Take whatever you want.', 'I like what you did.'],
  'nominal-relative': ['Whatever happens, I will be there.'],
  'no-matter': ['Whoever wins gets a prize.', 'Take whatever you want.'],
  'present-simple': ['I have had enough.'],
  'it-cleft': ['It is important that you come.', 'It is true that he left.', 'It is a pity that he left.'],
  'may-might': ['We might as well walk.'],
  'should': ['Should you need help, call me.'],
  'comparative': ['No sooner had we sat down than the phone rang.'],
  'past-simple': ['She has washed and dried the dishes.'],
  'however': ['However hard I try, I fail.'],
  'going-to': ['I am going to the park.'],
  'imperative': ['I like tea.', 'Do you like tea?', "I'm gonna leave."],
};
for (const [id, list] of Object.entries(NOT)) {
  test(`no false ${id}`, async () => {
    for (const text of list) assert.ok(!ids(await analyze(text)).includes(id), `${id} matched "${text}"`);
  });
}

test('roles and attachment: a simple sentence', async () => {
  const s = await analyze('Dr. Smith gave me a book about New York yesterday.');
  assert.deepEqual(roles(s), ['Dr. Smith:subject', 'gave:predicate', 'me:indirect', 'a book:object', 'about New York:about', 'yesterday:time']);
  assert.deepEqual(s.chunks.map((b) => b.dep), [1, -1, 1, 1, 1, 1]);
  assert.equal(s.type, 'statement');
});

test('roles: relative clauses find their noun, and the noun its verb', async () => {
  const s = await analyze('The letter that she had written was never sent.');
  assert.equal(chunkAt(s, 'The letter').role, 'subject');
  assert.equal(chunkAt(s, 'had written').role, 'modifier');
  assert.equal(s.chunks[chunkAt(s, 'had written').dep].text, 'The letter');
  const t = await analyze('The man who called me is my uncle.');
  assert.equal(chunkAt(t, 'me').role, 'object');
  assert.equal(chunkAt(t, 'The man').role, 'subject');
  const u = await analyze('The house I live in is very old.');
  assert.equal(chunkAt(u, 'live in').role, 'modifier');
  assert.equal(chunkAt(u, 'is').role, 'predicate');
});

test('roles: linked and content clauses', async () => {
  const s = await analyze('I gave up smoking because it was bad for my health.');
  const was = chunkAt(s, 'was');
  assert.equal(was.role, 'clause');
  assert.equal(was.roleInfo.connector, 'because');
  assert.equal(s.chunks[was.dep].text, 'gave up');
  const t = await analyze('I think he left early.');
  assert.equal(chunkAt(t, 'left').role, 'quote');
  const q = await analyze('Can you tell me where the station is?');
  assert.equal(chunkAt(q, 'is').role, 'quote');
  assert.equal(q.type, 'question');
});

test('roles: complements, there is, passives, coordination', async () => {
  const s = await analyze('There is a cat under the table.');
  assert.deepEqual(roles(s), ['There:expletive', 'is:predicate', 'a cat:subject', 'under the table:place']);
  const p = await analyze('The window was broken by the boys.');
  assert.equal(chunkAt(p, 'by the boys').role, 'agent');
  const c = await analyze('They call him Bob.');
  assert.deepEqual(roles(c), ['They:subject', 'call:predicate', 'him:object', 'Bob:complement']);
  const t = await analyze('Tom and Mary went to the cinema.');
  assert.equal(chunkAt(t, 'Tom').role, 'subject');
  assert.equal(chunkAt(t, 'Mary').role, 'subject');
  const h = await analyze('Is he happy?');
  assert.equal(chunkAt(h, 'he').role, 'subject');
  assert.equal(chunkAt(h, 'happy').role, 'complement');
});

test('roles: infinitives and -ing forms', async () => {
  const s = await analyze('After eating lunch, we went to the park to play football.');
  assert.equal(s.chunks[0].roleInfo.connector, 'after');
  assert.equal(chunkAt(s, 'to play').roleInfo.purpose, true);
  assert.equal(chunkAt(await analyze('I want to learn Spanish.'), 'to learn').role, 'verbcomp');
  assert.equal(chunkAt(await analyze('Swimming is good for your health.'), 'Swimming').role, 'subject');
  assert.equal(chunkAt(await analyze('She made me laugh.'), 'laugh').role, 'verbcomp');
});

test('verb groups: tense, aspect, voice', async () => {
  const vg = async (text, chunkText) => chunkAt(await analyze(text), chunkText).vg;
  const a = await vg('The cake would have been eaten.', 'would have been eaten');
  assert.deepEqual(a.steps.map((x) => x.key), ['would', 'perfect', 'passive']);
  assert.equal(a.base, 'eat');
  assert.ok(a.passive && a.perfect);
  assert.equal(tenseName(a, en), 'conditional perfect (would have)');
  const b = await vg("They'd been waiting.", "'d been waiting");
  assert.equal(tenseName(b, en), 'past perfect continuous');
  const c = await vg("It isn't going to rain.", "isn't going to rain");
  assert.equal(c.semi, 'goingTo');
  assert.ok(c.negative);
  const d = await vg('What did you buy?', 'buy');
  assert.ok(d.question);
  assert.equal(d.time, 'past');
  assert.equal((await vg('I gave up smoking.', 'gave up')).base, 'give up');
  assert.equal(tenseName(await vg('Close the door.', 'Close'), en), 'imperative');
});

test('irregular verbs and forms', async () => {
  assert.deepEqual(principalParts('write'), ['write', 'wrote', 'written']);
  assert.deepEqual(principalParts('walk'), ['walk', 'walked', 'walked']);
  assert.ok(IRREGULAR.size > 140);
  const s = await analyze('She has written three books and sent them to me.');
  assert.equal(s.tokens.find((t) => t.lower === 'written').form, 'pastpart');
  // has written … and sent: has covers both, so sent is the participle too
  assert.equal(s.tokens.find((t) => t.lower === 'sent').form, 'pastpart');
  const t = await analyze('She wrote three books and sent them to me.');
  assert.equal(t.tokens.find((x) => x.lower === 'sent').form, 'past');
});

test('token offsets match the text, contractions included', async () => {
  const text = "I can’t believe they'd been waiting since 3 o'clock!";
  const s = await analyze(text);
  for (const t of s.tokens) assert.equal(text.slice(t.start, t.end), t.surface);
  assert.equal(s.tokens.find((t) => t.surface === 'ca').base, 'can');
});

test('sentences keep offsets into the text', async () => {
  const text = 'Dr. Smith arrived. He was late!  Was he tired?';
  const sentences = await analyzeText(text, readText);
  assert.equal(sentences.length, 3);
  for (const s of sentences) assert.equal(text.slice(s.offset, s.offset + s.text.length), s.text);
  assert.deepEqual(sentences.map((s) => s.type), ['statement', 'exclamation', 'question']);
});

test('connectives only count at the start of a clause', async () => {
  for (const text of ['He was, however, wrong.', 'I will finally finish.', 'She also came.']) {
    const s = await analyze(text);
    const conn = s.patterns.filter((m) => PATTERN_BY_ID.get(m.id).group === 'connectives').map((m) => m.id);
    assert.ok(!conn.includes('in-conclusion') && !conn.includes('moreover') && !conn.includes('firstly'), `${text}: ${conn}`);
  }
});

test('logic flow and paragraph chart', async () => {
  const text = 'Trains are often late. This is because more people use them.\n\nFor example, the morning trains are full. As a result, I leave home early.';
  const sentences = await analyzeText(text, readText);
  const flow = logicFlow(sentences);
  assert.ok(flow.some((f) => f.s === 1 && f.logic === 'cause'));
  const chart = paragraphChart(sentences, text);
  assert.equal(chart.length, 4);
  assert.equal(chart[0].opener, null);
  assert.equal(chart[1].opener.logic, 'cause');
  assert.equal(chart[2].opener.logic, 'example');
  assert.equal(chart[3].opener.text, 'As a result');
  assert.deepEqual(chart.map((c) => c.para), [0, 0, 1, 1]);
});

test('thread edges and lanes', async () => {
  const s = await analyze('Dr. Smith gave me a book about New York yesterday.');
  const { rows, edges } = threadEdges(s.chunks);
  assert.equal(rows.length, 6);
  assert.equal(edges.length, 5); // every phrase but the predicate attaches somewhere
  const depth = arcDepths(edges);
  // yesterday → gave spans the most, so it runs outermost.
  assert.equal(depth[edges.findIndex((e) => e.from === 5)], Math.max(...depth));
});
