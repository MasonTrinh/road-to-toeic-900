// Personal keys for the browser extension. Server ONLY (Firebase Admin SDK).
// A key is a random secret the learner copies from Settings into the extension. It lets the extension save
// words into that learner's account without a Google sign-in. Stored in `extensionKeys/{uid}`; the rules
// give browsers no access to that collection, only this server code (service account) reads it.

import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const KEY_PATTERN = /^rt_[A-Za-z0-9_-]{43}$/;

/** The learner's key; made on first request, replaced when `reset` is true. */
export async function getExtensionKey(uid, { reset = false } = {}) {
  const db = await adminDb();
  const ref = db.collection('extensionKeys').doc(uid);
  const existing = (await ref.get()).data()?.key;
  if (existing && !reset) return existing;
  const key = newExtensionKey();
  await ref.set({ key, createdAt: new Date().toISOString() });
  return key;
}

/** The uid a key belongs to, or null for a missing or unknown key. */
export async function uidForExtensionKey(key) {
  if (!isExtensionKey(key)) return null;
  const db = await adminDb();
  const found = await db.collection('extensionKeys').where('key', '==', key).limit(1).get();
  return found.empty ? null : found.docs[0].id;
}

export function newExtensionKey() {
  return `rt_${randomBytes(32).toString('base64url')}`;
}

export function isExtensionKey(value) {
  return typeof value === 'string' && KEY_PATTERN.test(value);
}

/** Admin Firestore. Production: FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY (project id from NEXT_PUBLIC_FIREBASE_PROJECT_ID). Local: the same variables in .env.local, else .cache/firebase-admin.json. */
export async function adminDb() {
  const { getApps, initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (!getApps().length) initializeApp({ credential: cert(await serviceAccount()) });
  return getFirestore();
}

async function serviceAccount() {
  const { FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_PRIVATE_KEY: privateKey, NEXT_PUBLIC_FIREBASE_PROJECT_ID: projectId } = process.env;
  if (clientEmail && privateKey) return { projectId, clientEmail, privateKey: privateKey.replace(/\\n/g, '\n') }; // env files hold the key's line breaks as \n
  const file = await readFile(/* Next runs in web/; .cache is at the repo root */ path.join(process.cwd(), '..', '.cache', 'firebase-admin.json'), 'utf8').catch(() => '');
  if (!file) throw Object.assign(new Error('Missing FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY'), { status: 500 });
  return JSON.parse(file);
}
