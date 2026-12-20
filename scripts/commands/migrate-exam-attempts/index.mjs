#!/usr/bin/env node
// Moves saved exam attempts to the renamed paper ids ("thaylong-2023-test-3" -> "2023-test-3", attempt.mjs), so the
// exam picker still shows "Last attempt" after push-exam replaces the old papers. Writes production Firestore.
//
//   node scripts/commands/migrate-exam-attempts/index.mjs [--credentials <path>]            print the plan only
//   node scripts/commands/migrate-exam-attempts/index.mjs [--credentials <path>] --apply    write it
//
// Reads every progress/{uid}/exams/{attemptId} once (one read per attempt). A moved attempt gets a new `updatedAt`
// (device-time order: the newer copy wins the merge, packages/shared/progress/merge.js) and a server `syncedAt`
// (other devices pull it), so the old copy in a browser's localStorage is replaced at the next sync.
// The attempt id stays. Its `label` ("Test 2 …") is history text and is not rewritten.

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { migratedAttempt } from './attempt.mjs';

const PROGRESS_COLLECTION = 'progress';
const ATTEMPTS_COLLECTION = 'exams';

await main();

/**
 * Finds the attempts of renamed papers, prints them and, with --apply, writes the moved copies.
 * @returns {Promise<void>} exits with 1 when the key is missing or a write fails
 */
async function main() {
  const commandArguments = process.argv.slice(2);
  const apply = commandArguments.includes('--apply');
  const firestore = await connect(commandArguments);
  const moves = await plannedMoves(firestore);
  for (const { reference, attempt, moved } of moves)
    console.log(`  ${reference.path}: ${attempt.paperId} → ${moved.paperId}`);
  console.log(`${moves.length} lượt thi cần chuyển`);
  if (!apply) {
    console.log('(chưa ghi gì: thêm --apply để chạy thật)');
    return;
  }
  const updatedAt = new Date().toISOString();
  for (const { reference, moved } of moves) {
    await reference.update({ attempt: moved, updatedAt, syncedAt: FieldValue.serverTimestamp() });
  }
  console.log(`✓ đã chuyển ${moves.length} lượt thi`);
}

/**
 * The Firestore client, from the service account key.
 * @param {string[]} commandArguments - may hold "--credentials <path>"
 * @returns {Promise<import('firebase-admin/firestore').Firestore>} the database
 */
async function connect(commandArguments) {
  const credentialsArgument = commandArguments.indexOf('--credentials');
  const credentialsPath =
    credentialsArgument > -1
      ? path.resolve(commandArguments[credentialsArgument + 1])
      : path.resolve(import.meta.dirname, '..', '..', '..', '.cache', 'firebase-admin.json');
  if (!existsSync(credentialsPath)) {
    console.error(`✗ Thiếu service account key: ${credentialsPath}`);
    process.exit(1);
  }
  initializeApp({ credential: cert(JSON.parse(await readFile(credentialsPath, 'utf8'))) });
  return getFirestore();
}

/**
 * Every learner's attempt whose paper was renamed, with the moved copy.
 * @param {import('firebase-admin/firestore').Firestore} firestore - the database
 * @returns {Promise<Array<{ reference: object, attempt: object, moved: object }>>} only attempts that change
 */
async function plannedMoves(firestore) {
  const snapshots = (await firestore.collectionGroup(ATTEMPTS_COLLECTION).get()).docs.filter(
    (snapshot) => snapshot.ref.parent.parent?.parent.id === PROGRESS_COLLECTION,
  );
  return snapshots
    .map((snapshot) => ({
      reference: snapshot.ref,
      attempt: snapshot.data().attempt,
      moved: migratedAttempt(snapshot.data().attempt),
    }))
    .filter(({ moved }) => moved);
}
