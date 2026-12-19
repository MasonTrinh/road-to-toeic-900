// Preferences a learner may change, with the same limits as `customer/{uid}` in firestore.rules.

export const LOCALES = ['en', 'vi', 'zh', 'ko'];
export const PALETTES = ['green', 'blue', 'violet', 'rose', 'amber'];
export const PREFERENCE_FIELDS = ['lastPhase', 'locale', 'palette', 'dayPercent'];
export { LESSON_SLUG_PATTERN as DAY_SLUG_PATTERN, PERCENT_MAX, PERCENT_MIN, PHASE_MAX, PHASE_MIN } from '../../../packages/shared/customer.js'; // limits of `lastPhase` and `dayPercent` (its key is the lesson slug)
export const PUBLIC_FIELDS = ['name', 'photo', 'score', 'updatedAt'];
