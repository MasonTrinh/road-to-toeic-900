// What this DEVICE remembers about the learner: the current Phase and the percent done of each lesson.
// A guest's only copy (nothing goes to the cloud for a guest); for a signed-in learner it is a copy that lets the
// home page draw at once, before the cloud answers, and the cloud wins when it does. Language and palette are
// kept elsewhere (features/language, features/appearance) because the server needs them as cookies.

import { cleanDayPercent, validPhase } from '@road-to-toeic/shared/customer.js';
import { loadJson, removeKey, saveJson } from '@/shared/lib/storage/browserStorage';
import { STORAGE_KEYS } from '@/shared/lib/storage/storageKeys';

/** `{ phase, dayPercent }`: `phase` is null when none is stored; stored values that are not valid are dropped. */
export function readLocalCustomer() {
  const stored = loadJson(STORAGE_KEYS.customer, {}) || {};
  return {
    phase: validPhase(stored.lastPhase) ? stored.lastPhase : null,
    dayPercent: cleanDayPercent(stored.dayPercent),
  };
}

/** Stores `{ phase, dayPercent }`, or removes the key when there is nothing to remember. */
export function writeLocalCustomer({ phase, dayPercent }) {
  if (phase || Object.keys(dayPercent).length) saveJson(STORAGE_KEYS.customer, { lastPhase: phase || undefined, dayPercent });
  else removeKey(STORAGE_KEYS.customer);
}
