// What a learner's saved preferences may hold. The web app uses it for what it keeps on the device and sends,
// the API server for what it accepts (server/src/rules/customer.rules.js), so the two cannot drift apart.
// Pure and without imports: it runs under bare Node.

export const PHASE_MIN = 1;
export const PHASE_MAX = 99;
export const PERCENT_MIN = 0;
export const PERCENT_MAX = 100;
export const LESSON_SLUG_PATTERN = '^day-[0-9]{1,3}$'; // a key of `dayPercent`: the lesson's slug

const LESSON_SLUG = new RegExp(LESSON_SLUG_PATTERN);

export const validPhase = (n) => Number.isInteger(n) && n >= PHASE_MIN && n <= PHASE_MAX;
export const validLessonSlug = (slug) => typeof slug === 'string' && LESSON_SLUG.test(slug);
export const validPercent = (n) => Number.isInteger(n) && n >= PERCENT_MIN && n <= PERCENT_MAX;

/** `{ 'day-1': 40 }` with every entry that is not a lesson slug and a whole percent left out. Anything else gives `{}`. */
export function cleanDayPercent(map) {
  const clean = {};
  if (!map || typeof map !== 'object') return clean;
  for (const [slug, percent] of Object.entries(map)) {
    if (validLessonSlug(slug) && validPercent(percent)) clean[slug] = percent;
  }
  return clean;
}
