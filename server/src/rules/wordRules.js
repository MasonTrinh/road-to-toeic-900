// Word rules only the server needs. Rules the web app also uses live in packages/shared/words.js.

import { MAX_SENTENCE } from '../../../packages/shared/words.js';

// Shared rules, under names that say what they do here.
export {
  cleanEntry as cleanSentWordEntry,
  lookupText as cleanTextToLookUpWord,
  wordId as savedWordIdForText,
} from '../../../packages/shared/words.js';

export const WORD_ID_PATTERN = '^my-[a-z0-9-]{1,80}$';
// Longest text and sentence a request may carry; the sentence is then cut to MAX_SENTENCE (sentenceToExplainIn).
export const LOOKUP_TEXT_MAX_LENGTH = 200;
export const SENT_SENTENCE_MAX_LENGTH = 2000;

/** The sentence a word is explained in: the one sent, else the word itself, cut to MAX_SENTENCE. */
export function sentenceToExplainIn(sentence, text) {
  return String(sentence || text).slice(0, MAX_SENTENCE);
}

/** A word is saved when its document exists and is not a `deleted` tombstone. */
export function isWordDocumentSaved(savedWordDocument) {
  return Boolean(savedWordDocument) && savedWordDocument.deleted !== true;
}

/** What a removal writes: a tombstone, the same one the app writes. */
export function removedWordTombstone(now) {
  return { deleted: true, updatedAt: now };
}

/** Gemini's flat answer + pronunciation files → the entry shape the app stores and shows. */
export function wordEntryFromGeminiAnswer(answer, voice) {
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
export function newSavedWordDocument(entry, context, now) {
  return { ...entry, context, createdAt: now, deleted: false, updatedAt: now };
}
