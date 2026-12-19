// Pronunciation files from dictionaryapi.dev. A failure is fine: the client falls back to the browser's speech.

const DICTIONARY_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
const DICTIONARY_TIMEOUT_MS = 4000;

/** `{ us?, uk? }`: audio file URLs of the word, or `{}` when the dictionary has none or cannot be reached. */
export async function findPronunciationAudioUrls(word, log = console) {
  try {
    const dictionaryResponse = await fetch(`${DICTIONARY_URL}${encodeURIComponent(word)}`, {
      signal: AbortSignal.timeout(DICTIONARY_TIMEOUT_MS),
    });
    if (!dictionaryResponse.ok) return {};
    const dictionaryEntries = await dictionaryResponse.json();
    return usAndUkAudioOf(dictionaryEntries);
  } catch (error) {
    log.warn({ word, err: error.message }, 'no pronunciation file');
    return {};
  }
}

/** The US file (else the first one) and the UK file among the entries' phonetics. */
function usAndUkAudioOf(dictionaryEntries) {
  const audioUrls = dictionaryEntries
    .flatMap((entry) => entry.phonetics || [])
    .map((phonetic) => phonetic.audio)
    .filter(Boolean);
  const us = audioUrls.find((url) => url.endsWith('-us.mp3')) || audioUrls[0];
  const uk = audioUrls.find((url) => url.endsWith('-uk.mp3'));
  return { ...(us && { us }), ...(uk && { uk }) };
}
