'use client';

// Which timed game is on screen, so the help chat can get out of its way. The chat lives in the app shell and the
// game far below it, so the game says so here. Nothing is stored.
import { useEffect, useSyncExternalStore } from 'react';

const listeners = new Set();
let runningGames = 0;

/**
 * Says that a timed game runs for as long as `isRunning` holds and the game is on screen.
 * @param {boolean} isRunning - false on the result screen and outside the study screens
 * @returns {void}
 */
export function useTimedGame(isRunning) {
  useEffect(() => {
    if (!isRunning) return undefined;
    changeRunningGames(1);
    return () => changeRunningGames(-1);
  }, [isRunning]);
}

/**
 * Whether a timed game runs.
 * @returns {boolean} false on the server.
 */
export function useIsTimedGameRunning() {
  return useSyncExternalStore(
    subscribe,
    () => runningGames > 0,
    () => false,
  );
}

/**
 * Counts games in or out and tells the readers.
 * @param {1|-1} change - one game more or less
 * @returns {void}
 */
function changeRunningGames(change) {
  runningGames += change;
  listeners.forEach((listener) => listener());
}

/**
 * Tells a component when a game starts or ends.
 * @param {() => void} listener - called after each change
 * @returns {() => void} unsubscribes
 */
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
