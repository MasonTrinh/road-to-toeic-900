// The fields no vocabulary word keeps. `no` is the word's position now, `group` was only the flashcard label.
export const REMOVED_WORD_FIELDS = ['no', 'sourceUrls', 'group'];

export const hasRemovedField = (word) => !!word && REMOVED_WORD_FIELDS.some((field) => field in word);

export function withoutRemovedFields(word) {
  const kept = { ...word };
  for (const field of REMOVED_WORD_FIELDS) delete kept[field];
  return kept;
}

export function countRemovedFields(words, counts) {
  for (const word of words) for (const field of REMOVED_WORD_FIELDS) if (word && word[field] !== undefined) counts[field] = (counts[field] || 0) + 1;
}
