'use client';

// The learner's profile through the API (`customer/{uid}` on the server):
//
//   · the public ranking profile: name, photo, score, updatedAt
//   · preferences: lastPhase (current Phase), locale, palette
//
// The browser no longer writes its score: the server counts it from the learner's progress
// (POST /leaderboard/me), so it cannot be faked.

import { api, isApiConfigured } from './apiClient';

/** The signed-in learner's doc, or null if there is none / the API is not configured. */
export async function getCustomer(uid) {
  if (!isApiConfigured || !uid) return null;
  const doc = await api('/me', { signedIn: true });
  return Object.keys(doc).length ? doc : null;
}

/**
 * Saves preferences (lastPhase, locale, palette). Throws so the caller decides: if a
 * preference write fails, keep the local copy and do not disrupt studying.
 */
export async function saveCustomer(uid, patch) {
  if (!isApiConfigured || !uid) return false;
  await api('/me', { method: 'PATCH', body: patch, signedIn: true });
  return true;
}

/**
 * Asks the server to count the learner's score and put it on the board. The name and photo
 * come from the sign-in token on the server. Silently skipped on failure: a broken
 * leaderboard must not disrupt studying.
 */
export async function publishScore({ uid, name }) {
  if (!isApiConfigured || !uid || !name) return false;
  try {
    await api('/leaderboard/me', { method: 'POST', signedIn: true });
    return true;
  } catch (e) {
    console.warn('[customer] không ghi được điểm:', e.message);
    return false;
  }
}

/**
 * The leaderboard, highest score first.
 *
 * Returns `{ rows, error }`, not a bare array: "could not read" and "nobody is on the board"
 * are different things, and showing an empty board for a failed read sends people looking
 * in the wrong place.
 */
export async function fetchTopScores() {
  if (!isApiConfigured) return { rows: [], error: null };
  try {
    return { rows: (await api('/leaderboard')).rows, error: null };
  } catch (e) {
    console.warn('[customer] không đọc được bảng:', e.message);
    return { rows: [], error: 'Unable to load the leaderboard. Check your connection.' };
  }
}
