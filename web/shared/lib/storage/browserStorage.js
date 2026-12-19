// Safe access to localStorage. Every function works when there is no `window` (server render) and when the
// browser refuses storage (private mode, full disk): reading then gives the fallback, writing returns false
// and logs a warning. The app keeps working with what it holds in memory. Keys: ./storageKeys.js

const hasStorage = () => typeof window !== 'undefined';

/** The stored text, or null if there is none or storage is unavailable. */
export function loadText(key) {
  if (!hasStorage()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Stores `text`. Returns false (after a warning) when it could not be stored. */
export function saveText(key, text) {
  if (!hasStorage()) return false;
  try {
    window.localStorage.setItem(key, text);
    return true;
  } catch (e) {
    console.warn(`[storage] could not save ${key}:`, e.message);
    return false;
  }
}

export function removeKey(key) {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(key);
  } catch { /* Nothing to remove if storage is unavailable. */ }
}

/** The stored value parsed from JSON, or `fallback` if there is none or it is not valid JSON. */
export function loadJson(key, fallback = null) {
  const text = loadText(key);
  if (text === null) return fallback;
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

export const saveJson = (key, value) => saveText(key, JSON.stringify(value));
