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

/** A looked-up entry sent back by a client, cleaned. null when it is not a usable word. */
export function cleanEntry(raw) {
  const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
  const word = lookupText(raw?.word);
  const meaningVi = text(raw?.meaningVi, 300);
  if (!word || !meaningVi) return null;
  const voice = {};
  for (const accent of ['us', 'uk']) if (/^https:\/\//.test(raw.voice?.[accent] || '')) voice[accent] = String(raw.voice[accent]).slice(0, 300);
  return {
    word,
    pos: text(raw.pos, 20),
    ipa: { uk: text(raw.ipa?.uk, 60), us: text(raw.ipa?.us, 60) },
    meaningVi,
    example: { en: text(raw.example?.en, 300), vi: text(raw.example?.vi, 300) },
    voice,
  };
}
