'use client';

// Client-side Firebase setup.
//
// This config is PUBLIC and safe to expose: security is in the Firestore security rules,
// not in the apiKey. See firestore.rules.
//
// Without Firebase config the app still opens: progress is in localStorage, while lessons
// and tests (only in Firestore) are empty.
//
// This file ONLY initialises the client. All Firestore/Auth logic is in the *Service files
// in this folder; nothing outside services/ may import 'firebase/*'.

import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isConfigured = Boolean(config.apiKey && config.projectId);

let app;
let dbInstance;

function ensureApp() {
  if (!isConfigured) return null;
  if (!app) app = getApps()[0] || initializeApp(config);
  return app;
}

export function db() {
  if (!ensureApp()) return null;
  if (!dbInstance) dbInstance = getFirestore(app);
  return dbInstance;
}

export function auth() {
  if (!ensureApp()) return null;
  return getAuth(app);
}
