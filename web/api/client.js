'use client';

// Calls the API server (server/, see docs/api-server.md). The browser never reads or writes Firestore:
// every piece of data goes through here. Signed-in calls carry the Firebase ID token.
// Failures are always an ApiError (see errors.js).

import { auth } from '@/features/auth/firebase';
import { ApiError } from './errors';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

export { ApiError };

/**
 * JSON from `/app/v1<path>`. `signedIn: true` adds the learner's ID token.
 * Throws ApiError (with the HTTP status) on any non-2xx answer, a network failure, or a missing API address.
 */
export async function api(path, { method = 'GET', body, signedIn = false } = {}) {
  if (!API_URL) throw new ApiError(0, 'NEXT_PUBLIC_API_URL is not set');
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (signedIn) {
    const token = await auth()?.currentUser?.getIdToken();
    if (!token) throw new ApiError(401, 'Not signed in.');
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_URL}/app/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    throw new ApiError(0, `Network error: ${e.message}`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || `HTTP ${res.status}`);
  return data;
}
