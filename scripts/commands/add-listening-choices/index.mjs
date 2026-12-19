#!/usr/bin/env node
// Adds `choices` to the listening sets that lack it (Part 2: A-C, other Parts: A-D), nothing else changes:
//  - listening/{id}, the listening items inside bundles/{slug}, days/{slug}/collections/listening.
// Run it BEFORE deploying the new web (it reads `set.choices` only; the old web reads `set.choices || A-D`, so the field is safe for it).
//   node scripts/commands/add-listening-choices/index.mjs
// After a real run it also clears the shared content cache (Redis), so the server reads the new bundles at once.
// Run order: 1. this command, 2. deploy the app code, 3. the cleanup commands (remove-content-unused-fields, ...).
// Safe to rerun: a set that already has `choices` is skipped. A doc changed since it was read is not written (counted as a failure).
// Reads: listening/* + bundles/* + one days/{slug}/collections/listening per bundle. Writes (real run): one per doc that changes.

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createDocSource } from '../remove-content-unused-fields/doc-source.mjs';
import { planListeningDocs } from './step1-listening-docs.mjs';
import { planBundles } from './step2-bundles.mjs';
import { planDayCopies } from './step3-day-copies.mjs';
import { writeUpdates } from './step4-write.mjs';
import { clearCacheAfterDirectWrite } from '../../lib/contentCache.mjs';

const DRY_RUN = true;
const BATCH_SIZE = 200;

const ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const KEY_PATH = path.join(ROOT, '.cache', 'firebase-admin.json');

export async function run({ db, dryRun, batchSize }) {
  const source = createDocSource(db);

  // Step 1: listening/{id}
  const step1 = await planListeningDocs({ source });

  // Step 2: the listening items inside bundles/{slug}
  const step2 = await planBundles({ source });

  // Step 3: days/{slug}/collections/listening, for the slugs of the bundles
  const step3 = await planDayCopies({ source, slugs: step2.slugs });

  const summary = {
    step1ListeningDocs: step1.result,
    step2Bundles: step2.result,
    step3DayCopies: step3.result,
  };
  if (dryRun) return summary;

  // Step 4: write each changed doc once, only if unchanged since it was read; one bundle per commit
  await writeUpdates({ db, batchSize, summary, listeningUpdates: step1.updates, bundleUpdates: step2.updates, dayCopyUpdates: step3.updates });
  return summary;
}

function connect() {
  initializeApp({ credential: cert(JSON.parse(readFileSync(KEY_PATH, 'utf8'))) });
  return getFirestore();
}

async function main() {
  const summary = await run({ db: connect(), dryRun: DRY_RUN, batchSize: BATCH_SIZE });
  if (!DRY_RUN) await clearCacheAfterDirectWrite(); // the server keeps lessons in Redis for 7 days: without this it would keep serving the sets without `choices`
  console.log(`\nSummary (${DRY_RUN ? 'DRY RUN, nothing written' : 'REAL RUN'}):`);
  console.log(JSON.stringify(summary, null, 2));
  const problems = Object.values(summary).reduce((n, s) => n + (s.failures || 0) + (s.unexpectedChanges || 0), 0);
  if (problems) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
