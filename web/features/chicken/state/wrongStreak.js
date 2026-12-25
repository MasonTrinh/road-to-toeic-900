// Whether the learner is stuck: many wrong answers in a row in one set. The set counts them and the help chat, up in
// the app shell, reads this. Nothing is stored.
import { WRONG_STREAK_FOR_HELP } from '../rules/helpChatBubble.js';

let isStuck = false;

/**
 * Takes the streak after each graded answer. A right answer (0) ends being stuck; opening another set does not.
 * @param {number} wrongStreak - wrong answers in a row in this set
 * @returns {void}
 */
export function noteWrongStreak(wrongStreak) {
  if (wrongStreak === 0) isStuck = false;
  else if (wrongStreak >= WRONG_STREAK_FOR_HELP) isStuck = true;
}

/**
 * Whether help should be offered.
 * @returns {boolean} false after a right answer, a reload or forgetWrongStreak
 */
export function isLearnerStuck() {
  return isStuck;
}

/**
 * Help was offered: the next offer needs a new streak.
 * @returns {void}
 */
export function forgetWrongStreak() {
  isStuck = false;
}
