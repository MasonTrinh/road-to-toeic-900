#!/usr/bin/env node
// Removes unused data from the content:
//  - where-it-came-from keys, `hasKey` of listening sets and the " · AI-generated answers" phrase of set subtitles
//    (everywhere: local library, content/days, content/exam, Firestore item docs, days/manifests/exam docs, bundles,
//    days/{slug}/collections/*);
//  - at SET level only, in listening and exercise sets: `code`, `kind`, `type`, `mode`, `relatedPart`
//    (`code` and `kind` go only when they equal what the app derives, else the set is kept and listed;
//    a theory block's `type`, a passage's `kind` and an exam section's `kind` stay; `choices` stays);
//  - answer explanations and question translations: in `exercises` (items, bundles, day copies, library) the `explain` and
//    `vi` of every question; in `exam` papers the `explanation` of every question and of every set. Vocabulary
//    `meaningVi`/`example.vi`, in `listening` the `transcriptVi`, `lines` and `prompts` of every question (theory `lines` stays); grammar and theory `vi` and `nameVi` stay;
//  - the removed `quiz` collection (days.collections, manifests.sections.quiz, bundles quiz, day copies, quiz/{id}).
//   node scripts/commands/remove-content-unused-fields/index.mjs
// Run order: 1. node scripts/commands/add-listening-choices/index.mjs (every listening set must have `choices`; a set without it is
// counted as a failure here and not patched), 2. deploy the app code (the old web needs `code`, `kind`, `mode` in the data),
// 3. the cleanup commands: this one, then `npm run build-content` (rebuilds content/<slug>/ views).
// Library files are backed up to content/.backup/remove-content-unused-fields-<date>/ before they change.

import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'node:fs';
import { removeFromLocalLibrary } from './step1-local-library.mjs';
import { cleanFirestore } from './cleanup-firestore.mjs';
import { keptSetKeys } from './strip.mjs';
import { clearCacheAfterDirectWrite } from '../../lib/contentCache.mjs';

const DRY_RUN = true;
const RUN_LOCAL_LIBRARY = true;
const RUN_FIRESTORE = true;
const BATCH_SIZE = 200;

const ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const KEY_PATH = path.join(ROOT, '.cache', 'firebase-admin.json');
const BACKUP_DIR = path.join(ROOT, 'content', '.backup', `remove-content-unused-fields-${new Date().toISOString().slice(0, 10)}`);

async function run() {
  const summary = {};

  // Step 1: strip the keys from content/library, content/days and content/exam (backup first)
  if (RUN_LOCAL_LIBRARY) {
    summary.step1LocalLibrary = removeFromLocalLibrary({ root: ROOT, dryRun: DRY_RUN, backupDir: BACKUP_DIR });
  }

  // Step 2: Firestore item docs, days, manifests, exam, bundles, older day copies and the removed quiz collection.
  // Every doc is read once and written at most once (see cleanup-firestore.mjs).
  if (RUN_FIRESTORE) {
    Object.assign(summary, await cleanFirestore({ db: connect(), dryRun: DRY_RUN, batchSize: BATCH_SIZE }));
    if (!DRY_RUN) await clearCacheAfterDirectWrite(); // the server keeps lessons in Redis for 7 days: clear it so it loads the cleaned docs
  }

  summary.setKeysKeptBecauseDifferentFromWhatTheAppDerives = keptSetKeys;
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
