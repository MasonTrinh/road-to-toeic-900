#!/usr/bin/env node
// Deletes the Firestore documents the app no longer reads: meta/days, meta/vocabulary-{phase}, meta/vocabulary-phase.
// Nothing else in `meta` is touched (meta/theme stays): a document is deleted only if its id matches NAMES below.
// Each document is saved to content/.backup/delete-meta-vocabulary-docs-<date>/<id>.json before it is deleted.
//   node scripts/commands/delete-meta-vocabulary-docs/index.mjs
// Run it ONLY after the new web (vocabularyService, no meta readers) is deployed: the old web still reads these documents.
// Safe to rerun: a missing document is skipped. Reads: one list of document ids + one read per matching document.

import path from 'node:path';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const DRY_RUN = true;
const NAMES = /^(days|vocabulary-\d+|vocabulary-phase)$/;

const ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const KEY_PATH = path.join(ROOT, '.cache', 'firebase-admin.json');
const BACKUP_DIR = path.join(ROOT, 'content', '.backup', `delete-meta-vocabulary-docs-${new Date().toISOString().slice(0, 10)}`);

async function run(db) {
  const refs = (await db.collection('meta').listDocuments()).filter((ref) => NAMES.test(ref.id));
  const summary = { found: refs.map((ref) => ref.id), deleted: 0, failures: 0 };
  if (!DRY_RUN) mkdirSync(BACKUP_DIR, { recursive: true });

  for (const ref of refs) {
    try {
      const snap = await ref.get();
      if (!snap.exists) continue;
      if (DRY_RUN) continue;
      // Back up first; delete only after the file is written.
      writeFileSync(path.join(BACKUP_DIR, `${ref.id}.json`), JSON.stringify(snap.data()));
      await ref.delete();
      summary.deleted += 1;
    } catch (error) {
      console.error(`meta/${ref.id}: ${error.message}`);
      summary.failures += 1;
    }
  }
  return summary;
}

initializeApp({ credential: cert(JSON.parse(readFileSync(KEY_PATH, 'utf8'))) });
run(getFirestore())
  .then((summary) => {
    console.log(`\nSummary (${DRY_RUN ? 'DRY RUN, nothing written' : 'REAL RUN'}):`);
    console.log(JSON.stringify(summary, null, 2));
    if (summary.failures) process.exitCode = 1;
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
