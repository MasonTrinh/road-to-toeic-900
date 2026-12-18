// A vocabulary word's # is its position in the Day's list; a stored `no` is ignored.
//   node scripts/test-vocabulary-numbers.mjs
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { numberByPosition } from '../packages/shared/vocabularyNumbers.js';
import { assemble } from '../web/features/lesson/schema.js';
import { buildVocabularyIndex } from './lib/vocabulary-index.mjs';

const word = (id, extra) => ({ id, word: id, meaningVi: id, ...extra });

// Day 2 shape: stored `no` restarts at 1 for the second half
const day2 = [word('a', { no: 1 }), word('b', { no: 2 }), word('c', { no: 1 }), word('d', { no: 2 })];
assert.deepEqual(numberByPosition(day2).map((w) => w.no), [1, 2, 3, 4]);
assert.deepEqual(numberByPosition([word('x'), word('y')]).map((w) => w.no), [1, 2], 'words without no');
assert.deepEqual(numberByPosition([]), []);
assert.equal(day2[2].no, 1, 'input is not mutated');

// web assembles a Day with positions, with and without stored no
const files = (items) => ({
  day: { slug: 'day-2', collections: ['vocabulary'] },
  vocabulary: { schemaVersion: 1, day: 'day-2', items },
});
assert.deepEqual(assemble('day-2', files(day2)).vocabulary.map((w) => w.no), [1, 2, 3, 4]);
assert.deepEqual(assemble('day-2', files(day2.map(({ no, ...w }) => w))).vocabulary.map((w) => w.no), [1, 2, 3, 4]);

// Phase index: ordered by position, no = position, before and after the data cleanup
const root = mkdtempSync(path.join(tmpdir(), 'vocab-index-'));
try {
  for (const [slug, items] of [['day-2', day2], ['day-3', day2.map(({ no, ...w }) => w)]]) {
    mkdirSync(path.join(root, 'content', slug), { recursive: true });
    writeFileSync(path.join(root, 'content', slug, 'day.json'), JSON.stringify({ slug, no: 2 }));
    writeFileSync(path.join(root, 'content', slug, 'vocabulary.json'), JSON.stringify({ items }));
  }
  const words = (await buildVocabularyIndex(root, ['day-2', 'day-3'])).get(1);
  assert.deepEqual(words.filter((w) => w.day === 'day-2').map((w) => [w.id, w.no]), [['a', 1], ['b', 2], ['c', 3], ['d', 4]]);
  assert.deepEqual(words.filter((w) => w.day === 'day-3').map((w) => [w.id, w.no]), [['a', 1], ['b', 2], ['c', 3], ['d', 4]]);
} finally {
  rmSync(root, { recursive: true, force: true });
}
console.log('✓ vocabulary # = position in the Day list (web Day, Phase index, with or without stored no)');
