// A set's URL path is its id without the Day prefix; the cleanup command removes a stored `code` only when it equals that.
//   node scripts/test-set-path.mjs
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { setPathFromId } from '../packages/shared/setPath.js';

assert.equal(setPathFromId('d1-p11'), 'p11');
assert.equal(setPathFromId('d23-hw-2020-test-3-p1'), 'hw-2020-test-3-p1');
assert.equal(setPathFromId('d29-ch6'), 'ch6', 'id of another Day number');
assert.equal(setPathFromId('d1-d2-x'), 'd2-x', 'only the leading prefix goes');
assert.equal(setPathFromId('words'), 'words', 'no prefix, unchanged');

// Local library: where `code` is still stored it equals the derived path
if (!process.argv.includes('--code-only') && existsSync('content/library')) {
  let checked = 0;
  for (const collection of ['listening', 'exercises']) {
    const dir = `content/library/${collection}`;
    for (const name of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
      for (const item of JSON.parse(readFileSync(`${dir}/${name}`, 'utf8')).items) {
        if (item.code !== undefined) assert.equal(setPathFromId(item.id), item.code, `${collection}/${item.id}`);
        checked += 1;
      }
    }
  }
  console.log(`  ${checked} local sets: derived path equals the stored code`);
}
console.log('✓ set path = id without the Day prefix (helper, local codes equal the derived path)');

// The cleanup command removes a set's `code` only when it equals the derived path
const { stripProvenance, keptSetKeys, SET_LEVEL_KEYS } = await import('./commands/remove-content-unused-fields/strip.mjs');
const sets = [{ id: 'd1-p11', code: 'p11', questions: [] }, { id: 'd1-p12', code: 'other', questions: [] }, { id: 'd1-p13', questions: [] }];
const { value, counts } = stripProvenance({ items: sets }, { extraKeys: SET_LEVEL_KEYS });
assert.deepEqual(value.items.map((s) => s.code), [undefined, 'other', undefined]);
assert.equal(counts.code, 1);
assert.deepEqual(keptSetKeys, [{ id: 'd1-p12', key: 'code', value: 'other' }]);
const doc = { id: 'd1-p11', code: 'p11', questions: [] }; // Firestore item doc: `code` is a top-level field
assert.equal('code' in stripProvenance({ code: doc.code }, { extraKeys: SET_LEVEL_KEYS, rootNode: doc }).value, false);
console.log('✓ cleanup command keeps a code that differs from the id and lists it');
