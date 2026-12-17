// The activities in a lesson, in the recommended order.
//
// The ONE source: the overview screen and the left drawer both read it, so adding
// a new activity only means editing this file.
//
// `needs` is a collection name (or a list, any ONE is enough) the lesson must have
// for the activity to appear. A lesson without listening, for example, has no
// Listening practice entry.

const ACTIVITIES = [
  { key: 'theory', path: 'theory', label: 'Theory', needs: ['grammar', 'theory'] },
  { key: 'cards', path: 'cards', label: 'Flashcards', needs: 'vocabulary' },
  { key: 'game', path: 'game', label: 'Vocabulary game', needs: 'vocabulary' },
  { key: 'exercises', path: 'exercises', label: 'Grammar quiz', needs: 'exercises' },
  { key: 'listen', path: 'listen', label: 'Listening practice', needs: 'listening' },
  { key: 'vocab', path: 'vocab', label: 'Vocabulary list', needs: 'vocabulary' },
];

/**
 * The activities of a lesson. Takes a full lesson or the drawer's short one;
 * only `slug` and the `collections` array are needed.
 */
export function lessonActivities(day) {
  const have = day?.collections || [];
  return ACTIVITIES.filter((a) => [a.needs].flat().some((n) => have.includes(n))).map((a) => ({
    ...a,
    label: a.key === 'exercises' ? day.exerciseLabel || a.label : a.label,
    href: `/day/${day.slug}/${a.path}`,
  }));
}

