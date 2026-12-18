// How long content answers may be reused, by browsers (Cache-Control) and by this server's memory.

// PROVISIONAL: content only changes when the owner pushes it; no measured basis for the number yet.
export const CONTENT_MAX_AGE_SECONDS = 60;

// PROVISIONAL: words per page of the vocabulary list, and ids per by-ids request (Firestore `getAll` takes many; this keeps one answer small).
export const VOCABULARY_PAGE_SIZE = 50;
export const VOCABULARY_IDS_MAX = 50;
