// Limits word lookups per minute for key holders and callers without a key (counted per learnerId, else per IP).
// Signed-in app users are not limited. Counts live in this server instance only.

import { httpError } from '../utils/httpError.js';

// PROVISIONAL: no measured basis yet. Replace with a share of the Gemini per-minute quota
// (AI Studio → Rate limits) once the owner reads it for gemini-3.5-flash-lite.
export const LOOKUPS_PER_MINUTE = 10;

const WINDOW_MS = 60_000;
const recentLookups = new Map(); // bucket → timestamps (ms) of lookups in the last minute

export async function limitWordLookupsPerMinute(request) {
  if (!isLookupAllowed(request.caller, request.ip)) throw httpError(429, 'Too many lookups. Try again in a minute.');
}

export function isLookupAllowed(caller, address, now = Date.now()) {
  if (caller?.kind === 'user') return true;
  const bucket = caller?.learnerId || address || 'unknown';
  const recent = (recentLookups.get(bucket) || []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= LOOKUPS_PER_MINUTE) {
    recentLookups.set(bucket, recent);
    return false;
  }
  recentLookups.set(bucket, [...recent, now]);
  if (recentLookups.size > 5000) forgetIdleLookupBuckets(now);
  return true;
}

function forgetIdleLookupBuckets(now) {
  for (const [bucket, times] of recentLookups)
    if (!times.some((time) => now - time < WINDOW_MS)) recentLookups.delete(bucket);
}
