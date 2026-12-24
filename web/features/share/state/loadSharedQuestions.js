'use client';

import { fetchExamDoc } from '@/adapters/resources/content';
import { fetchDay } from '@/features/lesson/state/loadLesson';
import { roundQuestions } from '@/features/practice/rules/round';
import { setPathFromId } from '@road-to-toeic/shared/setPath.js';
import { formsOf, questionIdsOf } from '../rules/practiceShare';

/** A sentence to rewrite has a whole sentence as its answer: nothing to choose. */
const LETTER = /^[A-D]$/;

/**
 * The questions behind a share link, as one set of the practice screen.
 * @param {object} share - of kind 'question' or 'set', from shareFromQuery
 * @returns {Promise<?object>} `{ id, part, title, questions, choices? }`; null when they are not there any more
 */
export async function loadSharedQuestions(share) {
  const ids = questionIdsOf(share);
  const set = share.place ? await lessonSet(share.place) : await paperSet(ids);
  const questions = set?.questions.filter(
    (question) => LETTER.test(question.answer) && (!ids.length || ids.includes(question.id)),
  );
  return questions?.length ? { ...set, questions } : null;
}

/**
 * One set of a lesson.
 * @param {string} place - "day-4/exercises/p11"
 * @returns {Promise<?object>} null when the lesson or the set is gone
 */
async function lessonSet(place) {
  const [slug, activity, setPath] = place.split('/');
  const day = await fetchDay(slug);
  const sets = activity === 'listen' ? day?.listening : day?.exercises;
  return sets?.find((set) => setPathFromId(set.id) === setPath) ?? null;
}

/**
 * Questions of test papers, as one round.
 * @param {string[]} ids - "2023-test-3-q105", in order
 * @returns {Promise<object>} the set; without the questions no paper has
 */
async function paperSet(ids) {
  const papers = await Promise.all(formsOf(ids).map(fetchExamDoc));
  const sets = papers.flatMap((paper) => paper.sets);
  const found = sets
    .map((set) => ({ ...set, questions: set.questions.filter((question) => ids.includes(question.id)) }))
    .filter((set) => set.questions.length)
    .sort((first, second) => ids.indexOf(first.questions[0].id) - ids.indexOf(second.questions[0].id));
  const questions = roundQuestions(found);
  return { id: 'shared', part: questions[0]?.part, title: `Part ${questions[0]?.part}`, questions };
}
