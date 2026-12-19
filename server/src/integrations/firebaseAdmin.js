// Firebase Admin: Firestore with full access. Sign-in tokens are checked in idToken.js.
// Credential: FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY (locally from the repo's .env.local),
// else the machine's own identity (on a Google Cloud host: its service account).

import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { config } from '../config.js';

export function getAdminFirestore() {
  return getFirestore(adminApp());
}

function adminApp() {
  return getApps()[0] || initializeApp({ credential: credential(), projectId: config.projectId || undefined });
}

function credential() {
  if (config.clientEmail && config.privateKey)
    return cert({ projectId: config.projectId, clientEmail: config.clientEmail, privateKey: config.privateKey });
  return applicationDefault();
}
