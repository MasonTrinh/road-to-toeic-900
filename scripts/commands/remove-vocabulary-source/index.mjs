#!/usr/bin/env node
// Removes the `source` field from every VOCABULARY word: local library, Firestore vocabulary/{id}, Firestore bundles/{slug}.
// Questions, exercises and listening keep their `source`.
//   node scripts/commands/remove-vocabulary-source/index.mjs
// Afterwards run `npm run build-content` so content/<slug>/vocabulary.json views match the library.

import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'node:fs';
import { removeFromLocalLibrary } from './step1-local-library.mjs';
import { removeFromVocabularyDocs } from './step2-firestore-vocabulary.mjs';
import { removeFromBundles } from './step3-firestore-bundles.mjs';

const DRY_RUN = true;
const RUN_LOCAL_LIBRARY = true;
const RUN_FIRESTORE_VOCABULARY = true;
const RUN_FIRESTORE_BUNDLES = true;
const BATCH_SIZE = 400;

const ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const KEY_PATH = path.join(ROOT, '.cache', 'firebase-admin.json');

async function run() {
  const summary = {};

  // Step 1: strip `source` from every word in content/library/vocabulary/*.json (backup first)
  if (RUN_LOCAL_LIBRARY) {
    summary.localLibrary = removeFromLocalLibrary({ root: ROOT, dryRun: DRY_RUN });
  }

  const db = RUN_FIRESTORE_VOCABULARY || RUN_FIRESTORE_BUNDLES ? connect() : null;

  // Step 2: delete `source` from Firestore vocabulary/{id} docs that have it
  if (RUN_FIRESTORE_VOCABULARY) {
    summary.firestoreVocabulary = await removeFromVocabularyDocs({ db, dryRun: DRY_RUN, batchSize: BATCH_SIZE });
  }

  // Step 3: delete `source` from vocabulary items inside bundles/{slug}
  if (RUN_FIRESTORE_BUNDLES) {
    summary.firestoreBundles = await removeFromBundles({ db, dryRun: DRY_RUN });
  }

  console.log(`\nSummary (${DRY_RUN ? 'DRY RUN, nothing written' : 'REAL RUN'}):`);
  console.log(JSON.stringify(summary, null, 2));
  if (!DRY_RUN && RUN_LOCAL_LIBRARY) console.log('Now run: npm run build-content');
  const failures = Object.values(summary).reduce((n, s) => n + (s.failures || 0), 0);
  if (failures) process.exitCode = 1;
}

function connect() {
  initializeApp({ credential: cert(JSON.parse(readFileSync(KEY_PATH, 'utf8'))) });
  return getFirestore();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
