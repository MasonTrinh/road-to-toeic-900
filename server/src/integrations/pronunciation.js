// Pronunciation files from dictionaryapi.dev. A failure is fine: the client falls back to the browser's speech.

export async function findPronunciationAudioUrls(word, log = console) {
  try {
    const dictionaryResponse = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
      {
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!dictionaryResponse.ok) return {};
    const audioUrls = (await dictionaryResponse.json())
      .flatMap((item) => item.phonetics || [])
      .map((phonetic) => phonetic.audio)
      .filter(Boolean);
    const us = audioUrls.find((url) => url.endsWith('-us.mp3')) || audioUrls[0];
    const uk = audioUrls.find((url) => url.endsWith('-uk.mp3'));
    return { ...(us && { us }), ...(uk && { uk }) };
  } catch (error) {
    log.warn({ word, err: error.message }, 'no pronunciation file');
    return {};
  }
}
