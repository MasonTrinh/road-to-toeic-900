// Firebase Admin: Firestore with full access, and checking sign-in tokens.
// Credential: FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY, else the local .cache/firebase-admin.json,
// else the machine's own identity (on Cloud Run: the service's service account, so no private key is stored).

import { readFileSync, existsSync } from 'node:fs';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { config } from '../config.js';

export function adminDb() {
  return getFirestore(adminApp());
}

/** The signed-in learner `{ uid, email, name, picture }`, or null for a bad, expired or anonymous token. */
export async function verifyIdToken(idToken) {
  try {
    const decoded = await getAuth(adminApp()).verifyIdToken(idToken);
    return decoded.email ? { uid: decoded.uid, email: decoded.email, name: decoded.name || '', picture: decoded.picture || '' } : null; // anonymous guests have no email
  } catch (error) {
    if (String(error.code || '').startsWith('auth/')) return null;
    throw error;
  }
}

function adminApp() {
  return getApps()[0] || initializeApp({ credential: credential(), projectId: config.projectId || undefined });
}

function credential() {
  if (config.clientEmail && config.privateKey) return cert({ projectId: config.projectId, clientEmail: config.clientEmail, privateKey: config.privateKey });
  if (existsSync(config.adminKeyFile)) return cert(JSON.parse(readFileSync(config.adminKeyFile, 'utf8')));
  return applicationDefault();
}
