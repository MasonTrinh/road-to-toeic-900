'use client';

// The learner's profile through the API (`customer/{uid}` on the server):
//
//   · the public ranking profile: name, photo, score, updatedAt
//   · preferences: lastPhase (current Phase), locale, palette, dayPercent
//
// The browser does not write its score: the server counts it from the learner's progress
// (POST /customers/me/score), so it cannot be faked. The API knows who is calling from the sign-in
// token, so no function here takes a uid. Every function throws ApiError (errors.js).

import { api } from '../client';

/** The signed-in learner's doc, or null if there is none yet. */
export async function getCustomer() {
  const doc = await api('/me', { signedIn: true });
  return Object.keys(doc).length ? doc : null;
}

/** Saves preferences (lastPhase, locale, palette, dayPercent). */
export async function saveCustomer(patch) {
  await api('/me', { method: 'PATCH', body: patch, signedIn: true });
}

/** Asks the server to count the learner's score and put it on the board. Name and photo come from the token. */
export async function publishScore() {
  await api('/customers/me/score', { method: 'POST', signedIn: true });
}

/** The leaderboard rows, highest score first. */
export async function fetchTopScores() {
  return (await api('/customers/top')).rows;
}
