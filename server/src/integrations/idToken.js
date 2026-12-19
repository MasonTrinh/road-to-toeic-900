// Checks a Firebase ID token (Google sign-in in the web app) the way Google documents for
// third-party libraries: RS256 signature by Google's securetoken keys, issuer and audience = this
// Firebase project, not expired.
//
// Not firebase-admin/auth: it loads jwks-rsa, which require()s the ES-module-only jose 6, and the
// Vercel runtime refuses that (ERR_REQUIRE_ESM on every request, seen on the first deploys).

import { createRemoteJWKSet, jwtVerify } from 'jose';
import { config } from '../config.js';

const GOOGLE_KEYS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

/**
 * Checks a Firebase ID token (Google sign-in in the web app): Google's RS256 signature, issuer and audience =
 * this project, not expired.
 * @param {string} idToken - the token from `Authorization: Bearer`
 * @returns {Promise<{ learnerId: string, email: string, name: string, picture: string } | null>} the learner, or
 *   null for a bad, expired or anonymous (no email) token; throws when Google's keys cannot be reached (a 500)
 */
export async function verifyFirebaseIdToken(idToken) {
  let payload;
  try {
    ({ payload } = await jwtVerify(idToken, GOOGLE_KEYS, {
      algorithms: ['RS256'],
      issuer: `https://securetoken.google.com/${config.projectId}`,
      audience: config.projectId,
    }));
  } catch (error) {
    if (isBadToken(error)) return null;
    throw error; // network trouble reaching Google's keys: a 500, not a silent sign-out
  }
  if (!payload.sub || !payload.email) return null; // anonymous guests have no email
  return { learnerId: payload.sub, email: payload.email, name: payload.name || '', picture: payload.picture || '' };
}

/**
 * Is this one of jose's errors for a token that is malformed, expired, wrongly signed or for another project.
 * @param {Error & { code?: string }} error - what jwtVerify threw
 * @returns {boolean} true for a bad token, false for anything else (such as a network failure)
 */
function isBadToken(error) {
  return /^ERR_(JWT|JWS)_/.test(error.code || '') || error.code === 'ERR_JWKS_NO_MATCHING_KEY';
}
