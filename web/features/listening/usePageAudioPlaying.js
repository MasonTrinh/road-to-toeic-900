'use client';

import { useEffect, useState } from 'react';

/** Media events that can change whether anything is playing. They do not bubble, so they are caught on the way down. */
const AUDIO_EVENTS = ['play', 'pause', 'ended', 'emptied'];

/**
 * Whether an audio element of the page is playing: the set's player belongs to the question screen, not to the box
 * that asks.
 * @returns {boolean} false until something plays.
 */
export function usePageAudioPlaying() {
  const [isPlaying, setPlaying] = useState(false);

  useEffect(() => {
    /**
     * Looks at every audio element of the page.
     * @returns {void}
     */
    function readAudioState() {
      setPlaying([...document.querySelectorAll('audio')].some((audio) => !audio.paused && !audio.ended));
    }
    AUDIO_EVENTS.forEach((type) => document.addEventListener(type, readAudioState, true));
    readAudioState();
    return () => AUDIO_EVENTS.forEach((type) => document.removeEventListener(type, readAudioState, true));
  }, []);

  return isPlaying;
}
