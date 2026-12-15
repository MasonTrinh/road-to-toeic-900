'use client';

// Per-Phase vocabulary index: `meta/vocabulary-{phase}` holds the words of that Phase's
// lessons (fewer fields than full content). The vocabulary book, its games and word lookup
// need many lessons' words, so a Phase is ONE read. Built by scripts/push-content.mjs.

import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { paths } from './paths';

const cache = new Map();

/** A Phase's words: [{ id, day, no, word, pos, ipa, meaningVi, voice, group }]. */
export function getVocabularyIndex(phase) {
  if (!cache.has(phase)) {
    const request = (async () => {
      const store = db();
      if (!store) return [];
      const snap = await getDoc(doc(store, ...paths.vocabularyIndex(phase)));
      return snap.exists() ? snap.data().words || [] : [];
    })().catch((e) => {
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
    phases = (async () => {
      const store = db();
      if (!store) return {};
      const snap = await getDoc(doc(store, ...paths.vocabularyPhases()));
      return snap.exists() ? snap.data().phases || {} : {};
    })().catch((e) => {
      phases = null;
      throw e;
    });
  }
  return phases;
}
