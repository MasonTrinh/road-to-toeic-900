import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { choicesOf, hasPhoto, isGradable, usesDictation, countCorrect } from '../web/features/listening/listeningRules.js';
import { isRewriteSet } from '../web/features/exercises/exerciseRules.js';
import { assemble } from '../web/features/lesson/rules/schema.js';
import { mediaChecker } from './lib/media.mjs';

const hasMedia = await mediaChecker();

const read = (name) => JSON.parse(readFileSync(`content/day-17/${name}.json`, 'utf8'));
const day = assemble('day-17', { day: read('day'), listening: read('listening'), exercises: read('exercises') });
assert.ok(day.has('listening'));
assert.equal(day.listening.length, 4);
assert.deepEqual(day.listening.map((set) => set.questions.length), [6, 25, 6, 25]);
for (const set of day.listening) {
  assert.equal(usesDictation(set, false), false, 'choice homework must show answer buttons');
  assert.equal(isGradable(set), true);
  assert.equal(choicesOf(set).join(''), set.part === 1 ? 'ABCD' : 'ABC');
  assert.equal(hasPhoto(set), set.part === 1);
  for (const question of set.questions) {
    assert.ok(hasMedia(question.audio));
    assert.equal(Boolean(question.image), set.part === 1);
    if (question.image) assert.ok(hasMedia(question.image));
    assert.ok(choicesOf(set).includes(question.answer), `${question.id}: missing or invalid answer`);
    assert.ok(question.transcript && !question.transcript.raw);
    for (const letter of choicesOf(set)) assert.ok(question.transcript[letter]);
    if (set.part === 2) assert.ok(question.transcript.Q);
    assert.equal(countCorrect(set, { [question.id]: { picked: question.answer, correct: true } }), 1);
    assert.equal(countCorrect(set, { [question.id]: { picked: 'A', correct: null } }), 0);
  }
}
const answered = { questions: [{ answer: 'A' }, { answer: 'B' }] };
const unanswered = { questions: [{ answer: null }, { answer: null }] };
const halfAnswered = { questions: [{ answer: 'A' }, { answer: null }] };
assert.equal(isGradable(answered), true);
assert.equal(isGradable(unanswered), false);
assert.equal(isGradable(halfAnswered), false);
assert.equal(isGradable({ questions: [] }), false);
assert.equal(isGradable({}), false);
assert.equal(usesDictation(unanswered, false), true, 'sets without answers open as dictation');
assert.equal(usesDictation(answered, false), false, 'answered sets open as multiple choice');
assert.equal(usesDictation(answered, true), true, 'the dictation switch turns dictation on');
assert.equal(choicesOf({ part: 2, choices: ['A', 'B', 'C'] }).join(''), 'ABC', 'the set lists its letters');
console.log('✓ Day 17: 4 answered sets, 62 answers and transcripts, media and choice/dictation behavior');

assert.ok(day.has('exercises'));
assert.deepEqual(day.exercises.map((set) => set.questions.length), [2, 2, 3, 3, 3, 4]);
const reading = day.exercises.flatMap((set) => set.questions);
assert.deepEqual(reading.map((q) => q.no), Array.from({ length: 17 }, (_, i) => i + 1));
assert.equal(new Set(reading.map((q) => q.id)).size, 17);
for (const set of day.exercises) {
  assert.equal(set.part, 7);
  assert.equal(isRewriteSet(set), false);
  for (const q of set.questions) {
    assert.deepEqual(Object.keys(q.options), ['A', 'B', 'C', 'D']);
    assert.ok(q.options[q.answer] && q.passage.text);
  }
}
const bus = day.exercises.at(-1);
assert.ok(hasMedia(bus.questions[0].passage.image));
assert.ok(bus.questions[0].passage.imageAlt);
assert.ok(bus.questions[0].passage.text.includes('September 1'));
console.log('✓ Day 17: 6 Part 7 advertisements, all 17 questions, translations, and original map');
