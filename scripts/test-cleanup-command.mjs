// Runs scripts/commands/add-listening-choices and then remove-content-unused-fields against an in-memory copy of the Firestore dump
// (content/.backup/firestore-before-cleanup-*): no Firestore access. Checks reads, writes and the result.
//   node scripts/test-cleanup-command.mjs
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { FieldValue } from 'firebase-admin/firestore';
import { run as addListeningChoices } from './commands/add-listening-choices/index.mjs';
import { cleanFirestore } from './commands/remove-content-unused-fields/cleanup-firestore.mjs';
import { hasPhoto, isGradable } from '../web/features/listening/listeningRules.js';
import { PROVENANCE_KEYS, defaultChoices } from './commands/remove-content-unused-fields/strip.mjs';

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
  return { id: ref.id, ref, exists: true, updateTime: 'T', data: () => structuredClone(store.get(docPath)) };
};
const snapshot = (paths) => ({ docs: paths.map(docOf), size: paths.length });
const db = {
  doc: (docPath) => ({ path: docPath }),
  getAll: async (...refs) => refs.map((ref) => (store.has(ref.path) ? docOf(ref.path) : { exists: false })),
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

// Step 0: add-listening-choices (runs before the deploy): a dry run changes nothing, the real run adds only `choices`.
const listeningSetsIn = (docPath, data) => {
  if (/^listening\/[^/]+$/.test(docPath)) return [data];
  if (/^days\/[^/]+\/collections\/listening$/.test(docPath)) return data.items;
  if (docPath.startsWith('bundles/')) return data.listening?.items || [];
  return [];
};
const missingChoices = () => [...store].flatMap(([docPath, data]) => listeningSetsIn(docPath, data).filter((set) => !('choices' in set)).map((set) => `${docPath}:${set.id}`));
const missingBefore = missingChoices();
const resetCounters = () => { reads.clear(); writes.clear(); };
const dryChoices = await addListeningChoices({ db, dryRun: true, batchSize: 200 });
const choicesDryReads = [...reads.values()].reduce((n, c) => n + c, 0);
assert.equal(writes.size, 0, 'dry run wrote');
assert.equal(missingChoices().length, missingBefore.length, 'dry run changed the data');
resetCounters();
const choicesSummary = await addListeningChoices({ db, dryRun: false, batchSize: 200 });
assert.ok([...reads.values()].every((n) => n === 1), 'add-listening-choices read a doc twice');
assert.ok(![...reads.keys()].some((p) => !/^(listening\/[^/]+|bundles\/[^/]+|days\/[^/]+\/collections\/listening)$/.test(p)), 'add-listening-choices read a doc it does not need');
assert.ok([...writes.values()].every((n) => n === 1), 'add-listening-choices wrote a doc twice');
for (const step of Object.values(choicesSummary)) assert.equal((step.failures || 0) + (step.unexpectedChanges || 0), 0);
assert.deepEqual(choicesSummary, dryChoices, 'dry and real run plan the same');
assert.equal(missingChoices().length, 0, 'a listening set still lacks choices');
assert.equal(missingBefore.length > 0, true, 'the dump has no set without choices; nothing was tested');
for (const [docPath, data] of store) {
  const stripped = structuredClone(data);
  for (const set of listeningSetsIn(docPath, stripped)) if (missingBefore.includes(`${docPath}:${set.id}`)) delete set.choices;
  assert.deepEqual(stripped, before[docPath], `${docPath}: more than the added choices changed`);
}
const choicesReads = reads.size;
const choicesWrites = writes.size;
const perLocation = { 'listening/{id}': 0, 'bundles/{slug}': 0, 'days/{slug}/collections/listening': 0 };
for (const id of missingBefore) perLocation[id.startsWith('listening/') ? 'listening/{id}' : id.startsWith('bundles/') ? 'bundles/{slug}' : 'days/{slug}/collections/listening'] += 1;
// Rerun: nothing left to add, nothing written.
resetCounters();
const rerun = await addListeningChoices({ db, dryRun: false, batchSize: 200 });
assert.equal(writes.size, 0, 'rerun wrote');
assert.equal(Object.values(rerun).reduce((n, step) => n + step.choicesAdded, 0), 0, 'rerun added choices');
resetCounters();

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

// Explanations and question translations: only the intended keys differ, the kept Vietnamese fields survive.
const ITEM_DOC = /^(exercises|listening|grammar|theory|vocabulary|exam)\/[^/]+$|^days\/[^/]+\/collections\/(exercises|listening|grammar|theory|vocabulary)$/;
const scoped = (where) => Object.entries(where).filter(([p]) => ITEM_DOC.test(p));
const keyHistogram = (where) => {
  const histogram = {};
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node === null || typeof node !== 'object') return;
    for (const [key, child] of Object.entries(node)) {
      if (PROVENANCE_KEYS.includes(key)) continue; // a removed `source` object carries its own explain/answer keys
      histogram[key] = (histogram[key] || 0) + 1;
      walk(child);
    }
  };
  scoped(where).forEach(([, data]) => walk(data));
  return histogram;
};
const exerciseQuestions = (where) => scoped(where).flatMap(([p, data]) => (/^exercises\/|collections\/exercises$/.test(p) ? sets(p, data).flatMap((set) => set.questions) : []));
const examNodes = (where) => scoped(where).filter(([p]) => p.startsWith('exam/')).flatMap(([, data]) => data.sets.flatMap((set) => [set, ...set.questions]));
const listeningQuestions = (where) => scoped(where).flatMap(([p, data]) => (/^listening\/|collections\/listening$/.test(p) ? sets(p, data).flatMap((set) => set.questions) : []));
const holds = (nodes, key) => nodes.filter((node) => key in node).length;
const exerciseBefore = exerciseQuestions(before);
const examBefore = examNodes(before);
assert.ok(holds(exerciseBefore, 'explain') > 0 && holds(exerciseBefore, 'vi') > 0 && holds(examBefore, 'explanation') > 0, 'the dump has no explanation or translation to remove');
assert.equal(holds(exerciseQuestions(after('')), 'explain') + holds(exerciseQuestions(after('')), 'vi'), 0, 'an exercise question still has explain or vi');
assert.equal(holds(examNodes(after('')), 'explanation'), 0, 'an exam set or question still has explanation');
assert.ok(holds(listeningQuestions(before), 'transcriptVi') > 0, 'the dump has no transcriptVi to remove');
for (const key of ['transcriptVi', 'lines', 'prompts']) assert.equal(holds(listeningQuestions(after('')), key), 0, `a listening question still has ${key}`);
assert.ok(holds(listeningQuestions(before), 'lines') > 0 && holds(listeningQuestions(before), 'prompts') > 0, 'the dump has no lines or prompts to remove');
const histogramBefore = keyHistogram(before);
const histogramAfter = keyHistogram(after(''));
const expectedDrop = { explain: holds(exerciseBefore, 'explain'), vi: holds(exerciseBefore, 'vi'), explanation: holds(examBefore, 'explanation'), transcriptVi: holds(listeningQuestions(before), 'transcriptVi'), lines: holds(listeningQuestions(before), 'lines'), prompts: holds(listeningQuestions(before), 'prompts') };
const oldRemoval = new Set(['hasKey', ...SET_KEYS, 'note', 'choices']); // choices: added by add-listening-choices above
const changedKeys = Object.keys({ ...histogramBefore, ...histogramAfter }).filter((key) => (histogramBefore[key] || 0) !== (histogramAfter[key] || 0) && !oldRemoval.has(key));
assert.deepEqual(changedKeys.sort(), ['explain', 'explanation', 'lines', 'prefix', 'prompts', 'suffix', 'transcriptVi', 'vi'], `unintended key changes: ${changedKeys}`);
for (const [key, n] of Object.entries(expectedDrop)) assert.equal(histogramBefore[key] - (histogramAfter[key] || 0), n, `${key} dropped by the wrong amount`);
const keptKeys = ['meaningVi', 'nameVi', 'example'];
for (const key of keptKeys) assert.equal(histogramAfter[key], histogramBefore[key], `${key} must survive`);
assert.ok(keptKeys.every((key) => histogramBefore[key] > 0), 'the dump lacks a kept field; nothing was tested');
const viKept = (where) => scoped(where).filter(([p]) => /^(grammar|theory|vocabulary)\//.test(p)).reduce((n, [, data]) => n + (JSON.stringify(data).match(/"vi":/g) || []).length, 0);
assert.equal(viKept(after('')), viKept(before), 'grammar, theory and vocabulary `vi` must survive');
assert.ok(viKept(before) > 0, 'the dump has no grammar/theory/vocabulary vi');
const bytesOf = (where, prefix) => Buffer.byteLength(JSON.stringify(Object.fromEntries(Object.entries(where).filter(([p]) => p.startsWith(prefix)))));
console.log(`  exercises/{id} docs: ${bytesOf(before, 'exercises/')} -> ${bytesOf(after(''), 'exercises/')} bytes; exam/{form} docs: ${bytesOf(before, 'exam/')} -> ${bytesOf(after(''), 'exam/')} bytes (includes the earlier cleanup)`);
console.log(`  explanations: removed ${JSON.stringify(expectedDrop)} (exercise questions explain/vi, exam sets and questions explanation); kept meaningVi ${histogramAfter.meaningVi}, nameVi ${histogramAfter.nameVi}, grammar/theory/vocabulary vi ${viKept(before)}`);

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
console.log(`  add-listening-choices: sets without choices per location ${JSON.stringify(perLocation)}; dry run ${choicesDryReads} reads, real run ${choicesReads} reads and ${choicesWrites} writes; rerun 0 writes`);
console.log('✓ add-listening-choices on the dump: every listening set has choices, the added key is the only difference, rerun writes nothing');
console.log('✓ cleanup command on the dump: every doc read once and written once, set keys and quiz gone, other keys kept');
