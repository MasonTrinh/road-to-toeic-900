#!/usr/bin/env node
// Replaces the plain `key` in apiKeys/{uid} by `keyHash` (SHA-256). Learners keep their keys: the server hashes what
// the extension sends and looks for that hash.
//   node scripts/commands/hash-api-keys/index.mjs
// Two runs around the deploy, so no key stops working:
//   1. BEFORE deploying the API: step 1 only. The old API ignores `keyHash`.
//   2. AFTER deploying the API: step 2. It cannot be undone, and an older API no longer finds these keys.
// Keys and hashes are never printed.

import path from 'node:path';
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { addKeyHash } from './step1-add-key-hash.mjs';
import { removePlainKey } from './step2-remove-plain-key.mjs';

const DRY_RUN = true;
const RUN_ADD_KEY_HASH = true;
const RUN_REMOVE_PLAIN_KEY = false; // only after the new API is live

const KEY_PATH = path.resolve(import.meta.dirname, '..', '..', '..', '.cache', 'firebase-admin.json');

/**
 * Runs the steps switched on above and prints what each one did.
 * @returns {Promise<void>}
 */
async function run() {
  const db = connect();
  const summary = {};

  // Step 1: write `keyHash` next to `key` // clean-code-ok: command layout, one file per step
  if (RUN_ADD_KEY_HASH) summary.addKeyHash = await addKeyHash({ db, dryRun: DRY_RUN });

  // Step 2: delete `key` (and hash the keys the old API made after step 1) // clean-code-ok: command layout, one file per step
  if (RUN_REMOVE_PLAIN_KEY) summary.removePlainKey = await removePlainKey({ db, dryRun: DRY_RUN });

  console.log(`Summary (${DRY_RUN ? 'DRY RUN, nothing written' : 'REAL RUN'}):`);
  console.log(JSON.stringify(summary, null, 2));
  if (Object.values(summary).some((step) => step.failures)) process.exitCode = 1;
}

/**
 * Firestore with the service account at KEY_PATH.
 * @returns {import('firebase-admin/firestore').Firestore}
 */
function connect() {
  initializeApp({ credential: cert(JSON.parse(readFileSync(KEY_PATH, 'utf8'))) });
  return getFirestore();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
