#!/usr/bin/env node
// Rename the `extensionKeys` collection to `apiKeys` (the learner's key is the API key of the whole public API).
//
//   node scripts/migrate-api-keys.mjs --dry          only print what would be copied
//   node scripts/migrate-api-keys.mjs                COPY extensionKeys/{uid} → apiKeys/{uid}
//   node scripts/migrate-api-keys.mjs --delete-old   delete the old `extensionKeys` collection
//   add --credentials <path> when the service account key is not at .cache/firebase-admin.json
//
// Copy, not move: the API server deployed before this change reads `extensionKeys` until the new one is live, so
// deleting is a SEPARATE step, run after deploying the server. Run the copy again right before deleting: a key
// reset on the old server in between is then carried over (the copy overwrites with the old collection's value).
// Keys are printed shortened only; they are secrets.

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const OLD_COLLECTION = 'extensionKeys';
const NEW_COLLECTION = 'apiKeys';
const SHOWN_KEY_CHARACTERS = 6;
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const deleteOld = args.includes('--delete-old');
const credentialsArgument = args.indexOf('--credentials');
const credentialsPath =
  credentialsArgument > -1
    ? path.resolve(args[credentialsArgument + 1])
    : path.resolve(import.meta.dirname, '..', '.cache', 'firebase-admin.json');

if (!existsSync(credentialsPath)) {
  console.error(`Missing service account key: ${credentialsPath}`);
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(await readFile(credentialsPath, 'utf8'))) });
const firestore = getFirestore();

const oldDocuments = await firestore.collection(OLD_COLLECTION).get();
console.log(`${OLD_COLLECTION}: ${oldDocuments.size} document(s)`);
if (deleteOld) await deleteOldCollection(oldDocuments.docs);
else await copyToNewCollection(oldDocuments.docs);

/**
 * Copies every key document to the new collection, keeping its id (the learner's uid), key and createdAt.
 * @param {import('firebase-admin/firestore').QueryDocumentSnapshot[]} documents - the old collection's documents
 * @returns {Promise<void>}
 */
async function copyToNewCollection(documents) {
  for (const document of documents) {
    const { key, createdAt } = document.data();
    console.log(`  ${OLD_COLLECTION}/${document.id} → ${NEW_COLLECTION}/${document.id}  key=${shortened(key)}`);
    if (!dry) await firestore.doc(`${NEW_COLLECTION}/${document.id}`).set({ key, createdAt });
  }
  console.log(dry ? '(dry: nothing written)' : `✓ copied ${documents.length} document(s) to ${NEW_COLLECTION}`);
}

/**
 * Deletes the old collection, but only when every one of its documents has the same key in the new collection.
 * @param {import('firebase-admin/firestore').QueryDocumentSnapshot[]} documents - the old collection's documents
 * @returns {Promise<void>} exits with 1 when a document is missing or differs in the new collection
 */
async function deleteOldCollection(documents) {
  const notCopied = [];
  for (const document of documents) {
    const copy = await firestore.doc(`${NEW_COLLECTION}/${document.id}`).get();
    if (copy.data()?.key !== document.data().key) notCopied.push(document.id);
  }
  if (notCopied.length) {
    console.error(`✖ ${notCopied.length} document(s) missing or different in ${NEW_COLLECTION}: run the copy first.`);
    process.exit(1);
  }
  for (const document of documents) if (!dry) await document.ref.delete();
  console.log(`${dry ? '(dry) ' : ''}✓ deleted ${documents.length} document(s) of ${OLD_COLLECTION}`);
}

/**
 * A key cut short enough to print.
 * @param {string | undefined} key - `rt_…`
 * @returns {string} its first characters and an ellipsis
 */
function shortened(key) {
  return `${String(key).slice(0, SHOWN_KEY_CHARACTERS)}…`;
}
