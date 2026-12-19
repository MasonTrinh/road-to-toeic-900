'use client';

// The learner's personal key for the browser extension, through the API (`/app/v1/keys`).
// Created on the first request; `reset: true` replaces it, so the old key stops working at once.

import { api } from './apiClient';

/** The signed-in learner's key (a string such as `rt_…`). */
export async function getExtensionKey({ reset = false } = {}) {
  return (await api(reset ? '/keys/reset' : '/keys', { method: 'POST', signedIn: true })).key;
}
