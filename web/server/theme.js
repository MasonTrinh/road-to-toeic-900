// The active event (theme), stored in Firestore `meta/theme` { event, updatedAt } and
// changed in Dev zone. Runs on the SERVER only (layout, route handler); the client gets
// the result through EventProvider and never reads this doc.
//
// READ: Firestore REST with the public apiKey, through Next's cache (tag `theme`).
// `meta/*` is world-readable, so no sign-in and no Admin SDK setup per request. On
// error or missing doc use DEFAULT_EVENT: a broken theme must not take the app down.
//
// WRITE: Admin SDK, since the rules forbid client writes to `meta/*`. Needs a service
// account in FIREBASE_ADMIN_KEY (JSON or base64 JSON); locally it falls back to
// .cache/firebase-admin.json like the push-* scripts. Only the /api/dev/theme route
// calls the write, after checking the Dev zone session.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { revalidateTag } from 'next/cache';
import { DEFAULT_EVENT, isEventId } from '@/shared/lib/event';

const TAG = 'theme';
// Refetched when stale; a Dev zone change clears the cache at once, without waiting.
const REVALIDATE_SECONDS = 300;

/** The active event: an id from EVENTS, or null (none). */
export async function getActiveEvent() {
  const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!project || !key) return DEFAULT_EVENT;

  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/meta/theme?key=${key}`,
      { next: { tags: [TAG], revalidate: REVALIDATE_SECONDS }, signal: AbortSignal.timeout(2500) },
    );
    if (!res.ok) return DEFAULT_EVENT; // 404: nothing chosen yet
    const field = (await res.json()).fields?.event;
    if (!field) return DEFAULT_EVENT;
    const value = field.stringValue ?? null; // nullValue = "None" chosen on purpose
    return isEventId(value) ? value : DEFAULT_EVENT;
  } catch (e) {
    console.warn('[theme] không đọc được meta/theme:', e.message);
    return DEFAULT_EVENT;
  }
}

function adminCredential() {
  const raw = process.env.FIREBASE_ADMIN_KEY;
  if (raw) {
    const text = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
    return JSON.parse(text);
  }
  const file = /* Next runs in web/; .cache is at the repo root */ path.join(process.cwd(), '..', '.cache', 'firebase-admin.json');
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  throw new Error('Thiếu FIREBASE_ADMIN_KEY (service account) để ghi theme.');
}

/** Change the active event for ALL users. `event` must pass isEventId. */
export async function setActiveEvent(event) {
  if (!isEventId(event)) throw new Error('Sự kiện không hợp lệ');

  // Loaded on demand: the client and layout never need the Admin SDK.
  const { cert, getApps, initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (!getApps().length) initializeApp({ credential: cert(adminCredential()) });

  await getFirestore().doc('meta/theme').set({ event, updatedAt: new Date().toISOString() });
  revalidateTag(TAG);
}
