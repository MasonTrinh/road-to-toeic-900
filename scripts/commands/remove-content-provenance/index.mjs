#!/usr/bin/env node
// Removes where-it-came-from keys from every content collection: local library, content/days, content/exam,
// Firestore item docs, days/manifests/exam docs, bundles and days/{slug}/collections/*. Also drops `hasKey` from
// listening sets and the " · AI-generated answers" phrase from set subtitles.
//   node scripts/commands/remove-content-provenance/index.mjs
// Run order: deploy the app code first, run this, then `npm run build-content` (rebuilds content/<slug>/ views).
// Library files are backed up to content/.backup/remove-content-provenance-<date>/ before they change.

import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'node:fs';
import { removeFromLocalLibrary } from './step1-local-library.mjs';
import { removeFromItemDocs } from './step2-firestore-items.mjs';
import { removeFromDaysManifestsExam } from './step3-firestore-days-manifests-exam.mjs';
import { removeFromBundles } from './step4-firestore-bundles.mjs';

const DRY_RUN = true;
const RUN_LOCAL_LIBRARY = true;
const RUN_FIRESTORE_ITEMS = true;
const RUN_FIRESTORE_DAYS_MANIFESTS_EXAM = true;
const RUN_FIRESTORE_BUNDLES = true;
// vocabulary is listed because some words still carry the singular `sourceUrl`.
const ITEM_COLLECTIONS = ['exercises', 'listening', 'grammar', 'theory', 'quiz', 'vocabulary'];
const BATCH_SIZE = 200;

const ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const KEY_PATH = path.join(ROOT, '.cache', 'firebase-admin.json');
const BACKUP_DIR = path.join(ROOT, 'content', '.backup', `remove-content-provenance-${new Date().toISOString().slice(0, 10)}`);

async function run() {
  const summary = {};

  // Step 1: strip the keys from content/library, content/days and content/exam (backup first)
  if (RUN_LOCAL_LIBRARY) {
    summary.step1LocalLibrary = removeFromLocalLibrary({ root: ROOT, dryRun: DRY_RUN, backupDir: BACKUP_DIR });
  }

  const needsFirestore = RUN_FIRESTORE_ITEMS || RUN_FIRESTORE_DAYS_MANIFESTS_EXAM || RUN_FIRESTORE_BUNDLES;
  const db = needsFirestore ? connect() : null;

  // Step 2: item docs vocabulary/{id}, exercises/{id}, listening/{id}, grammar/{id}, theory/{id}, quiz/{id}
  if (RUN_FIRESTORE_ITEMS) {
    summary.step2FirestoreItems = await removeFromItemDocs({ db, collections: ITEM_COLLECTIONS, dryRun: DRY_RUN, batchSize: BATCH_SIZE });
  }

  // Step 3: days/{slug}, manifests/{slug}, exam/{form}
  if (RUN_FIRESTORE_DAYS_MANIFESTS_EXAM) {
    summary.step3FirestoreDaysManifestsExam = await removeFromDaysManifestsExam({ db, dryRun: DRY_RUN, batchSize: BATCH_SIZE });
  }

  // Step 4: bundles/{slug} and days/{slug}/collections/{name}
  if (RUN_FIRESTORE_BUNDLES) {
    summary.step4FirestoreBundles = await removeFromBundles({ db, dryRun: DRY_RUN, batchSize: BATCH_SIZE });
  }

  console.log(`\nSummary (${DRY_RUN ? 'DRY RUN, nothing written' : 'REAL RUN'}):`);
  console.log(JSON.stringify(summary, null, 2));
  if (!DRY_RUN && RUN_LOCAL_LIBRARY) console.log('Now run: npm run build-content');
  const failures = Object.values(summary).reduce((n, s) => n + (s.failures || 0) + (s.unexpectedChanges || 0), 0);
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
