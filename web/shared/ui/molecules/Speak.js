'use client';

import { Icon } from '@/shared/ui/atoms/Icon';
import { IconButton } from '@/shared/ui/atoms/IconButton';
import { useTranslation } from '@/features/language/LanguageProvider';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Pronunciation button.
 *
 * With `src` it plays a pre-generated MP3 (see scripts/voice-vocab.mjs). Without it,
 * it falls back to the browser's speechSynthesis.
 *
 * Why files first: speechSynthesis fails in the worst way. Chrome's speech engine gets
 * stuck "speaking" and swallows every later call: no sound, no `start` event, not even
 * `error`. Measured: a bare three-line speak() hung the same way while macOS `say`
 * still worked and the speakers played. The engine lives in the browser process, so
 * reloading the page does not help and the app cannot reach it. An mp3 has no such layer.
 *
 * The fallback stays because a newly added word may have no file yet, and a synthetic
 * voice beats silence.
 */

const LOI = {
  'not-allowed': 'Your browser blocked pronunciation. Check whether this tab is muted.',
  'language-unavailable': 'No voice is available for this language on your device.',
  'voice-unavailable': 'No voice is available for this language on your device.',
  'audio-busy': 'Your audio device is busy.',
  'synthesis-failed': 'Speech playback failed.',
  'synthesis-unavailable': 'Speech playback is unavailable.',
};

const KET = 'Speech playback is stuck. Reload the page and try again.';

/** Prefer voices installed on the device: network voices often hang silently. */
function chonGiong(lang) {
  const all = window.speechSynthesis.getVoices();
  if (!all.length) return null;
  const base = lang.split('-')[0];
  return (
    all.find((v) => v.lang === lang && v.localService) ||
    all.find((v) => v.lang === lang) ||
    all.find((v) => v.lang.startsWith(base) && v.localService) ||
    all.find((v) => v.lang.startsWith(base)) ||
    null
  );
}

export function Speak({ text, lang = 'en-US', src, label }) {
  const t = useTranslation();
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState(null);

  const dangDoc = useRef(null); // keeps the utterance from being garbage-collected mid-speech
  const dangPhat = useRef(null);
  const timers = useRef([]);

  useEffect(() => {
    setSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
    return () => timers.current.forEach(clearTimeout);
  }, []);

  /** Fallback: let the browser read it. */
  const doc = useCallback(() => {
    const tts = window.speechSynthesis;
    if (!tts) {
      setError('Speech playback is unavailable and this word has no pronunciation file.');
      return;
    }

    // Cancel first, speak on a later tick. Calling both at once lets the cancel sweep up
    // the utterance just queued, firing a "canceled" error: the button stays silent.
    tts.cancel();
    tts.resume();

    timers.current.push(
      setTimeout(() => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        u.rate = 0.9;
        const giong = chonGiong(lang);
        if (giong) u.voice = giong;

        let batDau = false;
        u.onstart = () => {
          batDau = true;
        };
        u.onerror = (ev) => {
          if (ev.error === 'interrupted' || ev.error === 'canceled') return;
          setError(LOI[ev.error] || `Unable to pronounce (${ev.error}).`);
        };

        dangDoc.current = u;
        tts.speak(u);

        // Watchdog: a stuck engine fires no events at all, not even error.
        timers.current.push(
          setTimeout(() => {
            if (!batDau) setError(KET);
          }, 1500),
        );
      }, 120),
    );
  }, [text, lang]);

  const phat = useCallback(
    (e) => {
      e.stopPropagation();
      setError(null);
      timers.current.forEach(clearTimeout);
      timers.current = [];

      if (!src) {
        if (supported) doc();
        return;
      }

      dangPhat.current?.pause();
      const audio = new Audio(src);
      dangPhat.current = audio;
      // Missing or broken file: fall back to the browser voice rather than stay silent.
      audio.play().catch(() => doc());
    },
    [src, supported, doc],
  );

  if (!src && !supported) return null;

  const tenGoi = label || t('Pronounce "{0}"', [text]);
  return (
    <IconButton
      className={error ? 'is-error' : ''}
      onClick={phat}
      aria-label={error ? `${tenGoi} — ${t(error)}` : tenGoi}
      title={error ? t(error) : tenGoi}
    >
      {error ? <span aria-hidden="true">!</span> : <Icon name="speaker" size={18} />}
    </IconButton>
  );
}
