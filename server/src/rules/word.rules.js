// Word rules only the server needs. Rules the web app also uses live in packages/shared/words.js.

export { MAX_SENTENCE, cleanEntry, lookupText, wordId } from '../../../packages/shared/words.js';

export const WORD_ID_PATTERN = '^my-[a-z0-9-]{1,80}$';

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
