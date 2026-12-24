// Work that still needs the signed-in learner, run just before sign-out (e.g. a delete waiting for its Undo time).
// No React: scripts/test-help-chat.mjs runs it.

// PROVISIONAL: long enough for one request, short enough that signing out does not feel stuck.
const LONGEST_WAIT_MS = 2000;

const tasks = new Set();

/**
 * Asks to run a task before the next sign-out.
 * @param {() => ?Promise<unknown>} task - finishes what needs the learner's sign-in
 * @returns {() => boolean} takes the task back
 */
export function runBeforeSignOut(task) {
  tasks.add(task);
  return () => tasks.delete(task);
}

/**
 * Runs every task and waits for them, at most LONGEST_WAIT_MS; a failed or silent one does not stop the sign-out.
 * @returns {Promise<void>}
 */
export async function finishBeforeSignOut() {
  let timer;
  const gaveUp = new Promise((resolve) => (timer = setTimeout(resolve, LONGEST_WAIT_MS)));
  await Promise.race([Promise.allSettled([...tasks].map(async (task) => task())), gaveUp]);
  clearTimeout(timer);
}
