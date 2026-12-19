// Pronunciation files from dictionaryapi.dev. A failure is fine: the client falls back to the browser's speech.

const DICTIONARY_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
const DICTIONARY_TIMEOUT_MS = 4000;

/**
 * Pronunciation audio files of a word from dictionaryapi.dev. A failure is fine: the client then uses the
 * browser's speech.
 * @param {string} word - the dictionary form of the word
 * @param {{ warn: Function }} [log] - where a failure is noted (the request's logger; console by default)
 * @returns {Promise<{ us?: string, uk?: string }>} file URLs, or `{}` when there is none or the dictionary fails
 */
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

/**
 * Picks the US file (else the first file) and the UK file among the entries' phonetics.
 * @param {{ phonetics?: { audio?: string }[] }[]} dictionaryEntries - dictionaryapi.dev's answer
 * @returns {{ us?: string, uk?: string }} only the files found
 */
function usAndUkAudioOf(dictionaryEntries) {
  const audioUrls = dictionaryEntries
    .flatMap((entry) => entry.phonetics || [])
    .map((phonetic) => phonetic.audio)
    .filter(Boolean);
  const us = audioUrls.find((url) => url.endsWith('-us.mp3')) || audioUrls[0];
  const uk = audioUrls.find((url) => url.endsWith('-uk.mp3'));
  return { ...(us && { us }), ...(uk && { uk }) };
}
