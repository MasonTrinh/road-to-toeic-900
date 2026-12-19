// A vocabulary word's # is its position in the Day's list.
//   node scripts/test-vocabulary-numbers.mjs
import assert from 'node:assert/strict';
import { numberByPosition } from '../packages/shared/vocabularyNumbers.js';
import { assemble } from '../web/features/lesson/rules/schema.js';

const word = (id) => ({ id, word: id, meaningVi: id });
const words = [word('a'), word('b'), word('c'), word('d')];

assert.deepEqual(numberByPosition(words).map((w) => w.no), [1, 2, 3, 4]);
assert.deepEqual(numberByPosition([]), []);
assert.equal('no' in words[0], false, 'input is not mutated');

// web assembles a Day with positions
const files = {
  day: { slug: 'day-2', collections: ['vocabulary'] },
  vocabulary: { schemaVersion: 1, day: 'day-2', items: words },
};
assert.deepEqual(assemble('day-2', files).vocabulary.map((w) => w.no), [1, 2, 3, 4]);

console.log('✓ vocabulary # = position in the Day list');
