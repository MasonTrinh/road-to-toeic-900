'use client';

// The learner's API key (the extension and every public API route use it), through the API (`/app/v1/keys`).
// The server stores only a hash, so a key can be seen once: in the answer that made it.

import { api } from '../client';

/**
 * Whether the signed-in learner has an API key.
 * @returns {Promise<{ hasKey: boolean, createdAt: string | null }>}
 */
export async function fetchApiKeyStatus() {
  return api('/keys', { signedIn: true });
}

/**
 * Makes a new API key.
 * @param {{ replaceExisting: boolean }} options - true when the learner has a key: the old one stops working at once
 * @returns {Promise<string>} the key, `rt_` + 43 characters
 */
export async function createApiKey({ replaceExisting }) {
  return (await api(replaceExisting ? '/keys/reset' : '/keys', { method: 'POST', signedIn: true })).key;
}
