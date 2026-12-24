import { isPracticeSetPath } from './currentRoute';

/**
 * How much each kind of screen change shows. To move a kind to another level, change its line here.
 * - 'chick': the running chick covers the window (about 1.3 s, even when the next screen is ready).
 * - 'fade': the new screen fades in; nobody waits.
 * - 'none': the new screen is simply there.
 */
const LEVEL_OF_SCREEN_CHANGE = {
  enterPracticeSet: 'chick', // the only path change to a completely different layout: fixed bars, two columns
  otherScreen: 'fade', // lessons, a lesson and its activities, the next set, exam room, vocabulary, guides
  backOrForward: 'none', // phones already animate their own Back swipe
};

/**
 * What a change from one path to another shows. The running exam and the games keep their path, so they never get here.
 * @param {string} fromPath - The path being left, '/day/day-10/listen'.
 * @param {string} toPath - The path being opened, '/day/day-10/listen/hw1'.
 * @param {boolean} byLink - True when the learner pressed a link, false for the browser's Back and Forward.
 * @returns {'chick'|'fade'|'none'} The level.
 */
export function screenChangeLevel(fromPath, toPath, byLink) {
  if (!byLink) return LEVEL_OF_SCREEN_CHANGE.backOrForward;
  const entersPracticeSet = isPracticeSetPath(toPath) && !isPracticeSetPath(fromPath);
  return entersPracticeSet ? LEVEL_OF_SCREEN_CHANGE.enterPracticeSet : LEVEL_OF_SCREEN_CHANGE.otherScreen;
}
