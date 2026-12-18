// Runs scripts/commands/remove-content-unused-fields against an in-memory copy of the Firestore dump
// (content/.backup/firestore-before-cleanup-*): no Firestore access. Checks reads, writes and the result.
//   node scripts/test-cleanup-command.mjs
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { FieldValue } from 'firebase-admin/firestore';
import { cleanFirestore } from './commands/remove-content-unused-fields/cleanup-firestore.mjs';
import { hasPhoto, isGradable } from '../web/features/listening/rules.js';
import { defaultChoices } from './commands/remove-content-unused-fields/strip.mjs';

const BACKUPS = 'content/.backup';
const dumpDir = existsSync(BACKUPS) ? readdirSync(BACKUPS).filter((d) => d.startsWith('firestore-before-cleanup-')).sort().at(-1) : null;
if (!dumpDir || process.argv.includes('--code-only')) {
  console.log('• skipped: no Firestore dump in content/.backup');
  process.exit(0);
}

const SET_KEYS = ['code', 'kind', 'type', 'mode', 'relatedPart'];
const store = new Map(); // doc path → data
for (const file of readdirSync(path.join(BACKUPS, dumpDir)).filter((f) => f.endsWith('.json'))) {
  for (const [docPath, data] of Object.entries(JSON.parse(readFileSync(path.join(BACKUPS, dumpDir, file), 'utf8')))) store.set(docPath, data);
}
const before = structuredClone(Object.fromEntries(store));
const reads = new Map();
const writes = new Map();
const deleted = new Set();

const isDelete = (value) => value && typeof value.isEqual === 'function' && value.isEqual(FieldValue.delete());
const docOf = (docPath) => {
  reads.set(docPath, (reads.get(docPath) || 0) + 1);
  const ref = { path: docPath, id: docPath.split('/').at(-1), async delete() { writes.set(docPath, (writes.get(docPath) || 0) + 1); deleted.add(docPath); store.delete(docPath); } };
  return { id: ref.id, ref, updateTime: 'T', data: () => structuredClone(store.get(docPath)) };
};
const snapshot = (paths) => ({ docs: paths.map(docOf), size: paths.length });
const db = {
  collection: (name) => ({ get: async () => snapshot([...store.keys()].filter((p) => p.split('/').length === 2 && p.startsWith(`${name}/`))) }),
  collectionGroup: (name) => ({ get: async () => snapshot([...store.keys()].filter((p) => p.split('/').at(-2) === name)) }),
  batch() {
    const pending = [];
    return {
      update: (ref, update) => pending.push([ref, update]),
      async commit() {
        for (const [ref, update] of pending) {
          writes.set(ref.path, (writes.get(ref.path) || 0) + 1);
          const data = store.get(ref.path);
          for (const [field, value] of Object.entries(update)) {
            if (isDelete(value)) delete data[field]; else data[field] = value;
          }
        }
      },
    };
  },
};

const summary = await cleanFirestore({ db, dryRun: false, batchSize: 200 });
const dryReads = reads.size;

// Reads: each doc at most once; nothing outside the content collections.
assert.ok([...reads.values()].every((n) => n === 1), 'a doc was read twice');
assert.equal(dryReads, [...store.keys(), ...deleted].filter((p) => !p.startsWith('meta/')).length, 'reads = every content doc, once');
// Writes: each doc at most once.
assert.ok([...writes.values()].every((n) => n === 1), 'a doc was written twice');
for (const step of Object.values(summary)) assert.equal((step.failures || 0) + (step.unexpectedChanges || 0), 0);

// Result.
const sets = (docPath, data) => {
  if (/^(listening|exercises)\/[^/]+$/.test(docPath)) return [data];
  if (/^days\/[^/]+\/collections\/(listening|exercises)$/.test(docPath)) return data.items;
  if (docPath.startsWith('bundles/')) return [...(data.listening?.items || []), ...(data.exercises?.items || [])];
  return [];
};
let setCount = 0;
for (const [docPath, data] of store) {
  for (const set of sets(docPath, data)) {
    setCount += 1;
    for (const key of SET_KEYS) assert.equal(key in set, false, `${docPath}: ${set.id} still has ${key}`);
    if (/listening/.test(docPath) || docPath.startsWith('bundles/') && 'part' in set && set.part <= 4) assert.ok(Array.isArray(set.choices) || !('questions' in set), `${set.id} has no choices`);
  }
  assert.equal(JSON.stringify(data).includes('"quiz"'), false, `${docPath} still mentions quiz`);
}
assert.equal([...store.keys()].some((p) => p.startsWith('quiz/') || p.endsWith('/collections/quiz')), false);
const count = (re, where) => [...Object.entries(where)].reduce((n, [, data]) => n + (JSON.stringify(data).match(re) || []).length, 0);
const original = (prefix) => Object.fromEntries(Object.entries(before).filter(([p]) => p.startsWith(prefix)));
const after = (prefix) => Object.fromEntries([...store].filter(([p]) => p.startsWith(prefix)));
assert.equal(count(/"type":"/g, after('theory/')), count(/"type":"/g, original('theory/')), 'theory block types stay');
assert.equal(count(/"passage":\{[^}]*"kind"/g, after('exercises/')), count(/"passage":\{[^}]*"kind"/g, original('exercises/')), 'passage kinds stay');
assert.equal(count(/"kind":"(listening|reading)"/g, after('exam/')), count(/"kind":"(listening|reading)"/g, original('exam/')), 'exam section kinds stay');
for (const [docPath, data] of store) {
  const old = before[docPath];
  for (const set of sets(docPath, data)) {
    const oldSet = sets(docPath, old).find((s) => s.id === set.id);
    assert.deepEqual(set.questions.map((q) => q.id), oldSet.questions.map((q) => q.id), `${set.id}: questions changed`);
  }
}

// The 60 sets that were dictation and now open as multiple choice (counted on the dump, before the cleanup).
const listeningBefore = Object.entries(before).filter(([p]) => /^listening\/[^/]+$/.test(p)).map(([, set]) => set);
const sixty = listeningBefore.filter((set) => set.mode === 'dictation' && isGradable(set));
const broken = [];
for (const set of sixty) {
  const letters = set.choices || defaultChoices(set);
  const problems = [];
  if (![1, 2, 3, 4].includes(set.part)) problems.push('no part');
  if (set.part === 2 && letters.includes('D')) problems.push('Part 2 offers D');
  for (const q of set.questions) {
    if (!q.audio) problems.push(`${q.id} no audio`);
    if (!letters.includes(q.answer)) problems.push(`${q.id} answer ${q.answer} not in ${letters.join('')}`);
    if (hasPhoto(set) && !q.image) problems.push(`${q.id} no photo`);
  }
  if (problems.length) broken.push([set.id, problems.slice(0, 3).join('; ')]);
}
assert.equal(sixty.length, 60);
assert.deepEqual(broken, [], `sets that would look broken: ${JSON.stringify(broken)}`);
console.log(`  dump: ${before ? Object.keys(before).length : 0} docs, ${dryReads} read once each, ${writes.size} written once each, ${setCount} sets checked after`);
console.log(`  60-set check: ${sixty.length} dictation sets with answers; no Part 2 set offers D; audio, answer letter and Part 1 photo present in all`);
console.log('  counts:', JSON.stringify(summary));
console.log('✓ cleanup command on the dump: every doc read once and written once, set keys and quiz gone, other keys kept');
