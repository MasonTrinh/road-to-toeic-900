#!/usr/bin/env node
// Removes `no`, `sourceUrls` and `group` from every VOCABULARY word (the # is the word's position in its Day;
// `group` was only the flashcard label). Local library, Firestore vocabulary/{id}, bundles/{slug},
// days/{slug}/collections/vocabulary, then meta/vocabulary-{phase} (live words kept, `no` = position, `group` removed).
// Days, lessons, exam questions and listening sets keep their own `no`.
// Only step 1 touches local files, and it only deletes fields. Steps 2-5 read and write Firestore's own data,
// never local content: the local library can be older than production.
//   node scripts/commands/remove-vocabulary-unused-fields/index.mjs
// Deploy the code first (old web reads `no` from data). Afterwards run `npm run build-content`.

import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'node:fs';
import { removeFromLocalLibrary } from './step1-local-library.mjs';
import { removeFromVocabularyDocs } from './step2-firestore-vocabulary.mjs';
import { removeFromBundles } from './step3-firestore-bundles.mjs';
import { removeFromDaysCollections } from './step4-days-collections.mjs';
import { renumberPhaseIndexes } from './step5-phase-indexes.mjs';

const DRY_RUN = true;
const RUN_LOCAL_LIBRARY = true;
const RUN_FIRESTORE_VOCABULARY = true;
const RUN_FIRESTORE_BUNDLES = true;
const RUN_DAYS_COLLECTIONS = true;
const RUN_PHASE_INDEXES = true;
const BATCH_SIZE = 400;

const ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const KEY_PATH = path.join(ROOT, '.cache', 'firebase-admin.json');

async function run() {
  const summary = {};

  // Step 1: delete `no`, `sourceUrls` and `group` from every word in content/library/vocabulary/*.json (backup first)
  if (RUN_LOCAL_LIBRARY) {
    summary.localLibrary = removeFromLocalLibrary({ root: ROOT, dryRun: DRY_RUN });
  }

  const db = RUN_FIRESTORE_VOCABULARY || RUN_FIRESTORE_BUNDLES || RUN_DAYS_COLLECTIONS || RUN_PHASE_INDEXES ? connect() : null;

  // Step 2: delete the fields from Firestore vocabulary/{id} docs that have them
  if (RUN_FIRESTORE_VOCABULARY) {
    summary.firestoreVocabulary = await removeFromVocabularyDocs({ db, dryRun: DRY_RUN, batchSize: BATCH_SIZE });
  }

  // Step 3: delete the fields from vocabulary items inside bundles/{slug}
  if (RUN_FIRESTORE_BUNDLES) {
    summary.firestoreBundles = await removeFromBundles({ db, dryRun: DRY_RUN });
  }

  // Step 4: delete the fields from days/{slug}/collections/vocabulary
  if (RUN_DAYS_COLLECTIONS) {
    summary.firestoreDaysCollections = await removeFromDaysCollections({ db, dryRun: DRY_RUN });
  }

  // Step 5: meta/vocabulary-{phase}: `no` = live manifest position, `group` removed, every other field kept
  if (RUN_PHASE_INDEXES) {
    summary.phaseIndexes = await renumberPhaseIndexes({ db, dryRun: DRY_RUN });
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
