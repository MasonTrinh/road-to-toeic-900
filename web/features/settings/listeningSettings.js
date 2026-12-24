'use client';

import { useSyncExternalStore } from 'react';
import { loadText, saveText } from '@/shared/lib/storage/browserStorage';
import { STORAGE_KEYS } from '@/shared/lib/storage/storageKeys';

// Listening practice settings, stored locally.

/**
 * One device-only setting.
 * @param {string} key - a value of STORAGE_KEYS
 * @param {Array<number|boolean>} choices - the allowed values
 * @param {number|boolean} fallback - used when nothing readable is stored, and on the server
 * @returns {[Function, Function]} The setter and the hook that reads it.
 */
export function storedSetting(key, choices, fallback) {
  const listeners = new Set();
  let current = null;

  function read() {
    if (current === null) {
      const stored = loadText(key); // unreadable: use the default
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
    saveText(key, String(value)); // if refused, the choice still holds for this visit
    listeners.forEach((listener) => listener());
  }

  return [set, () => useSyncExternalStore(subscribe, read, () => fallback)];
}

// Seconds to wait after a correct answer before moving on; 0 is off.
export const AUTO_NEXT_CHOICES = [0, 2, 3, 5];
export const [setAutoNext, useAutoNext] = storedSetting(STORAGE_KEYS.autoNext, AUTO_NEXT_CHOICES, 0);

// Replay the audio automatically when it finishes.
export const [setAutoReplay, useAutoReplay] = storedSetting(STORAGE_KEYS.autoReplay, [true, false], true);
