// Preferences a learner may change, with the same limits as `customer/{uid}` in firestore.rules.

export const LOCALES = ['en', 'vi', 'zh', 'ko'];
export const PALETTES = ['green', 'blue', 'violet', 'rose', 'amber'];
export const PREFERENCE_FIELDS = ['lastPhase', 'locale', 'palette', 'dayPercent'];
export {
  LESSON_SLUG_PATTERN as DAY_SLUG_PATTERN,
  PERCENT_MAX,
  PERCENT_MIN,
  PHASE_MAX,
  PHASE_MIN,
} from '../../../packages/shared/customer.js'; // limits of `lastPhase` and `dayPercent` (its key is the lesson slug)
export const PUBLIC_FIELDS = ['name', 'photo', 'score', 'updatedAt'];
// PROVISIONAL: no measured basis yet. Most lessons whose percent one request may change.
export const DAY_PERCENT_DAYS_MAX = 99;

/**
 * A change sent as `{ field: value | null }` becomes what to write and what to delete: null means "delete".
 * @param {object} patch - e.g. `{ locale: 'vi', palette: null }`
 * @returns {{ set: object, remove: string[] }} e.g. `{ set: { locale: 'vi' }, remove: ['palette'] }`
 */
export function splitPatchIntoSetAndRemove(patch) {
  const entries = Object.entries(patch);
  return {
    set: Object.fromEntries(entries.filter(([, value]) => value !== null)),
    remove: entries.filter(([, value]) => value === null).map(([field]) => field),
  };
}
