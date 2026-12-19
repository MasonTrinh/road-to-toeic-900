import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chunksOf } from '../src/utils/chunksOf.js';

test('chunksOf splits a list into pieces of at most `size`, keeping the order', () => {
  assert.deepEqual(chunksOf([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.deepEqual(chunksOf([1, 2, 3, 4], 2), [
    [1, 2],
    [3, 4],
  ]);
  assert.deepEqual(chunksOf([], 400), []);
});
