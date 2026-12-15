// Rules for "My words": which selection can be looked up, the id of a saved word, and
// its context sentence. No imports, so server, client and tests share it.

export const MY_PREFIX = 'my-';
export const MAX_SENTENCE = 400;

/** 1–4 English words. Returns the cleaned string, or '' if not lookupable. */
export function lookupText(raw) {
  const text = String(raw || '').replace(/\s+/g, ' ').trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
  if (text.length < 2 || text.length > 60) return '';
  return /^[A-Za-z]+(?:['’-][A-Za-z]+)*(?: [A-Za-z]+(?:['’-][A-Za-z]+)*){0,3}$/.test(text) ? text : '';
}

export const wordId = (word) => MY_PREFIX + word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The sentence in the text block that contains the selection, so the meaning fits the context. */
export function sentenceAround(block, selected) {
  const sentences = String(block || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/);
  return (sentences.find((sentence) => sentence.includes(selected)) || selected).slice(0, MAX_SENTENCE);
}
