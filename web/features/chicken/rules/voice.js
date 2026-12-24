// The recorded line of a reaction. No React and no DOM here, so scripts/test-angry-chicken.mjs can drive it with a
// fake audio element and fake downloads.
import { MEDIA_BASE } from '../../../shared/lib/media.js';

/** Recordings kept in memory, about 20 KB each: the lines one screen can need next, and the one playing. */
const MAX_CLIPS = 8;

/**
 * Where the recording of a line lives.
 * @param {string} lineId - e.g. "wrong-1-2"
 * @returns {string} The mp3 of the line.
 */
export function voiceUrl(lineId) {
  return `${MEDIA_BASE}mascot/voice/${lineId}.mp3`;
}

/**
 * One voice for the whole app: a new line cuts off the one still playing. A prepared line plays from memory, so it
 * starts with the tap; any other line plays from the CDN as soon as it arrives, unless it is stopped before.
 * @param {() => {src: string, play: () => Promise<void>, pause: () => void}} createAudio - Called on the first line only:
 *   the element is reused, which phones allow to play again after one tap.
 * @param {{load: (url: string) => Promise<string>, release: (url: string) => void}} [clips] - `load` downloads a
 *   recording and gives its address in memory; `release` frees that address.
 * @returns {{prepare: (lineId: string) => void, play: (lineId: string) => void, stop: () => void, forget: () => void}}
 *   `prepare` downloads a line ahead, `forget` drops every download.
 */
export function createVoicePlayer(createAudio, { load, release } = { load: downloadClip, release: releaseClip }) {
  let audio = null;
  const clips = new Map(); // line id -> {url}; url stays null while loading and after a failed download

  return { prepare, play, stop, forget };

  /**
   * Downloads the recording of a line ahead of its turn; once per line.
   * @param {string} lineId - e.g. "wrong-1-2"
   * @returns {void}
   */
  function prepare(lineId) {
    if (clips.has(lineId)) return;
    dropOldest();
    const clip = { url: null };
    clips.set(lineId, clip);
    load(voiceUrl(lineId))
      .then((url) => keep(lineId, clip, url))
      .catch(() => null); // no recording, or the CDN refused: play() asks for it the plain way
  }

  /**
   * Plays a line from its start: from memory when it is ready, else from the CDN as soon as it arrives.
   * @param {string} lineId - e.g. "wrong-1-2"
   * @returns {void}
   */
  function play(lineId) {
    audio = audio || createAudio();
    audio.src = clips.get(lineId)?.url ?? voiceUrl(lineId); // a new source starts at 0 and waits for its data
    audio.play().catch(() => null); // missing file or autoplay refused: the bubble still says it
  }

  /**
   * Cuts the voice off, also a recording still on its way.
   * @returns {void}
   */
  function stop() {
    audio?.pause();
  }

  /**
   * Frees every downloaded recording.
   * @returns {void}
   */
  function forget() {
    [...clips.keys()].forEach(drop);
  }

  /**
   * Keeps a finished download, or frees it when it was dropped on the way.
   * @param {string} lineId - of the download
   * @param {{url: ?string}} clip - its place in the map
   * @param {string} url - the address in memory
   * @returns {void}
   */
  function keep(lineId, clip, url) {
    if (clips.get(lineId) === clip) clip.url = url;
    else release(url);
  }

  /**
   * Makes room for one more recording; the one playing stays.
   * @returns {void}
   */
  function dropOldest() {
    if (clips.size < MAX_CLIPS) return;
    drop([...clips.keys()].find(isSilent));
  }

  /**
   * Whether a recording is not the one on the audio element.
   * @param {string} lineId - a prepared line
   * @returns {boolean} true when it can be freed
   */
  function isSilent(lineId) {
    const { url } = clips.get(lineId);
    return !url || url !== audio?.src;
  }

  /**
   * Forgets one recording and frees its memory.
   * @param {string} lineId - a prepared line
   * @returns {void}
   */
  function drop(lineId) {
    const clip = clips.get(lineId);
    clips.delete(lineId);
    if (clip.url) release(clip.url);
  }
}

/**
 * Downloads a recording into memory. The CDN allows this from any site (CORS).
 * @param {string} url - of the mp3
 * @returns {Promise<string>} A blob: address of the recording; rejects when there is none.
 */
async function downloadClip(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`No recording: ${response.status}`);
  return URL.createObjectURL(await response.blob());
}

/**
 * Frees a downloaded recording.
 * @param {string} url - a blob: address from downloadClip
 * @returns {void}
 */
function releaseClip(url) {
  URL.revokeObjectURL(url);
}
