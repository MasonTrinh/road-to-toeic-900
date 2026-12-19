'use client';

// The learner's API key (the extension and every public API route use it), through the API (`/app/v1/keys`).
// Created on the first request; `reset: true` replaces it, so the old key stops working at once.

import { api } from '../client';

/**
 * The signed-in learner's API key, created on the first call.
 * @param {{ reset?: boolean }} [options] - `reset: true` replaces the key, so the old one stops working
 * @returns {Promise<string>} the key, `rt_` + 43 characters
 */
export async function getApiKey({ reset = false } = {}) {
  return (await api(reset ? '/keys/reset' : '/keys', { method: 'POST', signedIn: true })).key;
}
