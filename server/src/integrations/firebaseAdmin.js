// Firebase Admin: Firestore with full access. Sign-in tokens are checked in idToken.js.
// Credential: FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY (locally from the repo's .env.local),
// else the machine's own identity (on a Google Cloud host: its service account).

import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { config } from '../config.js';

/**
 * Firestore with full (admin) access, for the repositories. The app is set up on the first call.
 * @returns {import('firebase-admin/firestore').Firestore} the database
 */
export function getAdminFirestore() {
  return getFirestore(adminApp());
}

/**
 * The Firebase Admin app: the one already set up, else a new one with `credential()` and the project id.
 * @returns {import('firebase-admin/app').App} the app
 */
function adminApp() {
  return getApps()[0] || initializeApp({ credential: credential(), projectId: config.projectId || undefined });
}

/**
 * The service account from FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY, else the machine's own identity.
 * @returns {import('firebase-admin/app').Credential} the credential
 */
function credential() {
  if (config.clientEmail && config.privateKey)
    return cert({ projectId: config.projectId, clientEmail: config.clientEmail, privateKey: config.privateKey });
  return applicationDefault();
}
