// Preferences a learner may change, with the same limits as `customer/{uid}` in firestore.rules.

export const LOCALES = ['en', 'vi', 'zh', 'ko'];
export const PALETTES = ['green', 'blue', 'violet', 'rose', 'amber'];
export const PREFERENCE_FIELDS = ['lastPhase', 'locale', 'palette'];
export const PUBLIC_FIELDS = ['name', 'photo', 'score', 'updatedAt'];
