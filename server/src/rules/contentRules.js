// Content limits, and how a content document is shown on the screens.

// PROVISIONAL: content only changes when the owner pushes it; no measured basis for the number yet.
// How long browsers (Cache-Control) and this server's memory may reuse a content answer.
export const CONTENT_MAX_AGE_SECONDS = 60;

// PROVISIONAL, no measured basis for any of these: words per page of the vocabulary list (default and most), ids per
// by-ids request (Firestore `getAll` takes many; this keeps one answer small), length of a find text.
export const VOCABULARY_PAGE_SIZE = 50;
export const VOCABULARY_PAGE_SIZE_MAX = 100;
export const VOCABULARY_IDS_MAX = 50;
export const VOCABULARY_FIND_TEXT_MAX_LENGTH = 60;

// Lesson slugs, test forms and vocabulary ids: no slash, so an id can never reach another collection.
export const CONTENT_ID_PATTERN = '^[A-Za-z0-9_-]{1,100}$';

/**
 * A vocabulary document reduced to the fields the vocabulary and lookup screens show; missing fields read as empty.
 * @param {{ id: string, word: string, pos?: string, ipa?: object, meaningVi?: string, voice?: string }} vocabularyDocument
 * @returns {{ id: string, word: string, pos: string | null, ipa: object, meaningVi: string | null, voice: string | null }}
 *   the fields in this order
 */
export function vocabularyWordForScreens(vocabularyDocument) {
  return {
    id: vocabularyDocument.id,
    word: vocabularyDocument.word,
    pos: vocabularyDocument.pos ?? null,
    ipa: vocabularyDocument.ipa ?? {},
    meaningVi: vocabularyDocument.meaningVi ?? null,
    voice: vocabularyDocument.voice ?? null,
  };
}

/**
 * The spellings a lesson word may be stored under: as typed, lower case, and capitalized ("Agenda").
 * @param {string} text - a non-empty spelling
 * @returns {string[]} 1 to 3 spellings, without repeats
 */
export function usualLetterCasesOf(text) {
  const lowerCase = text.toLowerCase();
  const capitalized = lowerCase[0].toUpperCase() + lowerCase.slice(1);
  return [...new Set([text, lowerCase, capitalized])];
}
