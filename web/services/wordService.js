'use client';

// Looks up a word through the API (`POST /app/v1/words/lookup`). The server holds the Gemini key; the
// browser only sends the selected text and its sentence. Throws ApiError (with the HTTP status).

import { api } from './apiClient';

/** The entry for `text` in `sentence`: { word, pos, ipa, meaningVi, example, voice }. */
export function lookupWord(text, sentence) {
  return api('/words/lookup', { method: 'POST', body: { text, sentence }, signedIn: true });
}
