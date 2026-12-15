// Dev zone sign-in: the password is in the DEV_ZONE_PASSWORD env var, the session
// is an HMAC-signed cookie kept for 30 days. An httpOnly cookie, not
// localStorage: the server must authenticate whoever calls the theme API, anyone
// can set a localStorage flag, and only the server can sign this cookie. No
// React, no Next, only node:crypto, so it can be tested directly.
//
// The signing key is the password itself: changing it ends every old session. The
// token carries its expiry, so a leaked cookie only works until then.

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const DEV_COOKIE = 'toeic900-dev';
export const SESSION_SECONDS = 30 * 24 * 60 * 60;

const digest = (value) => createHash('sha256').update(String(value)).digest();
const sign = (secret, exp) => createHmac('sha256', secret).update(`dev-zone:${exp}`).digest('hex');

// Constant-time comparison: hash first so both sides always have equal length.
const same = (a, b) => timingSafeEqual(digest(a), digest(b));

/** Is the password correct? With no password configured it NEVER is (closed). */
export function passwordMatches(secret, given) {
  return Boolean(secret) && typeof given === 'string' && given.length > 0 && same(secret, given);
}

export function issueToken(secret, now = Date.now()) {
  const exp = Math.floor(now / 1000) + SESSION_SECONDS;
  return `${exp}.${sign(secret, exp)}`;
}

export function verifyToken(secret, token, now = Date.now()) {
  if (!secret || typeof token !== 'string') return false;
  const [exp, sig] = token.split('.');
  if (!/^\d{1,12}$/.test(exp || '') || !sig) return false;
  if (Number(exp) * 1000 < now) return false;
  return same(sig, sign(secret, exp));
}
