// One round of practice by Part: random questions of that Part from a few random test papers.

import { PAPERS_PER_ROUND, drawPracticeSets, shuffled } from '../../rules/practiceRules.js';

/**
 * Draws a round. Only a few papers are read, each from the cache, instead of all of them.
 * @param {Dependencies} dependencies - uses contentRepository and random
 * @param {{ part: number, count: number }} round - the TOEIC Part (1-7) and how many questions at least
 * @returns {Promise<object[]>} question sets, never cut, so there can be a few questions more than `count`
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function drawPracticeRound({ contentRepository, random }, { part, count }) {
  const examForms = shuffled(await contentRepository.listExamForms(), random).slice(0, PAPERS_PER_ROUND);
  const papers = await Promise.all(examForms.map((examForm) => contentRepository.readExamDocument(examForm)));
  return drawPracticeSets(papers.filter(Boolean), { part, count, random });
}
