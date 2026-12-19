// Pronunciation files from dictionaryapi.dev. A failure is fine: the client falls back to the browser's speech.

export async function findVoice(word, log = console) {
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return {};
    const urls = (await res.json())
      .flatMap((item) => item.phonetics || [])
      .map((p) => p.audio)
      .filter(Boolean);
    const us = urls.find((url) => url.endsWith('-us.mp3')) || urls[0];
    const uk = urls.find((url) => url.endsWith('-uk.mp3'));
    return { ...(us && { us }), ...(uk && { uk }) };
  } catch (error) {
    log.warn({ word, err: error.message }, 'no pronunciation file');
    return {};
  }
}
