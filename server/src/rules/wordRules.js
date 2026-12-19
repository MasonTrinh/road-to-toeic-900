// Word rules only the server needs. Rules the web app also uses live in packages/shared/words.js.

import { MAX_SENTENCE } from '../../../packages/shared/words.js';

export { cleanEntry, lookupText, wordId } from '../../../packages/shared/words.js';

export const WORD_ID_PATTERN = '^my-[a-z0-9-]{1,80}$';

/** The sentence a word is explained in: the one sent, else the word itself, cut to MAX_SENTENCE. */
export function sentenceOf(sentence, text) {
  return String(sentence || text).slice(0, MAX_SENTENCE);
}

/** A word is saved when its document exists and is not a `deleted` tombstone. */
export function isSavedWord(doc) {
  return Boolean(doc) && doc.deleted !== true;
}

/** What a removal writes: a tombstone, the same one the app writes. */
export function tombstone(now) {
  return { deleted: true, updatedAt: now };
}

/** Gemini's flat answer + pronunciation files → the entry shape the app stores and shows. */
export function entryFromGemini(answer, voice) {
  return {
    word: answer.word,
    pos: answer.pos,
    ipa: { uk: answer.ipaUk, us: answer.ipaUs },
    meaningVi: answer.meaningVi,
    example: { en: answer.exampleEn, vi: answer.exampleVi },
    voice,
  };
}

/** The doc of a newly saved word. */
export function newSavedWord(entry, context, now) {
  return { ...entry, context, createdAt: now, deleted: false, updatedAt: now };
}
