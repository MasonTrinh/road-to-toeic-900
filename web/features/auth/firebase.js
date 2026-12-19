'use client';

// Client-side Firebase setup: SIGN-IN ONLY. The browser never talks to Firestore; data goes
// through the API (web/adapters/client.js), which checks the ID token this sign-in produces.
//
// This config is PUBLIC and safe to expose.
//
// Without Firebase config the app still opens: progress is in localStorage, lessons are empty.
//
// Nothing outside features/auth/ may import 'firebase/*', and nothing may import 'firebase/firestore'.

import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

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

function ensureApp() {
  if (!isConfigured) return null;
  if (!app) app = getApps()[0] || initializeApp(config);
  return app;
}

export function auth() {
  if (!ensureApp()) return null;
  return getAuth(app);
}
