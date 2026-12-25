'use client';

// The learner's profile through the API (`customer/{uid}` on the server):
//
//   · the public ranking profile: name, photo, score, updatedAt
//   · preferences: lastPhase (current Phase), palette, design, dayPercent
//
// The browser does not write its score: the server counts it from the learner's progress
// (POST /customers/{uid}/score), so it cannot be faked. The URL says whose doc, the sign-in token proves
// it is the caller's own: another uid is a 403. Every function throws ApiError (errors.js).

import { api } from '../client';

/**
 * The signed-in learner's doc.
 * @param {string} customerId - the learner's Firebase uid
 * @returns {Promise<object | null>} the profile and preferences, or null if there is none yet
 */
export async function getCustomer(customerId) {
  const customer = await api(customerPath(customerId), { signedIn: true });
  return Object.keys(customer).length ? customer : null;
}

/**
 * Saves preferences (lastPhase, palette, design, dayPercent).
 * @param {string} customerId - the learner's Firebase uid
 * @param {object} patch - only the preferences to change
 * @returns {Promise<void>}
 */
export async function saveCustomer(customerId, patch) {
  await api(customerPath(customerId), { method: 'PATCH', body: patch, signedIn: true });
}

/**
 * Asks the server to count the learner's score and put it on the board. Name and photo come from the token.
 * @param {string} customerId - the learner's Firebase uid
 * @returns {Promise<{ score: number, rank: number }>} the score written and the learner's rank, from 1
 */
export async function publishScore(customerId) {
  return api(`${customerPath(customerId)}/score`, { method: 'POST', signedIn: true });
}

/** The leaderboard rows, highest score first. */
export async function fetchTopScores() {
  return (await api('/customers/top')).rows;
}

/**
 * The API path of one learner.
 * @param {string} customerId - the learner's Firebase uid
 * @returns {string} e.g. "/customers/abc123"
 */
function customerPath(customerId) {
  return `/customers/${encodeURIComponent(customerId)}`;
}
