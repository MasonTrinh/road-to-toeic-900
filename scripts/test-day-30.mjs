import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assemble } from '../web/features/lesson/schema.js';
import { translate } from '../web/features/language/translate.js';
import { mediaChecker } from './lib/media.mjs';

const hasMedia = await mediaChecker();
const read = (name) => JSON.parse(readFileSync(`content/day-30/${name}.json`, 'utf8'));
const day = assemble('day-30', { day: read('day'), theory: read('theory'), vocabulary: read('vocabulary'), listening: read('listening'), exercises: read('exercises') });

assert.equal(day.no, 29); assert.equal(day.phase, 3); assert.equal(day.sourceDay, 21);
assert.deepEqual(day.listening.map((s) => [s.code, s.part, s.questions.length]), [['hw-2023-test-6-p1', 1, 6], ['hw-2023-test-6-p2', 2, 25], ['hw-2023-test-6-p3', 3, 39], ['hw-2023-test-6-p4', 4, 30],
  ['t2-p1', 1, 6], ['t2-p2', 2, 25], ['t2-p3', 3, 39], ['t2-p4', 4, 30]]);
// The class web homework is the same library sets as Day 28; the rest is this day's Drive Test 2.
const own = day.listening.filter((s) => s.code.startsWith('t2-'));
for (const set of own) {
  for (const q of set.questions) {
    assert.ok(hasMedia(q.audio), q.audio);
    if (q.image) assert.ok(hasMedia(q.image), q.image);
    assert.ok(set.choices.includes(q.answer), q.id);
    assert.equal(q.source.answer, 'ai', q.id);
    assert.ok(q.transcript, q.id);
    if (set.part === 1) assert.ok(q.image, q.id);
    if (set.part >= 3) {
      for (const letter of set.choices) assert.ok(q.options[letter], q.id);
      // Part 3–4 transcripts keep only the talk: the read-out questions are cut off.
      assert.ok(!/\b(?:number|#)\s*\d{2,3}\b|refer to the following/i.test(q.transcript), q.id);
    }
  }
}
const listening = own.flatMap((s) => s.questions);
assert.deepEqual(listening.filter((q) => q.part !== 1 && q.image && q.no > 31).map((q) => q.no), [64, 67, 69, 97, 99]);
assert.equal(new Set(listening.map((q) => q.audio)).size, 6 + 25 + 13 + 10);

const reading = day.exercises.flatMap((s) => s.questions);
assert.deepEqual(reading.map((q) => q.no), Array.from({ length: 100 }, (_, i) => 101 + i));
assert.deepEqual([5, 6, 7].map((p) => day.exercises.filter((s) => s.part === p).reduce((n, s) => n + s.questions.length, 0)), [30, 16, 54]);
for (const set of day.exercises) {
  for (const q of set.questions) {
    assert.ok(Object.keys(q.options).includes(q.answer), q.id);
    assert.ok(q.vi && q.explain, q.id);
    if (set.part >= 6) assert.ok(q.passage?.text, q.id);
    assert.equal(q.source.answer, 'ai', q.id);
  }
}

assert.equal(day.vocabulary.length, 25);
for (const w of day.vocabulary) { assert.ok(w.meaningVi, w.id); assert.ok(hasMedia(w.voice.us), w.id); assert.ok(hasMedia(w.voice.uk), w.id); }

for (const label of ['Day 21 — homework', 'Full Test 2 — Part 1', 'Hard words — Test 2 reading', 'Self-practice listening']) {
  for (const locale of ['vi', 'zh', 'ko']) assert.notEqual(translate(locale, label), label, `${locale}: ${label}`);
}

console.log(`✓ Day 30: 100 class web + ${listening.length} Drive listening, ${reading.length} reading questions, ${day.vocabulary.length} words`);
