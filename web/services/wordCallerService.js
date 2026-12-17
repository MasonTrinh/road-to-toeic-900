// Who is calling the word API, and how many lookups they may make. Server ONLY.
// Three kinds of caller: the app (Firebase ID token), the extension with a personal key, and
// the extension without a key (may look words up, may not save).

import { uidForExtensionKey } from './extensionKeyService.js';
import { signedInUser } from './wordLookupService.js';

// PROVISIONAL: no measured basis yet. Replace with a share of the Gemini per-minute quota
// (AI Studio → Rate limits) once the owner reads it for gemini-3.5-flash-lite.
export const LOOKUPS_PER_MINUTE = 10;

const recentLookups = new Map(); // bucket → timestamps (ms) of lookups in the last minute. Per server instance only.

/**
 * { uid, idToken }  signed-in app user (idToken) or a valid extension key (idToken: null)
 * { uid: null }     nothing sent: an extension without a key
 * { invalidKey }    a key was sent but is unknown
 * null              a sign-in token was sent but is not valid
 */
export async function identifyCaller(request) {
  const key = request.headers.get('x-extension-key');
  if (key) {
    const uid = await uidForExtensionKey(key);
    return uid ? { uid, idToken: null } : { invalidKey: true, uid: null };
  }
  const idToken = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!idToken) return { uid: null };
  const user = await signedInUser(idToken);
  return user ? { uid: user.uid, idToken } : null;
}

/** True when this caller still has lookups left this minute. App users (idToken) are not limited. */
export function allowLookup(request, caller, now = Date.now()) {
  if (caller.idToken) return true;
  const bucket = caller.uid || callerAddress(request);
  const recent = (recentLookups.get(bucket) || []).filter((time) => now - time < 60000);
  if (recent.length >= LOOKUPS_PER_MINUTE) {
    recentLookups.set(bucket, recent);
    return false;
  }
  recentLookups.set(bucket, [...recent, now]);
  if (recentLookups.size > 5000) pruneLookups(now);
  return true;
}

function callerAddress(request) {
  return (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
}

function pruneLookups(now) {
  for (const [bucket, times] of recentLookups) if (!times.some((time) => now - time < 60000)) recentLookups.delete(bucket);
}
