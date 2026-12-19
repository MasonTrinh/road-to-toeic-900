// Listening and exercise sets carry no kind / type / mode: the rules come from `part`, the answers and the options.
//   node scripts/test-set-modes.mjs
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { hasPhoto, isGradable, usesDictation } from '../web/features/listening/listeningRules.js';
import { defaultChoices } from './commands/remove-content-unused-fields/strip.mjs';
import { isRewriteSet } from '../web/features/exercises/exerciseRules.js';

const question = (extra) => ({ id: 'q', answer: 'A', audio: 'a.mp3', ...extra });
assert.equal(usesDictation({ part: 1, questions: [question({})] }, false), false, 'answered set: multiple choice');
assert.equal(usesDictation({ part: 1, questions: [question({ answer: null })] }, false), true, 'no answers: dictation');
assert.equal(usesDictation({ part: 4, questions: [question({})] }, true), true, 'switch on: dictation');

assert.equal(isRewriteSet({ questions: [{ answer: 'text' }, { answer: 'text' }] }), true, 'no options: rewrite cards');
assert.equal(isRewriteSet({ questions: [{ options: { A: 'x', B: 'y' }, answer: 'A' }] }), false, 'options: choose');

// Local library: the rules agree with the stored kind / mode, and answered listening sets work as multiple choice.
if (!process.argv.includes('--code-only') && existsSync('content/library')) {
  const read = (collection) => readdirSync(`content/library/${collection}`).filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`content/library/${collection}/${f}`, 'utf8')).items);
  let asChoice = 0;
  for (const set of read('exercises')) {
    if (set.kind !== undefined) assert.equal(isRewriteSet(set), set.kind === 'rewrite', set.id);
  }
  for (const set of read('listening')) {
    assert.ok([1, 2, 3, 4].includes(set.part), `${set.id}: part ${set.part}`);
    if (!isGradable(set)) continue;
    asChoice += 1;
    const letters = set.choices || defaultChoices(set); // the cleanup command adds `choices` where it is missing
    if (set.part === 2) assert.equal(letters.includes('D'), false, `${set.id}: Part 2 offers D`);
    for (const q of set.questions) {
      assert.ok(q.audio, `${q.id}: no audio`);
      assert.ok(letters.includes(q.answer), `${q.id}: answer ${q.answer} is not one of ${letters.join('')}`);
      if (hasPhoto(set)) assert.ok(q.image, `${q.id}: Part 1 without photo`);
    }
  }
  console.log(`  ${asChoice} answered listening sets open as multiple choice: audio, valid answer letter, Part 1 photo`);
}
console.log('✓ set rules: answered = multiple choice, no answers = dictation, options decide exercises');
