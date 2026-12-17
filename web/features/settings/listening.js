'use client';

import { useSyncExternalStore } from 'react';

// Listening practice settings, stored locally.
function storedSetting(key, choices, fallback) {
  const listeners = new Set();
  let current = null;

  function read() {
    if (current === null) {
      let stored = null;
      try { stored = window.localStorage.getItem(key); } catch { /* Unreadable: use the default. */ }
      current = choices.find((choice) => String(choice) === stored) ?? fallback;
    }
    return current;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function set(value) {
    current = value;
    try { window.localStorage.setItem(key, String(value)); } catch { /* Still kept for this visit. */ }
    listeners.forEach((listener) => listener());
  }

  return [set, () => useSyncExternalStore(subscribe, read, () => fallback)];
}

// Seconds to wait after a correct answer before moving on; 0 is off.
export const AUTO_NEXT_CHOICES = [0, 2, 3, 5];
export const [setAutoNext, useAutoNext] = storedSetting('toeic900:auto-next', AUTO_NEXT_CHOICES, 0);

// Replay the audio automatically when it finishes.
export const [setAutoReplay, useAutoReplay] = storedSetting('toeic900:auto-replay', [true, false], true);
