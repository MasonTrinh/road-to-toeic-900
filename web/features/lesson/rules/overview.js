// What the page of one lesson lists: its activities with their words and progress. Both designs draw this.

import { lessonActivities } from './activities';
import { countExercises, countQuestions } from './stats';

const READING_PART = 7;

/**
 * The activities of a lesson, in order.
 * @param {string} slug - The lesson, e.g. `day-4`.
 * @param {object} day - The loaded lesson.
 * @param {object} counts - The answer of summarize().
 * @returns {{key: string, href: string, title: string, meta: string, pose: string, tone: string, note?: string,
 *   done?: number, total?: number}[]} `done` and `total` for an activity that is counted, `note` (one word) for the others.
 */
export function overviewActivities(slug, day, counts) {
  const isReading = day.exercises.some((set) => set.part === READING_PART);
  const looks = {
    theory: {
      title: 'Theory',
      meta: [
        day.grammar.length > 0 && `${day.grammar.length} grammar structures`,
        day.theory.length > 0 && `${day.theory.length} theory sections`,
      ]
        .filter(Boolean)
        .join(' · '),
      pose: 'theory',
      tone: 'mint',
      note: 'read',
    },
    cards: {
      title: 'Flashcards',
      meta: 'Word and IPA on the front; flip to see the meaning',
      pose: 'cards',
      tone: 'sky',
      done: counts.known,
      total: counts.total,
    },
    game: {
      title: 'Vocabulary game',
      meta: 'Listening, spelling, matching and arcade games · missed words return to your To learn flashcards',
      pose: 'game',
      tone: 'lilac',
      note: 'play',
    },
    exercises: {
      title: isReading ? 'Reading practice' : 'Grammar quiz',
      meta: isReading
        ? `${day.exercises.length} sets · ${countExercises(day)} reading questions`
        : `${day.exercises.length} sets · ${countExercises(day)} questions · choose an answer to complete the sentence`,
      pose: isReading ? 'letter' : 'quiz',
      tone: 'peach',
      done: counts.drillDone,
      total: counts.drillTotal,
    },
    listen: {
      title: 'Listening practice',
      meta: `${day.listening.length} sets · ${countQuestions(day)} questions`,
      pose: 'listening',
      tone: 'lilac',
      done: counts.listenDone,
      total: counts.listenTotal,
    },
    vocab: {
      title: 'Vocabulary list',
      meta: `Browse ${day.vocabulary.length} words · UK/US IPA · filter by learning status`,
      pose: 'lookup',
      tone: 'mint',
      note: 'browse',
    },
  };
  const collections = ['grammar', 'theory', 'vocabulary', 'exercises', 'listening'].filter((name) => day.has(name));
  return lessonActivities({ slug, collections }).map(({ key, href }) => ({ key, href, ...looks[key] }));
}

/**
 * The activity to go on with: the first one of a lesson not started, else the first counted one that is not finished.
 * @param {object[]} activities - The answer of overviewActivities().
 * @returns {object | null} One of them; null when all counted ones are done.
 */
export function nextActivity(activities) {
  const counted = activities.filter(({ total }) => total > 0);
  if (counted.every(({ done }) => done === 0)) return activities[0] || null;
  return counted.find(({ done, total }) => done < total) || null;
}
