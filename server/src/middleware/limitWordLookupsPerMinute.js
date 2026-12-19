// Limits word lookups per minute for key holders and callers without a key (counted per learnerId, else per IP).
// Signed-in app users are not limited. Counts live in this server instance only.

import { CALLER_KIND } from '../rules/callerRules.js';
import { httpError } from '../utils/httpError.js';

// PROVISIONAL: no measured basis yet. Replace with a share of the Gemini per-minute quota
// (AI Studio → Rate limits) once the owner reads it for gemini-3.5-flash-lite.
export const LOOKUPS_PER_MINUTE = 10;

const ONE_MINUTE_MS = 60_000;
// PROVISIONAL: no measured basis yet. Past this many callers in memory, those idle for a minute are forgotten.
const TRACKED_CALLERS_BEFORE_CLEANUP = 5000;
const recentLookups = new Map(); // learnerId or IP → times (ms) of its lookups in the last minute

/**
 * `preHandler` of the open lookup route: refuses with 429 a caller over LOOKUPS_PER_MINUTE (Gemini costs quota).
 * @param {import('fastify').FastifyRequest} request - reads `caller` (set by authenticateByExtensionKey) and `ip`
 * @returns {Promise<void>} throws 429 when over the limit
 */
export async function limitWordLookupsPerMinute(request) {
  if (!recordLookupIfAllowed(request.caller, request.ip))
    throw httpError(429, 'Too many lookups. Try again in a minute.');
}

/**
 * Counts this lookup and answers true, or answers false without counting it when the caller is over the limit.
 * Checking and counting are one call on purpose, so no caller can check without counting.
 * @param {{ learnerId?: string | null, kind?: string } | undefined} caller - signed-in learners are never limited
 * @param {string | undefined} ipAddress - counts a caller without a learnerId
 * @param {number} [now] - the time in ms (tests pass their own)
 * @returns {boolean} true when the lookup may go on
 */
export function recordLookupIfAllowed(caller, ipAddress, now = Date.now()) {
  if (caller?.kind === CALLER_KIND.signedInLearner) return true;
  const callerKey = caller?.learnerId || ipAddress || 'unknown';
  const lookupsInLastMinute = (recentLookups.get(callerKey) || []).filter((time) => now - time < ONE_MINUTE_MS);
  if (lookupsInLastMinute.length >= LOOKUPS_PER_MINUTE) {
    recentLookups.set(callerKey, lookupsInLastMinute);
    return false;
  }
  recentLookups.set(callerKey, [...lookupsInLastMinute, now]);
  if (recentLookups.size > TRACKED_CALLERS_BEFORE_CLEANUP) forgetIdleCallers(now);
  return true;
}

/**
 * Frees memory: drops every caller with no lookup in the last minute.
 * @param {number} now - the time in ms
 * @returns {void}
 */
function forgetIdleCallers(now) {
  for (const [callerKey, times] of recentLookups)
    if (!times.some((time) => now - time < ONE_MINUTE_MS)) recentLookups.delete(callerKey);
}
