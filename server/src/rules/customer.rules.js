// Preferences a learner may change, with the same limits as `customer/{uid}` in firestore.rules.

export const LOCALES = ['en', 'vi', 'zh', 'ko'];
export const PALETTES = ['green', 'blue', 'violet', 'rose', 'amber'];
export const PREFERENCE_FIELDS = ['lastPhase', 'locale', 'palette', 'dayPercent'];
export const DAY_SLUG_PATTERN = '^day-[0-9]{1,3}$'; // a key of `dayPercent`: the lesson slug
export const PUBLIC_FIELDS = ['name', 'photo', 'score', 'updatedAt'];
