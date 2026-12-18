// A vocabulary word's # is its position in the Day's list.
//   node scripts/test-vocabulary-numbers.mjs
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { numberByPosition } from '../packages/shared/vocabularyNumbers.js';
import { assemble } from '../web/features/lesson/schema.js';
import { buildVocabularyIndex } from './lib/vocabulary-index.mjs';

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

// Phase index: ordered by position, no = position
const root = mkdtempSync(path.join(tmpdir(), 'vocab-index-'));
try {
  for (const slug of ['day-2', 'day-3']) {
    mkdirSync(path.join(root, 'content', slug), { recursive: true });
    writeFileSync(path.join(root, 'content', slug, 'day.json'), JSON.stringify({ slug, no: 2 }));
    writeFileSync(path.join(root, 'content', slug, 'vocabulary.json'), JSON.stringify({ items: words }));
  }
  const index = (await buildVocabularyIndex(root, ['day-2', 'day-3'])).get(1);
  for (const slug of ['day-2', 'day-3']) {
    assert.deepEqual(index.filter((w) => w.day === slug).map((w) => [w.id, w.no]), [['a', 1], ['b', 2], ['c', 3], ['d', 4]]);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
console.log('✓ vocabulary # = position in the Day list (web Day, Phase index)');
