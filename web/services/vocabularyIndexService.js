'use client';

// Per-Phase vocabulary index through the API: each Phase's words in ONE answer (fewer fields than
// full content). The vocabulary book, its games and word lookup need many lessons' words.
// Built by scripts/push-content.mjs.

import { api, isApiConfigured } from './apiClient';

const cache = new Map();

/** A Phase's words: [{ id, day, no, word, pos, ipa, meaningVi, voice, group }]. */
export function getVocabularyIndex(phase) {
  if (!cache.has(phase)) {
    const request = (async () => (isApiConfigured ? (await api(`/vocabulary/index/${phase}`)).words : []))().catch((e) => {
      cache.delete(phase); // on error, retry next time
      throw e;
    });
    cache.set(phase, request);
  }
  return cache.get(phase);
}

let phases = null;

/** Word → Phase map { [wordId]: phase }, to know which Phase indexes a set of words needs. */
export function getVocabularyPhases() {
  if (!phases) {
    phases = (async () => (isApiConfigured ? (await api('/vocabulary/phases')).phases : {}))().catch((e) => {
      phases = null;
      throw e;
    });
  }
  return phases;
}
